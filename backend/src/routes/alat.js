const express = require('express');
const { pool } = require('../db');
const { asyncHandler, createError, parseId, cleanString, splitUnitBarcode } = require('../utils/http');
const { authenticate, authorize } = require('../middleware/auth');

const router = express.Router();
router.use(authenticate);

const KONDISI = ['baik', 'rusak ringan', 'rusak berat'];

const SELECT_ALAT = `
  SELECT v.id_alat, v.kode_alat, v.barcode, v.nama_alat, v.nama_kategori,
         v.kondisi, v.stok_tersedia, v.sedang_dipinjam, v.total_aset,
         a.id_kategori, a.keterangan
    FROM v_inventaris_alat v
    JOIN alat a ON a.id_alat = v.id_alat`;

async function findAlat(id) {
  const [rows] = await pool.execute(`${SELECT_ALAT} WHERE v.id_alat = ? LIMIT 1`, [id]);
  return rows[0] || null;
}

async function findAlatByBarcode(barcode) {
  const { base } = splitUnitBarcode(barcode);
  const [rows] = await pool.execute(`${SELECT_ALAT} WHERE v.barcode IN (?, ?) LIMIT 1`, [barcode, base]);
  return rows[0] || null;
}

async function ensureBarcodeUnique(barcode, excludeId = null) {
  if (!barcode) return;
  const params = [barcode];
  let sql = 'SELECT id_alat FROM alat WHERE barcode = ?';
  if (excludeId) {
    sql += ' AND id_alat <> ?';
    params.push(excludeId);
  }
  sql += ' LIMIT 1';

  const [rows] = await pool.execute(sql, params);
  if (rows.length > 0) {
    throw createError(409, 'Barcode sudah dipakai alat lain');
  }
}

function duplicateMessage(error) {
  if (error.code !== 'ER_DUP_ENTRY' && error.errno !== 1062) return null;
  const detail = String(error.sqlMessage || error.message || '').toLowerCase();
  if (detail.includes('barcode')) return 'Barcode sudah dipakai alat lain';
  if (detail.includes('kode_alat')) return 'Kode alat sudah digunakan';
  return 'Kode alat atau barcode sudah digunakan';
}

function validateAlatInput(body, existing = null) {
  const kode_alat = body.kode_alat !== undefined ? cleanString(body.kode_alat) : existing?.kode_alat;
  const nama_alat = body.nama_alat !== undefined ? cleanString(body.nama_alat) : existing?.nama_alat;
  const barcodeRaw = body.barcode !== undefined ? cleanString(body.barcode) : existing?.barcode;
  const barcode = barcodeRaw || null;
  const id_kategori = body.id_kategori !== undefined ? Number.parseInt(body.id_kategori, 10) : existing?.id_kategori;
  const stok = body.stok !== undefined ? Number.parseInt(body.stok, 10) : existing?.stok;
  const kondisi = body.kondisi !== undefined ? cleanString(body.kondisi) : existing?.kondisi;
  const keterangan = body.keterangan !== undefined ? cleanString(body.keterangan) || null : existing?.keterangan ?? null;

  if (!kode_alat || kode_alat.length > 20) {
    throw createError(400, 'Kode alat wajib diisi (maksimal 20 karakter)');
  }
  if (!nama_alat || nama_alat.length < 2 || nama_alat.length > 100) {
    throw createError(400, 'Nama alat wajib diisi (2-100 karakter)');
  }
  if (barcode && barcode.length > 30) {
    throw createError(400, 'Barcode maksimal 30 karakter');
  }
  if (!Number.isInteger(id_kategori) || id_kategori < 1) {
    throw createError(400, 'Kategori alat wajib dipilih');
  }
  if (!Number.isInteger(stok) || stok < 0) {
    throw createError(400, 'Stok harus berupa angka bulat 0 atau lebih');
  }
  if (!KONDISI.includes(kondisi)) {
    throw createError(400, 'Kondisi alat tidak valid');
  }
  if (keterangan && keterangan.length > 255) {
    throw createError(400, 'Keterangan maksimal 255 karakter');
  }

  return { kode_alat, barcode, id_kategori, nama_alat, stok, kondisi, keterangan };
}

