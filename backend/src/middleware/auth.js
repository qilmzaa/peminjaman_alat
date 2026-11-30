const jwt = require('jsonwebtoken');
const { pool } = require('../db');

async function authenticate(req, res, next) {
  try {
    const header = req.headers.authorization || '';
    const [scheme, token] = header.split(' ');

    if (scheme !== 'Bearer' || !token) {
      return res.status(401).json({ message: 'Silakan masuk terlebih dahulu' });
    }

    let payload;
    try {
      payload = jwt.verify(token, process.env.JWT_SECRET);
    } catch (error) {
      return res.status(401).json({ message: 'Sesi Anda telah berakhir. Silakan masuk kembali.' });
    }

    const [rows] = await pool.execute(
      'SELECT id_user, nama_lengkap, username, role, no_telp, status, created_at FROM users WHERE id_user = ? LIMIT 1',
      [payload.id_user]
    );

    if (rows.length === 0 || rows[0].status !== 'aktif') {
      return res.status(401).json({ message: 'Akun tidak ditemukan atau sudah tidak aktif' });
    }

    req.user = rows[0];
    return next();
  } catch (error) {
    return next(error);
  }
}

function authorize(...roles) {
  return function roleGuard(req, res, next) {
    if (!req.user) {
      return res.status(401).json({ message: 'Silakan masuk terlebih dahulu' });
    }
    if (!roles.includes(req.user.role)) {
      return res.status(403).json({ message: 'Anda tidak memiliki hak akses untuk tindakan ini' });
    }
    return next();
  };
}

module.exports = { authenticate, authorize };
