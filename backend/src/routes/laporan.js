const express = require('express');
const { pool } = require('../db');
const { asyncHandler, createError, requireDate, cleanString } = require('../utils/http');
const { authenticate, authorize } = require('../middleware/auth');

const router = express.Router();
router.use(authenticate, authorize('admin', 'petugas'));

const STATUS = ['menunggu', 'disetujui', 'ditolak', 'dikembalikan'];

router.get(
  '/',
  asyncHandler(async (req, res) => {
    const conditions = [];
    const params = [];

    const status = cleanString(req.query.status);
    if (status) {
      if (!STATUS.includes(status)) throw createError(400, 'Status laporan tidak valid');
      conditions.push('v.status = ?');
      params.push(status);
    }

    const start = cleanString(req.query.start);
    const end = cleanString(req.query.end);
    if (start) {
      requireDate(start, 'Tanggal awal');
      conditions.push('v.tgl_pinjam >= ?');
      params.push(start);
    }
    if (end) {
      requireDate(end, 'Tanggal akhir');
      conditions.push('v.tgl_pinjam <= ?');
      params.push(end);
    }
    if (start && end && start > end) {
      throw createError(400, 'Tanggal awal tidak boleh melebihi tanggal akhir');
    }

    const q = cleanString(req.query.q);
    if (q) {
      conditions.push('(v.peminjam LIKE ? OR v.nama_alat LIKE ?)');
      const term = `%${q}%`;
      params.push(term, term);
    }

    const where = conditions.length ? ` WHERE ${conditions.join(' AND ')}` : '';

    const [data] = await pool.execute(
      `SELECT v.id_peminjaman, v.peminjam, v.nama_alat, v.nama_kategori, v.jumlah,
              v.tgl_pinjam, v.tgl_kembali_rencana, v.tgl_kembali, v.denda, v.status
         FROM v_laporan_peminjaman v
         ${where}
        ORDER BY v.tgl_pinjam DESC, v.id_peminjaman DESC`,
      params
    );

    const [summaryRows] = await pool.execute(
      `SELECT COUNT(*) AS total_transaksi,
              COALESCE(SUM(v.denda), 0) AS total_denda,
              COALESCE(SUM(CASE WHEN v.status = 'dikembalikan' AND v.denda > 0 THEN 1 ELSE 0 END), 0) AS total_terlambat,
              COALESCE(SUM(CASE WHEN v.status = 'dikembalikan' THEN 1 ELSE 0 END), 0) AS total_dikembalikan
         FROM v_laporan_peminjaman v
         ${where}`,
      params
    );

    const summary = summaryRows[0] || {};
    res.json({
      data,
      ringkasan: {
        total_transaksi: Number(summary.total_transaksi || 0),
        total_denda: Number(summary.total_denda || 0),
        total_terlambat: Number(summary.total_terlambat || 0),
        total_dikembalikan: Number(summary.total_dikembalikan || 0),
      },
    });
  })
);

module.exports = router;
