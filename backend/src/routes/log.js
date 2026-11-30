const express = require('express');
const { pool } = require('../db');
const {
  asyncHandler,
  parsePagination,
  cleanString,
  buildPaginationMeta,
} = require('../utils/http');
const { authenticate, authorize } = require('../middleware/auth');

const router = express.Router();
router.use(authenticate, authorize('admin'));

router.get(
  '/',
  asyncHandler(async (req, res) => {
    const { page, limit, offset } = parsePagination(req.query, 10, 100);
    const q = cleanString(req.query.q);
    const conditions = [];
    const params = [];

    if (q) {
      conditions.push('(u.nama_lengkap LIKE ? OR u.username LIKE ? OR l.aktivitas LIKE ? OR l.keterangan LIKE ?)');
      const term = `%${q}%`;
      params.push(term, term, term, term);
    }

    const where = conditions.length ? ` WHERE ${conditions.join(' AND ')}` : '';
    const [countRows] = await pool.execute(
      `SELECT COUNT(*) AS total
         FROM log_aktivitas l
         LEFT JOIN users u ON u.id_user = l.id_user
         ${where}`,
      params
    );
    const total = Number(countRows[0]?.total || 0);

    const [rows] = await pool.execute(
      `SELECT l.id_log, l.id_user, u.nama_lengkap AS nama_user, u.username,
              l.aktivitas, l.keterangan, l.waktu
         FROM log_aktivitas l
         LEFT JOIN users u ON u.id_user = l.id_user
         ${where}
        ORDER BY l.waktu DESC, l.id_log DESC
        LIMIT ? OFFSET ?`,
      [...params, limit, offset]
    );

    res.json({ data: rows, pagination: buildPaginationMeta(page, limit, total) });
  })
);

module.exports = router;
