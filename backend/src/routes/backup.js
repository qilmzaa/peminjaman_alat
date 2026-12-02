const fs = require('fs');
const path = require('path');
const express = require('express');
const { pool } = require('../db');
const { asyncHandler, createError, cleanString } = require('../utils/http');
const { authenticate, authorize } = require('../middleware/auth');
const { sqlLiteral, splitStatements, classifyStatement, parseInsert } = require('../utils/sqlDump');
const { dumpDatabase, applySql, backupFilename } = require('../utils/sqlBinaries');

const router = express.Router();
router.use(authenticate, authorize('admin'));

// Folder auto-backup otomatis yang dibuat sebelum restore dijalankan.
const AUTO_BACKUP_DIR = path.join(__dirname, '..', '..', 'backups');

// Urutan tabel saat memulihkan dump.
//
// Urutan ini dikompensasi terhadap trigger yang ada di database, agar data hasil
// restore tidak dirusak oleh efek samping trigger:
//   1. `peminjaman` sebelum `pengembalian`
//      -> trg_pengembalian_ai membaca baris peminjaman (bila tidak ada, stok jadi NULL).
//   2. `alat` setelah `pengembalian`
//      -> trg_pengembalian_ai menambah stok alat, jadi nilai backup harus ditulis terakhir.
//   3. `log_aktivitas` paling akhir
//      -> trigger peminjaman & pengembalian menulis log, isi backup harus menimpanya.
const RESTORE_ORDER = ['kategori', 'users', 'peminjaman', 'pengembalian', 'alat', 'log_aktivitas'];

// Tabel yang tidak dikenal diletakkan di depan; urutan kompensasi trigger tetap
// di belakang sehingga `log_aktivitas` selalu diproses paling akhir.
function sortTablesForRestore(names) {
  const known = RESTORE_ORDER.filter((name) => names.includes(name));
  const rest = names.filter((name) => !RESTORE_ORDER.includes(name)).sort();
  return [...rest, ...known];
}

function quoteIdentifier(name) {
  return `\`${String(name).replace(/`/g, '``')}\``;
}

async function listTables() {
  const [rows] = await pool.query(
    `SELECT TABLE_NAME AS name, TABLE_TYPE AS type,
            DATA_LENGTH + INDEX_LENGTH AS sizeBytes
       FROM information_schema.TABLES
      WHERE TABLE_SCHEMA = DATABASE()
      ORDER BY TABLE_NAME`
  );
  return rows;
}

async function getColumns(tableName) {
  const [rows] = await pool.query(
    `SELECT COLUMN_NAME AS name, COLUMN_KEY AS columnKey
       FROM information_schema.COLUMNS
      WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = ?
      ORDER BY ORDINAL_POSITION`,
    [tableName]
  );
  return rows;
}

async function countRows(tableName) {
  const [rows] = await pool.query(`SELECT COUNT(*) AS total FROM ${quoteIdentifier(tableName)}`);
  return Number(rows[0]?.total || 0);
}

// Mencatat aksi backup/restore ke Log Aktivitas. Pemanggilan log sengaja
// dipisah dari transaksi restore agar catatan tidak ikut terhapus oleh
// DELETE pada mode "timpa".
async function logActivity(idUser, aktivitas, keterangan) {
  try {
    await pool.query('INSERT INTO log_aktivitas (id_user, aktivitas, keterangan) VALUES (?, ?, ?)', [
      idUser,
      aktivitas,
      keterangan,
    ]);
  } catch {
    // Pencatatan log bukan bagian kritis dari operasi backup.
  }
}

// Hanya file berekstensi .sql yang diterima; nama file juga dibersihkan dari
// pemisah folder agar tidak bisa dipakai untuk menulis di luar folder backup.
function assertSqlFilename(filename) {
  const name = cleanString(filename);
  if (!name) throw createError(400, 'Nama file backup wajib diisi');
  if (/[\\/]/.test(name)) throw createError(400, 'Nama file tidak boleh berisi nama folder');
  if (!/\.sql$/i.test(name)) throw createError(400, 'Hanya file berekstensi .sql yang diterima');
  return name;
}