router.get(
  '/',
  asyncHandler(async (req, res) => {
    const q = cleanString(req.query.q);
    const idKategori = Number.parseInt(req.query.id_kategori, 10);
    const conditions = [];
    const params = [];

    if (q) {
      conditions.push('(v.nama_alat LIKE ? OR v.kode_alat LIKE ? OR v.barcode LIKE ?)');
      const term = `%${q}%`;
      params.push(term, term, term);
    }
    if (Number.isInteger(idKategori) && idKategori > 0) {
      conditions.push('a.id_kategori = ?');
      params.push(idKategori);
    }

    const where = conditions.length ? ` WHERE ${conditions.join(' AND ')}` : '';
    const [rows] = await pool.execute(`${SELECT_ALAT}${where} ORDER BY v.nama_alat ASC`, params);
    res.json({ data: rows });
  })
);

router.get(
  '/barcode/:barcode',
  asyncHandler(async (req, res) => {
    const barcode = cleanString(req.params.barcode);
    if (!barcode) throw createError(400, 'Barcode wajib diisi');

    const alat = await findAlatByBarcode(barcode);
    if (!alat) throw createError(404, 'Barcode tidak terdaftar');
    res.json({ data: alat });
  })
);

router.get(
  '/:id',
  asyncHandler(async (req, res) => {
    const id = parseId(req.params.id, 'ID alat');
    const alat = await findAlat(id);
    if (!alat) throw createError(404, 'Alat tidak ditemukan');
    res.json({ data: alat });
  })
);

router.post(
  '/',
  authorize('admin'),
  asyncHandler(async (req, res) => {
    const data = validateAlatInput(req.body);
    await ensureBarcodeUnique(data.barcode);

    let result;
    try {
      [result] = await pool.execute(
        `INSERT INTO alat (kode_alat, barcode, id_kategori, nama_alat, stok, kondisi, keterangan)
         VALUES (?, ?, ?, ?, ?, ?, ?)`,
        [data.kode_alat, data.barcode, data.id_kategori, data.nama_alat, data.stok, data.kondisi, data.keterangan]
      );
    } catch (error) {
      const message = duplicateMessage(error);
      if (message) throw createError(409, message);
      throw error;
    }

    const alat = await findAlat(result.insertId);
    res.status(201).json({ message: 'Alat berhasil ditambahkan', data: alat });
  })
);

router.put(
  '/:id',
  authorize('admin'),
  asyncHandler(async (req, res) => {
    const id = parseId(req.params.id, 'ID alat');
    const [rows] = await pool.execute('SELECT * FROM alat WHERE id_alat = ? LIMIT 1', [id]);
    if (rows.length === 0) throw createError(404, 'Alat tidak ditemukan');

    const data = validateAlatInput(req.body, rows[0]);
    // Trigger hanya mengisi barcode otomatis saat INSERT, jadi samakan saat UPDATE bila kosong.
    const barcode = data.barcode || data.kode_alat;
    await ensureBarcodeUnique(barcode, id);

    try {
      await pool.execute(
        `UPDATE alat
            SET kode_alat = ?, barcode = ?, id_kategori = ?, nama_alat = ?,
                stok = ?, kondisi = ?, keterangan = ?
          WHERE id_alat = ?`,
        [data.kode_alat, barcode, data.id_kategori, data.nama_alat, data.stok, data.kondisi, data.keterangan, id]
      );
    } catch (error) {
      const message = duplicateMessage(error);
      if (message) throw createError(409, message);
      throw error;
    }

    const alat = await findAlat(id);
    res.json({ message: 'Data alat berhasil diperbarui', data: alat });
  })
);

router.delete(
  '/:id',
  authorize('admin'),
  asyncHandler(async (req, res) => {
    const id = parseId(req.params.id, 'ID alat');
    let result;
    try {
      [result] = await pool.execute('DELETE FROM alat WHERE id_alat = ?', [id]);
    } catch (error) {
      if (error.code === 'ER_ROW_IS_REFERENCED_2') {
        throw createError(409, 'Alat tidak dapat dihapus karena masih digunakan pada data peminjaman');
      }
      throw error;
    }
    if (result.affectedRows === 0) throw createError(404, 'Alat tidak ditemukan');
    res.json({ message: 'Alat berhasil dihapus' });
  })
);

module.exports = router;
