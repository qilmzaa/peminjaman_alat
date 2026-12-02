const fs = require('fs');
const path = require('path');
const { spawn } = require('child_process');

// Pembungkus non-interaktif untuk mysqldump / mysql (atau mariadb-dump / mariadb).
//
// Aturan yang dipegang:
//   * Setiap perintah dibatasi 60 detik.
//   * TIDAK PERNAH memakai "-p" telanjang — itu satu-satunya yang membuat
//     binari menunggu input password secara interaktif. Password hanya dikirim
//     eksplisit lewat "--password=..." bila DB_PASSWORD terisi.
//   * Path binari diambil dari MYSQL_BIN_PATH di backend/.env (folder, bukan file).

const DEFAULT_BIN_DIR = 'C:\\xampp\\mysql\\bin';
const COMMAND_TIMEOUT_MS = 60000;

function binDir() {
  const fromEnv = (process.env.MYSQL_BIN_PATH || '').trim();
  return fromEnv || DEFAULT_BIN_DIR;
}

function resolveBinary(name) {
  const dir = binDir();
  const file = process.platform === 'win32' ? `${name}.exe` : name;
  const full = path.join(dir, file);

  if (!fs.existsSync(full)) {
    const error = new Error(
      `Binari "${file}" tidak ditemukan di "${dir}". ` +
        'Periksa nilai MYSQL_BIN_PATH pada file backend/.env.'
    );
    error.status = 500;
    error.expose = true;
    throw error;
  }
  return full;
}

function passwordArgs() {
  const password = process.env.DB_PASSWORD || '';
  return password ? [`--password=${password}`] : [];
}

// Error dari binari sengaja ditampilkan apa adanya ke client: halaman backup
// butuh pesan kegagalan yang jelas (path salah, hak akses, dsb.), bukan pesan
// generik "terjadi kesalahan pada server".
function expose(error) {
  if (error instanceof Error) {
    error.expose = true;
    if (!error.status) error.status = 500;
  }
  return error;
}

function connectionArgs() {
  return [
    `--host=${process.env.DB_HOST || 'localhost'}`,
    `--port=${process.env.DB_PORT || 3306}`,
    `--user=${process.env.DB_USER || 'root'}`,
    ...passwordArgs(),
  ];
}

// Menjalankan binari tanpa shell (agar path berspasi aman dan bebas injeksi).
function runBinary(binary, args, { input = null, timeoutMs = COMMAND_TIMEOUT_MS } = {}) {
  return new Promise((resolve, reject) => {
    let child;
    try {
      child = spawn(binary, args, {
        windowsHide: true,
        stdio: ['pipe', 'pipe', 'pipe'],
        env: { ...process.env },
      });
    } catch (error) {
      reject(expose(error));
      return;
    }

    const stdout = [];
    const stderr = [];
    let settled = false;
    let timer = null;

    const finish = (fn, value) => {
      if (settled) return;
      settled = true;
      if (timer) clearTimeout(timer);
      fn(value);
    };

    timer = setTimeout(() => {
      child.kill();
      finish(
        reject,
        expose(
          new Error(
            `Perintah "${path.basename(binary)}" melebihi batas waktu ${
              timeoutMs / 1000
            } detik dan dihentikan.`
          )
        )
      );
    }, timeoutMs);

    child.stdout.on('data', (chunk) => stdout.push(chunk));
    child.stderr.on('data', (chunk) => stderr.push(chunk));

    child.on('error', (error) => finish(reject, expose(error)));
    child.on('close', (code) => {
      const out = Buffer.concat(stdout).toString('utf8');
      const err = Buffer.concat(stderr).toString('utf8');

      if (code === 0) {
        finish(resolve, { stdout: out, stderr: err, code });
        return;
      }

      const detail = (err || out).trim().split('\n').slice(-6).join('\n');
      finish(
        reject,
        expose(
          new Error(
            `${path.basename(binary)} berhenti dengan kode ${code}.${
              detail ? `\n${detail}` : ''
            }`
          )
        )
      );
    });

    // stdin ditutup segera bila tidak ada input, supaya binari tidak menunggu.
    if (input === null || input === undefined) {
      child.stdin.end();
      return;
    }

    child.stdin.on('error', () => {
      // EPIPE bila binari keluar lebih dulu; error aslinya dilaporkan lewat close.
    });
    child.stdin.end(input, 'utf8');
  });
}

// Menghasilkan dump SQL lengkap (skema + data + trigger + routine) untuk satu database.
async function dumpDatabase(database) {
  const binary = resolveBinary('mysqldump');
  const args = [
    ...connectionArgs(),
    '--single-transaction',
    '--complete-insert',
    '--skip-comments',
    '--skip-add-locks',
    '--routines',
    '--triggers',
    '--databases',
    database,
  ];
  const { stdout } = await runBinary(binary, args);
  return stdout;
}

// Menjalankan script SQL ke database lewat binari mysql.
async function applySql(database, sql) {
  const binary = resolveBinary('mysql');
  const args = [...connectionArgs(), '--database', database];
  return runBinary(binary, args, { input: sql });
}

// Nama file sesuai spesifikasi: db_YYYYMMDD_HHmm.sql
function backupFilename(date = new Date()) {
  const pad = (value) => String(value).padStart(2, '0');
  return (
    `db_${date.getFullYear()}${pad(date.getMonth() + 1)}${pad(date.getDate())}_` +
    `${pad(date.getHours())}${pad(date.getMinutes())}.sql`
  );
}

module.exports = {
  COMMAND_TIMEOUT_MS,
  binDir,
  resolveBinary,
  runBinary,
  dumpDatabase,
  applySql,
  backupFilename,
};