// Membuat cadangan database otomatis (lewat mysqldump) sebelum restore dijalankan,
// sehingga selalu ada file pengaman bila restore ternyata tidak sesuai harapan.
async function createAutoBackup() {
  const dbName = process.env.DB_NAME || 'db_peminjaman_alat';
  const sql = await dumpDatabase(dbName);
  if (!sql || !sql.trim()) {
    throw createError(500, 'Cadangan otomatis gagal dibuat: mysqldump tidak menghasilkan isi.');
  }

  fs.mkdirSync(AUTO_BACKUP_DIR, { recursive: true });

  const base = backupFilename().replace(/\.sql$/i, '');
  let filename = `${base}.sql`;
  let fullPath = path.join(AUTO_BACKUP_DIR, filename);
  let counter = 1;
  while (fs.existsSync(fullPath)) {
    filename = `${base}_${counter}.sql`;
    fullPath = path.join(AUTO_BACKUP_DIR, filename);
    counter += 1;
  }

  fs.writeFileSync(fullPath, sql, 'utf8');
  return { filename, fullPath, bytes: Buffer.byteLength(sql, 'utf8') };
}

// Menyusun script restore yang AMAN: hanya SET / DELETE / INSERT.
//
// Tidak ada satu pun DDL di sini — CREATE/DROP/TRUNCATE sengaja dibuang agar
// trigger, function, dan stored procedure tidak pernah tersentuh. Urutan tabel
// memakai sortTablesForRestore() untuk mengompensasi efek trigger.
async function buildRestoreScript(analysis, mode) {
  const columnCache = new Map();

  const lines = [
    '-- Script restore yang dibuat aplikasi: hanya SET / DELETE / INSERT.',
    '-- DDL tidak disertakan sehingga trigger, function, dan stored procedure tetap utuh.',
    'SET NAMES utf8mb4;',
    'SET FOREIGN_KEY_CHECKS = 0;',
    'START TRANSACTION;',
    '',
  ];

  for (const table of analysis.fileTables) {
    lines.push(`-- Tabel ${table}`);
    if (mode === 'timpa') lines.push(`DELETE FROM ${quoteIdentifier(table)};`);

    for (const parsed of analysis.parsedByTable.get(table) || []) {
      let columns = parsed.columns;
      if (!columns) {
        if (!columnCache.has(table)) {
          columnCache.set(table, (await getColumns(table)).map((column) => column.name));
        }
        columns = columnCache.get(table);
      }

      const columnList = columns.map(quoteIdentifier).join(', ');
      for (const row of parsed.rows) {
        const values = columns.map((column, index) => {
          const value = row[index];
          return sqlLiteral(value === undefined ? null : value);
        });
        lines.push(`INSERT INTO ${quoteIdentifier(table)} (${columnList}) VALUES (${values.join(', ')});`);
      }
    }
    lines.push('');
  }

  // COMMIT ditulis terakhir: bila binari mysql berhenti karena error, transaksi
  // terputus tanpa COMMIT sehingga server membatalkan seluruh perubahan.
  lines.push('COMMIT;', 'SET FOREIGN_KEY_CHECKS = 1;', '');
  return lines.join('\n');
}

