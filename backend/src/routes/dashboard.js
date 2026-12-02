const express = require('express');
const { pool } = require('../db');
const { asyncHandler } = require('../utils/http');
const { authenticate, authorize } = require('../middleware/auth');

const router = express.Router();
router.use(authenticate, authorize('admin', 'petugas', 'peminjam'));

async function loadGlobalStats() {
  const [[pinjam]] = await pool.execute(
    `SELECT COALESCE(SUM(status = 'menunggu'), 0) AS menunggu,
            COALESCE(SUM(status = 'disetujui'), 0) AS disetujui,
            COALESCE(SUM(status = 'disetujui' AND tgl_kembali_rencana < CURDATE()), 0) AS terlambat,
            COALESCE(SUM(status = 'dikembalikan'), 0) AS dikembalikan
       FROM peminjaman`
  );
  const [[denda]] = await pool.execute(
    'SELECT COALESCE(SUM(denda), 0) AS total_denda FROM pengembalian'
  );
  const [[inventaris]] = await pool.execute(
    'SELECT COUNT(*) AS total_alat, COALESCE(SUM(stok), 0) AS stok_tersedia FROM alat'
  );
  const [[kategori]] = await pool.execute('SELECT COUNT(*) AS total_kategori FROM kategori');
  const [[users]] = await pool.execute(
    `SELECT COUNT(*) AS total_users,
            COALESCE(SUM(role = 'peminjam'), 0) AS total_peminjam
       FROM users`
  );

  return {
    menunggu: Number(pinjam.menunggu || 0),
    disetujui: Number(pinjam.disetujui || 0),
    terlambat: Number(pinjam.terlambat || 0),
    dikembalikan: Number(pinjam.dikembalikan || 0),
    total_denda: Number(denda.total_denda || 0),
    total_alat: Number(inventaris.total_alat || 0),
    stok_tersedia: Number(inventaris.stok_tersedia || 0),
    total_kategori: Number(kategori.total_kategori || 0),
    total_users: Number(users.total_users || 0),
    total_peminjam: Number(users.total_peminjam || 0),
  };
}

async function loadPeminjamStats(idUser) {
  const [[pinjam]] = await pool.execute(
    `SELECT COALESCE(SUM(status = 'menunggu'), 0) AS menunggu,
            COALESCE(SUM(status = 'disetujui'), 0) AS disetujui,
            COALESCE(SUM(status = 'disetujui' AND tgl_kembali_rencana < CURDATE()), 0) AS terlambat,
            COALESCE(SUM(status = 'dikembalikan'), 0) AS dikembalikan,
            COALESCE(SUM(status = 'ditolak'), 0) AS ditolak,
            fn_pinjam_aktif(?) AS pinjam_aktif
       FROM peminjaman
      WHERE id_user = ?`,
    [idUser, idUser]
  );
  const [[denda]] = await pool.execute(
    `SELECT COALESCE(SUM(g.denda), 0) AS total_denda
       FROM pengembalian g
       JOIN peminjaman p ON p.id_peminjaman = g.id_peminjaman
      WHERE p.id_user = ?`,
    [idUser]
  );

  return {
    menunggu: Number(pinjam.menunggu || 0),
    disetujui: Number(pinjam.disetujui || 0),
    terlambat: Number(pinjam.terlambat || 0),
    dikembalikan: Number(pinjam.dikembalikan || 0),
    ditolak: Number(pinjam.ditolak || 0),
    total_denda: Number(denda.total_denda || 0),
    pinjam_aktif: Number(pinjam.pinjam_aktif || 0),
    batas_aktif: 3,
  };
}

router.get(
  '/',
  asyncHandler(async (req, res) => {
    if (req.user.role === 'peminjam') {
      const idUser = req.user.id_user;
      const stats = await loadPeminjamStats(idUser);
      const [recent] = await pool.execute(
        `SELECT v.id_peminjaman, v.peminjam, v.nama_alat, v.nama_kategori, v.jumlah,
                v.tgl_pinjam, v.tgl_kembali_rencana, v.tgl_kembali, v.denda, v.status,
                p.tgl_pengajuan, p.catatan
           FROM v_laporan_peminjaman v
           JOIN peminjaman p ON p.id_peminjaman = v.id_peminjaman
          WHERE p.id_user = ?
          ORDER BY p.tgl_pengajuan DESC, p.id_peminjaman DESC
          LIMIT 6`,
        [idUser]
      );
      return res.json({ role: 'peminjam', stats, recent });
    }

    const stats = await loadGlobalStats();
    const [recent] = await pool.execute(
      `SELECT v.id_peminjaman, v.peminjam, v.nama_alat, v.nama_kategori, v.jumlah,
              v.tgl_pinjam, v.tgl_kembali_rencana, v.tgl_kembali, v.denda, v.status,
              p.tgl_pengajuan
         FROM v_laporan_peminjaman v
         JOIN peminjaman p ON p.id_peminjaman = v.id_peminjaman
        WHERE p.status IN ('menunggu', 'disetujui')
        ORDER BY FIELD(p.status, 'menunggu', 'disetujui'), p.tgl_pengajuan DESC, p.id_peminjaman DESC
        LIMIT 6`
    );

    res.json({ role: req.user.role, stats, recent });
  })
);

module.exports = router;
