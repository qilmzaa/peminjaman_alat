const express = require('express');
const { pool } = require('../db');
const {
  asyncHandler,
  createError,
  parseId,
  parsePagination,
  cleanString,
  buildPaginationMeta,
} = require('../utils/http');
const { authenticate, authorize } = require('../middleware/auth');

const router = express.Router();

router.get(
  '/peminjam',
  authenticate,
  authorize('admin', 'petugas'),
  asyncHandler(async (req, res) => {
    const [rows] = await pool.execute(
      `SELECT id_user, nama_lengkap, username
         FROM users
        WHERE role = 'peminjam' AND status = 'aktif'
        ORDER BY nama_lengkap ASC, id_user ASC`
    );
    res.json({ data: rows });
  })
);

router.use(authenticate, authorize('admin'));

const ROLES = ['admin', 'petugas', 'peminjam'];
const STATUSES = ['aktif', 'nonaktif'];
const PUBLIC_COLUMNS = 'id_user, nama_lengkap, username, role, no_telp, status, created_at';

function validateNama(value) {
  const nama = cleanString(value);
  if (nama.length < 3 || nama.length > 100) {
    throw createError(400, 'Nama lengkap wajib diisi (3-100 karakter)');
  }
  return nama;
}

function validateUsername(value) {
  const username = cleanString(value);
  if (!/^[A-Za-z0-9._-]{3,50}$/.test(username)) {
    throw createError(400, 'Username harus 3-50 karakter dan hanya boleh berisi huruf, angka, titik, garis bawah, atau tanda hubung');
  }
  return username;
}

function validatePhone(value) {
  const phone = cleanString(value);
  if (phone && !/^[0-9+\-\s]{8,15}$/.test(phone)) {
    throw createError(400, 'Nomor telepon tidak valid (8-15 digit)');
  }
  return phone || null;
}

router.get(
  '/',
  asyncHandler(async (req, res) => {
    const { page, limit, offset } = parsePagination(req.query, 10, 100);
    const conditions = [];
    const params = [];

    const q = cleanString(req.query.q);
    if (q) {
      conditions.push('(nama_lengkap LIKE ? OR username LIKE ?)');
      const term = `%${q}%`;
      params.push(term, term);
    }

    const role = cleanString(req.query.role);
    if (role) {
      if (!ROLES.includes(role)) throw createError(400, 'Role tidak valid');
      conditions.push('role = ?');
      params.push(role);
    }

    const status = cleanString(req.query.status);
    if (status) {
      if (!STATUSES.includes(status)) throw createError(400, 'Status tidak valid');
      conditions.push('status = ?');
      params.push(status);
    }

    const where = conditions.length ? ` WHERE ${conditions.join(' AND ')}` : '';
    const [countRows] = await pool.execute(`SELECT COUNT(*) AS total FROM users${where}`, params);
    const total = Number(countRows[0]?.total || 0);

    const [rows] = await pool.execute(
      `SELECT ${PUBLIC_COLUMNS} FROM users${where}
        ORDER BY created_at DESC, id_user DESC
        LIMIT ? OFFSET ?`,
      [...params, limit, offset]
    );

    res.json({ data: rows, pagination: buildPaginationMeta(page, limit, total) });
  })
);

router.post(
  '/',
  asyncHandler(async (req, res) => {
    const nama_lengkap = validateNama(req.body.nama_lengkap);
    const username = validateUsername(req.body.username);
    const password = typeof req.body.password === 'string' ? req.body.password : '';
    const role = cleanString(req.body.role) || 'peminjam';
    const status = cleanString(req.body.status) || 'aktif';
    const no_telp = validatePhone(req.body.no_telp);

    if (password.length < 6) throw createError(400, 'Password minimal 6 karakter');
    if (!ROLES.includes(role)) throw createError(400, 'Role tidak valid');
    if (!STATUSES.includes(status)) throw createError(400, 'Status tidak valid');

    let result;
    try {
      [result] = await pool.execute(
        `INSERT INTO users (nama_lengkap, username, password, role, no_telp, status)
         VALUES (?, ?, SHA2(?, 256), ?, ?, ?)`,
        [nama_lengkap, username, password, role, no_telp, status]
      );
    } catch (error) {
      if (error.code === 'ER_DUP_ENTRY') {
        throw createError(409, 'Username sudah digunakan. Silakan pilih username lain.');
      }
      throw error;
    }

    const [rows] = await pool.execute(`SELECT ${PUBLIC_COLUMNS} FROM users WHERE id_user = ?`, [result.insertId]);
    res.status(201).json({ message: 'Pengguna berhasil ditambahkan', data: rows[0] });
  })
);

router.put(
  '/:id',
  asyncHandler(async (req, res) => {
    const id = parseId(req.params.id, 'ID pengguna');
    const [existingRows] = await pool.execute('SELECT * FROM users WHERE id_user = ? LIMIT 1', [id]);
    if (existingRows.length === 0) throw createError(404, 'Pengguna tidak ditemukan');
    const existing = existingRows[0];

    const fields = [];
    const values = [];

    if (req.body.nama_lengkap !== undefined) {
      fields.push('nama_lengkap = ?');
      values.push(validateNama(req.body.nama_lengkap));
    }
    if (req.body.username !== undefined) {
      fields.push('username = ?');
      values.push(validateUsername(req.body.username));
    }
    if (req.body.no_telp !== undefined) {
      fields.push('no_telp = ?');
      values.push(validatePhone(req.body.no_telp));
    }
    if (req.body.role !== undefined) {
      const role = cleanString(req.body.role);
      if (!ROLES.includes(role)) throw createError(400, 'Role tidak valid');
      fields.push('role = ?');
      values.push(role);
    }
    if (req.body.status !== undefined) {
      const status = cleanString(req.body.status);
      if (!STATUSES.includes(status)) throw createError(400, 'Status tidak valid');
      if (id === req.user.id_user && status === 'nonaktif') {
        throw createError(400, 'Anda tidak dapat menonaktifkan akun Anda sendiri');
      }
      fields.push('status = ?');
      values.push(status);
    }
    if (req.body.password !== undefined && req.body.password !== '') {
      const password = typeof req.body.password === 'string' ? req.body.password : '';
      if (password.length < 6) throw createError(400, 'Password minimal 6 karakter');
      fields.push('password = SHA2(?, 256)');
      values.push(password);
    }

    if (fields.length === 0) throw createError(400, 'Tidak ada data yang diubah');

    try {
      await pool.execute(`UPDATE users SET ${fields.join(', ')} WHERE id_user = ?`, [...values, id]);
    } catch (error) {
      if (error.code === 'ER_DUP_ENTRY') {
        throw createError(409, 'Username sudah digunakan. Silakan pilih username lain.');
      }
      throw error;
    }

    const [rows] = await pool.execute(`SELECT ${PUBLIC_COLUMNS} FROM users WHERE id_user = ?`, [id]);
    res.json({ message: 'Data pengguna berhasil diperbarui', data: rows[0] });
  })
);

module.exports = router;