// Membaca isi file SQL lalu merangkumnya beserta validasi terhadap skema saat ini.
async function analyzeSql(rawSql) {
  const statements = splitStatements(rawSql);
  if (statements.length === 0) {
    throw createError(400, 'File tidak berisi pernyataan SQL yang bisa dibaca');
  }

  const tables = await listTables();
  const baseTableNames = new Set(tables.filter((table) => table.type === 'BASE TABLE').map((table) => table.name));
  const columnCache = new Map();

  const insertsByTable = new Map();
  const parsedByTable = new Map();
  const skipped = { insert: 0, delete: 0, set: 0, ddl: 0, other: 0 };
  const errors = [];

  for (const statement of statements) {
    const kind = classifyStatement(statement);

    if (kind !== 'insert') {
      skipped[kind] += 1;
      continue;
    }

    const parsed = parseInsert(statement);
    if (!parsed) {
      skipped.other += 1;
      errors.push('Ada pernyataan INSERT yang tidak bisa dibaca dan dilewati.');
      continue;
    }

    if (!baseTableNames.has(parsed.table)) {
      errors.push(
        `Tabel "${parsed.table}" tidak ada di database (atau bukan tabel data). ` +
          'Struktur tidak akan dibuat oleh aplikasi, sehingga data tabel ini tidak bisa dipulihkan.'
      );
      continue;
    }

    if (!columnCache.has(parsed.table)) {
      columnCache.set(parsed.table, new Set((await getColumns(parsed.table)).map((column) => column.name)));
    }
    const knownColumns = columnCache.get(parsed.table);

    if (parsed.columns) {
      const unknown = parsed.columns.filter((column) => !knownColumns.has(column));
      if (unknown.length > 0) {
        errors.push(`Tabel "${parsed.table}" tidak memiliki kolom: ${unknown.join(', ')}.`);
        continue;
      }
    }

    const entry = insertsByTable.get(parsed.table) || { rows: 0, columns: parsed.columns };
    entry.rows += parsed.rows.length;
    if (!entry.columns) entry.columns = parsed.columns;
    insertsByTable.set(parsed.table, entry);

    const bucket = parsedByTable.get(parsed.table) || [];
    bucket.push(parsed);
    parsedByTable.set(parsed.table, bucket);
  }

  const fileTables = sortTablesForRestore([...insertsByTable.keys()]);
  const totalRows = [...insertsByTable.values()].reduce((sum, entry) => sum + entry.rows, 0);

  return {
    statements,
    insertsByTable,
    parsedByTable,
    fileTables,
    skipped,
    errors,
    summary: {
      totalRows,
      tableCount: fileTables.length,
      tables: fileTables.map((name) => ({
        name,
        rows: insertsByTable.get(name).rows,
        exists: baseTableNames.has(name),
      })),
      skipped: {
        struktur: skipped.ddl,
        set: skipped.set,
        hapus: skipped.delete,
        lainnya: skipped.other,
      },
    },
  };
}

// ---------------------------------------------------------------------------
// GET /api/backup — ringkasan database untuk halaman backup
// ---------------------------------------------------------------------------
router.get(
  '/',
  asyncHandler(async (req, res) => {
    const tables = await listTables();
    const baseTables = tables.filter((table) => table.type === 'BASE TABLE');
    const views = tables.filter((table) => table.type === 'VIEW');

    const detailed = [];
    for (const table of baseTables) {
      detailed.push({
        name: table.name,
        rows: await countRows(table.name),
        sizeBytes: Number(table.sizeBytes || 0),
      });
    }

    const [routines] = await pool.query(
      `SELECT ROUTINE_NAME AS name, ROUTINE_TYPE AS type
         FROM information_schema.ROUTINES
        WHERE ROUTINE_SCHEMA = DATABASE()
        ORDER BY ROUTINE_NAME`
    );
    const [triggers] = await pool.query(
      `SELECT TRIGGER_NAME AS name, EVENT_OBJECT_TABLE AS tableName,
              ACTION_TIMING AS timing, EVENT_MANIPULATION AS event
         FROM information_schema.TRIGGERS
        WHERE TRIGGER_SCHEMA = DATABASE()
        ORDER BY TRIGGER_NAME`
    );

    res.json({
      database: process.env.DB_NAME || 'db_peminjaman_alat',
      tables: detailed,
      views: views.map((view) => view.name),
      routines: routines.map((routine) => ({ name: routine.name, type: routine.type })),
      triggers: triggers.map((trigger) => ({
        name: trigger.name,
        table: trigger.tableName,
        timing: trigger.timing,
        event: trigger.event,
      })),
      totalRows: detailed.reduce((sum, table) => sum + table.rows, 0),
      totalSizeBytes: detailed.reduce((sum, table) => sum + table.sizeBytes, 0),
    });
  })
);

