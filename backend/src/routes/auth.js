const express = require('express');
const jwt = require('jsonwebtoken');
const { pool } = require('../db');
const { asyncHandler, createError, cleanString } = require('../utils/http');
const { authenticate, authorize } = require('../middleware/auth');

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
    if (user.role !== 'admin') {
      throw createError(403, 'Hanya admin yang dapat masuk');
    }

    res.json({
      message: `Selamat datang, ${user.nama_lengkap}`,
      token: signToken(user),
      user: publicUser(user),
    });
  })
);

router.get('/me', authenticate, authorize('admin'), (req, res) => {
  res.json({ user: publicUser(req.user) });
});

module.exports = router;
