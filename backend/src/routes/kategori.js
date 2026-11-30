const express = require('express');
const { pool } = require('../db');
const { asyncHandler, createError, parseId, cleanString } = require('../utils/http');
const { authenticate, authorize } = require('../middleware/auth');

const router = express.Router();
router.use(authenticate, authorize('admin'));

const SELECT_KATEGORI = `
  SELECT k.id_kategori, k.nama_kategori, k.deskripsi,
         COUNT(a.id_alat) AS jumlah_alat
    FROM kategori k
    LEFT JOIN alat a ON a.id_kategori = k.id_kategori
   GROUP BY k.id_kategori, k.nama_kategori, k.deskripsi`;

function validateKategori(body, existing = null) {
  const nama_kategori = body.nama_kategori !== undefined
    ? cleanString(body.nama_kategori)
    : existing?.nama_kategori;
  const deskripsi = body.deskripsi !== undefined
    ? cleanString(body.deskripsi) || null
    : existing?.deskripsi ?? null;

  if (!nama_kategori || nama_kategori.length > 50) {
    throw createError(400, 'Nama kategori wajib diisi (maksimal 50 karakter)');
  }
  if (deskripsi && deskripsi.length > 255) {
    throw createError(400, 'Deskripsi maksimal 255 karakter');
  }
  return { nama_kategori, deskripsi };
}

router.get(
  '/',
  asyncHandler(async (req, res) => {
    const [rows] = await pool.execute(`${SELECT_KATEGORI} ORDER BY k.nama_kategori ASC`);
    res.json({ data: rows });
  })
);

router.post(
  '/',
  authorize('admin'),
  asyncHandler(async (req, res) => {
    const data = validateKategori(req.body);
    let result;
    try {
      [result] = await pool.execute(
        'INSERT INTO kategori (nama_kategori, deskripsi) VALUES (?, ?)',
        [data.nama_kategori, data.deskripsi]
      );
    } catch (error) {
      if (error.code === 'ER_DUP_ENTRY') {
        throw createError(409, 'Nama kategori sudah digunakan');
      }
      throw error;
    }

    const [rows] = await pool.execute(`${SELECT_KATEGORI} HAVING k.id_kategori = ?`, [result.insertId]);
    res.status(201).json({ message: 'Kategori berhasil ditambahkan', data: rows[0] });
  })
);

router.put(
  '/:id',
  authorize('admin'),
  asyncHandler(async (req, res) => {
    const id = parseId(req.params.id, 'ID kategori');
    const [existing] = await pool.execute('SELECT * FROM kategori WHERE id_kategori = ? LIMIT 1', [id]);
    if (existing.length === 0) throw createError(404, 'Kategori tidak ditemukan');

    const data = validateKategori(req.body, existing[0]);
    try {
      await pool.execute(
        'UPDATE kategori SET nama_kategori = ?, deskripsi = ? WHERE id_kategori = ?',
        [data.nama_kategori, data.deskripsi, id]
      );
    } catch (error) {
      if (error.code === 'ER_DUP_ENTRY') {
        throw createError(409, 'Nama kategori sudah digunakan');
      }
      throw error;
    }

    const [rows] = await pool.execute(`${SELECT_KATEGORI} HAVING k.id_kategori = ?`, [id]);
    res.json({ message: 'Kategori berhasil diperbarui', data: rows[0] });
  })
);

router.delete(
  '/:id',
  authorize('admin'),
  asyncHandler(async (req, res) => {
    const id = parseId(req.params.id, 'ID kategori');
    let result;
    try {
      [result] = await pool.execute('DELETE FROM kategori WHERE id_kategori = ?', [id]);
    } catch (error) {
      if (error.code === 'ER_ROW_IS_REFERENCED_2') {
        throw createError(409, 'Kategori tidak dapat dihapus karena masih digunakan oleh alat. Pindahkan atau hapus alat terlebih dahulu.');
      }
      throw error;
    }
    if (result.affectedRows === 0) throw createError(404, 'Kategori tidak ditemukan');
    res.json({ message: 'Kategori berhasil dihapus' });
  })
);

module.exports = router;