// ---------------------------------------------------------------------------
// GET /api/backup/download — unduh dump SQL hasil binari mysqldump
//
// Dump dibuat lewat mysqldump (MYSQL_BIN_PATH) agar file yang dihasilkan adalah
// dump MySQL/MariaDB yang sah: memuat skema, data, trigger, dan routine.
// Aplikasi sendiri tidak pernah mengeksekusi DDL saat restore.
// ---------------------------------------------------------------------------
router.get(
  '/download',
  asyncHandler(async (req, res) => {
    const dbName = process.env.DB_NAME || 'db_peminjaman_alat';
    const filename = backupFilename();

    const sql = await dumpDatabase(dbName);
    if (!sql || !sql.trim()) {
      throw createError(500, 'mysqldump tidak menghasilkan isi backup. Periksa MYSQL_BIN_PATH pada backend/.env.');
    }

    await logActivity(req.user.id_user, 'BACKUP DIBUAT', `File ${filename} dibuat dari ${dbName}`);

    res.setHeader('Content-Type', 'application/sql; charset=utf-8');
    res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
    res.setHeader('X-Backup-File', filename);
    res.send(sql);
  })
);

// ---------------------------------------------------------------------------
// POST /api/backup/analyze — baca & validasi file SQL sebelum dipulihkan
// ---------------------------------------------------------------------------
router.post(
  '/analyze',
  asyncHandler(async (req, res) => {
    const filename = assertSqlFilename(req.body?.filename);
    const sql = cleanString(req.body?.sql);
    if (!sql) throw createError(400, 'File backup kosong atau tidak terbaca');

    const analysis = await analyzeSql(sql);
    if (analysis.errors.length > 0 && analysis.fileTables.length === 0) {
      throw createError(400, analysis.errors[0]);
    }

    res.json({ ...analysis.summary, filename, errors: analysis.errors });
  })
);

// ---------------------------------------------------------------------------
// POST /api/backup/restore — pulihkan data dari file SQL
//
// Urutan wajib: validasi -> cadangan otomatis -> restore.
// Cadangan otomatis dibuat lebih dulu supaya selalu ada file pengaman bila
// restore berakhir gagal.
// ---------------------------------------------------------------------------
router.post(
  '/restore',
  asyncHandler(async (req, res) => {
    const filename = assertSqlFilename(req.body?.filename);
    const sql = cleanString(req.body?.sql);
    const mode = req.body?.mode === 'tambah' ? 'tambah' : 'timpa';

    if (!sql) throw createError(400, 'File backup kosong atau tidak terbaca');

    const analysis = await analyzeSql(sql);
    if (analysis.errors.length > 0) {
      throw createError(400, `File tidak cocok dengan database: ${analysis.errors[0]}`);
    }
    if (analysis.fileTables.length === 0) {
      throw createError(400, 'File tidak berisi data tabel yang bisa dipulihkan');
    }

    // 1) Cadangan otomatis dulu — pengaman sebelum data disentuh.
    const autoBackup = await createAutoBackup();

    // 2) Susun script tanpa DDL, lalu jalankan lewat binari mysql.
    const script = await buildRestoreScript(analysis, mode);
    const dbName = process.env.DB_NAME || 'db_peminjaman_alat';

    const before = [];
    for (const table of analysis.fileTables) {
      before.push({ name: table, rows: await countRows(table) });
    }

    try {
      await applySql(dbName, script);
    } catch (error) {
      const detail = error instanceof Error ? error.message : String(error);
      throw createError(
        500,
        `Restore gagal: ${detail}\nCadangan otomatis tetap tersimpan di: ${autoBackup.fullPath}`
      );
    }

    const tables = [];
    for (const item of before) {
      tables.push({ name: item.name, before: item.rows, after: await countRows(item.name) });
    }
    const totalInserted = analysis.summary.totalRows;

    await logActivity(
      req.user.id_user,
      mode === 'timpa' ? 'BACKUP DIPULIHKAN' : 'BACKUP DITAMBAHKAN',
      `${filename} -> ${tables.length} tabel, ${totalInserted} baris; cadangan otomatis ${autoBackup.filename}`
    );

    res.json({
      message:
        mode === 'timpa'
          ? 'Database berhasil dipulihkan dari file backup'
          : 'Data berhasil ditambahkan dari file backup',
      mode,
      filename,
      autoBackup: {
        filename: autoBackup.filename,
        path: autoBackup.fullPath,
        bytes: autoBackup.bytes,
      },
      tables,
      totalInserted,
      skipped: analysis.summary.skipped,
    });
  })
);

module.exports = router;
