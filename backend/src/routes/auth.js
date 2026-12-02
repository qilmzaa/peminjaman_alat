const express = require('express');
const jwt = require('jsonwebtoken');
const { pool } = require('../db');
const { asyncHandler, createError, cleanString } = require('../utils/http');
const { authenticate } = require('../middleware/auth');

const router = express.Router();

function signToken(user) {
  return jwt.sign(
    { id_user: user.id_user, role: user.role, username: user.username },
    process.env.JWT_SECRET,
    { expiresIn: process.env.JWT_EXPIRES_IN || '8h' }
  );
}

function publicUser(user) {
  return {
    id_user: user.id_user,
    nama_lengkap: user.nama_lengkap,
    username: user.username,
    role: user.role,
    no_telp: user.no_telp,
    status: user.status,
    created_at: user.created_at,
  };
}

router.post(
  '/login',
  asyncHandler(async (req, res) => {
    const username = cleanString(req.body.username);
    const password = typeof req.body.password === 'string' ? req.body.password : '';

    if (!username || !password) {
      throw createError(400, 'Username dan password wajib diisi');
    }

    const [rows] = await pool.execute(
      `SELECT id_user, nama_lengkap, username, role, no_telp, status, created_at
         FROM users
        WHERE username = ? AND password = SHA2(?, 256) AND status = 'aktif'
        LIMIT 1`,
      [username, password]
    );

    if (rows.length === 0) {
      throw createError(401, 'Username atau password salah, atau akun Anda tidak aktif');
    }

    const user = rows[0];

    res.json({
      message: `Selamat datang, ${user.nama_lengkap}`,
      token: signToken(user),
      user: publicUser(user),
    });
  })
);

router.post(
  '/register',
  asyncHandler(async (req, res) => {
    const nama_lengkap = cleanString(req.body.nama_lengkap);
    const username = cleanString(req.body.username);
    const password = typeof req.body.password === 'string' ? req.body.password : '';
    const no_telp = cleanString(req.body.no_telp) || null;

    if (nama_lengkap.length < 3 || nama_lengkap.length > 100) {
      throw createError(400, 'Nama lengkap wajib diisi (3-100 karakter)');
    }
    if (!/^[A-Za-z0-9._-]{3,50}$/.test(username)) {
      throw createError(
        400,
        'Username harus 3-50 karakter dan hanya boleh berisi huruf, angka, titik, garis bawah, atau tanda hubung'
      );
    }
    if (password.length < 6) {
      throw createError(400, 'Password minimal 6 karakter');
    }
    if (no_telp && !/^[0-9+\-\s]{8,15}$/.test(no_telp)) {
      throw createError(400, 'Nomor telepon tidak valid (8-15 digit)');
    }

    try {
      await pool.execute(
        `INSERT INTO users (nama_lengkap, username, password, role, no_telp, status)
         VALUES (?, ?, SHA2(?, 256), 'peminjam', ?, 'aktif')`,
        [nama_lengkap, username, password, no_telp]
      );
    } catch (error) {
      if (error.code === 'ER_DUP_ENTRY') {
        throw createError(409, 'Username sudah digunakan. Silakan pilih username lain.');
      }
      throw error;
    }

    res.status(201).json({ message: 'Pendaftaran berhasil. Silakan masuk dengan akun Anda.' });
  })
);

router.get('/me', authenticate, (req, res) => {
  res.json({ user: publicUser(req.user) });
});

module.exports = router;
