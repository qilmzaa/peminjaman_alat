const express = require('express');
const { pool } = require('../db');
const {
  asyncHandler,
  createError,
  parseId,
  requireDate,
  cleanString,
  splitUnitBarcode,
} = require('../utils/http');
const { authenticate, authorize } = require('../middleware/auth');

const router = express.Router();
router.use(authenticate);

const KONDISI = ['baik', 'rusak ringan', 'rusak berat'];
const STATUS = ['menunggu', 'disetujui', 'ditolak', 'dikembalikan'];

function procedureRow(results) {
  if (!Array.isArray(results) || results.length === 0) return null;
  if (Array.isArray(results[0])) return results[0][0] || null;
  return results[0] || null;
}

function isSuccess(row) {
  return row && typeof row.pesan === 'string' && row.pesan.startsWith('BERHASIL');
}

function isCreateSuccess(row) {
  if (!row) return false;
  if (row.id_peminjaman_baru) return true;
  return isSuccess(row);
}

router.get(
  '/aktif-by-barcode/:barcode',
  authorize('admin', 'petugas'),
  asyncHandler(async (req, res) => {
    const barcode = cleanString(req.params.barcode);
    if (!barcode) throw createError(400, 'Barcode wajib diisi');
    const { base } = splitUnitBarcode(barcode);

    const [alatRows] = await pool.execute(
      `SELECT id_alat, kode_alat, barcode, nama_alat
         FROM alat
        WHERE barcode IN (?, ?) LIMIT 1`,
      [barcode, base]
    );
    if (alatRows.length === 0) throw createError(404, 'Barcode tidak terdaftar');

    const [rows] = await pool.execute(
      `SELECT p.id_peminjaman, p.id_user, p.id_alat, p.jumlah, p.tgl_pinjam,
              p.tgl_kembali_rencana, p.status, p.catatan,
              u.nama_lengkap AS peminjam, u.username, u.no_telp,
              a.kode_alat, a.barcode, a.nama_alat,
              k.nama_kategori,
              CASE WHEN p.tgl_kembali_rencana < CURDATE() THEN 1 ELSE 0 END AS terlambat,
              GREATEST(DATEDIFF(CURDATE(), p.tgl_kembali_rencana), 0) AS hari_terlambat_sekarang
         FROM peminjaman p
         JOIN users u ON u.id_user = p.id_user
         JOIN alat a ON a.id_alat = p.id_alat
         JOIN kategori k ON k.id_kategori = a.id_kategori
        WHERE a.barcode IN (?, ?) AND p.status = 'disetujui'
        ORDER BY p.tgl_pinjam ASC, p.id_peminjaman ASC`,
      [barcode, base]
    );

    res.json({ data: rows, alat: alatRows[0] });
  })
);

router.get(
  '/',
  asyncHandler(async (req, res) => {
    const conditions = [];
    const params = [];

    if (req.user.role === 'peminjam') {
      conditions.push('p.id_user = ?');
      params.push(req.user.id_user);
    } else if (req.query.id_user) {
      conditions.push('p.id_user = ?');
      params.push(parseId(req.query.id_user, 'ID peminjam'));
    }

    const status = cleanString(req.query.status);
    if (status) {
      if (!STATUS.includes(status)) throw createError(400, 'Status peminjaman tidak valid');
      conditions.push('p.status = ?');
      params.push(status);
    }

    const q = cleanString(req.query.q);
    if (q) {
      conditions.push('(v.peminjam LIKE ? OR v.nama_alat LIKE ? OR a.kode_alat LIKE ?)');
      const term = `%${q}%`;
      params.push(term, term, term);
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

    const where = conditions.length ? ` WHERE ${conditions.join(' AND ')}` : '';
    const [rows] = await pool.execute(
      `SELECT v.id_peminjaman, v.peminjam, v.nama_alat, v.nama_kategori, v.jumlah,
              v.tgl_pinjam, v.tgl_kembali_rencana, v.tgl_kembali, v.denda, v.status,
              p.id_user, p.id_alat, p.id_petugas, p.tgl_pengajuan, p.catatan,
              u.username, u.no_telp, a.kode_alat, a.barcode,
              g.hari_terlambat, g.kondisi_kembali,
              CASE WHEN p.status = 'disetujui' AND p.tgl_kembali_rencana < CURDATE()
                   THEN 1 ELSE 0 END AS terlambat,
              GREATEST(DATEDIFF(CURDATE(), p.tgl_kembali_rencana), 0) AS hari_terlambat_sekarang
         FROM v_laporan_peminjaman v
         JOIN peminjaman p ON p.id_peminjaman = v.id_peminjaman
         JOIN users u ON u.id_user = p.id_user
         JOIN alat a ON a.id_alat = p.id_alat
         LEFT JOIN pengembalian g ON g.id_peminjaman = p.id_peminjaman
         ${where}
        ORDER BY p.tgl_pengajuan DESC, p.id_peminjaman DESC`,
      params
    );

    res.json({ data: rows });
  })
);

router.post(
  '/',
  asyncHandler(async (req, res) => {
    const id_user =
      req.user.role === 'peminjam' ? req.user.id_user : parseId(req.body.id_user, 'ID peminjam');
    const id_alat = parseId(req.body.id_alat, 'ID alat');
    const jumlah = Number.parseInt(req.body.jumlah, 10);
    const tgl_pinjam = requireDate(req.body.tgl_pinjam, 'Tanggal pinjam');
    const tgl_kembali = requireDate(req.body.tgl_kembali_rencana, 'Tanggal kembali rencana');

    if (!Number.isInteger(jumlah) || jumlah < 1) {
      throw createError(400, 'Jumlah peminjaman minimal 1 unit');
    }
    if (tgl_kembali < tgl_pinjam) {
      throw createError(400, 'Tanggal kembali rencana tidak boleh lebih awal dari tanggal pinjam');
    }

    const [userRows] = await pool.execute(
      `SELECT id_user
         FROM users
        WHERE id_user = ? AND role = 'peminjam' AND status = 'aktif'
        LIMIT 1`,
      [id_user]
    );
    if (userRows.length === 0) throw createError(404, 'Peminjam tidak ditemukan atau tidak aktif');

    const [alatRows] = await pool.execute(
      `SELECT v.stok_tersedia, v.nama_alat
         FROM v_inventaris_alat v
        WHERE v.id_alat = ? LIMIT 1`,
      [id_alat]
    );
    if (alatRows.length === 0) throw createError(404, 'Alat tidak ditemukan');

    const alat = alatRows[0];
    if (jumlah > Number(alat.stok_tersedia)) {
      throw createError(400, `Stok tidak mencukupi. Stok tersedia untuk ${alat.nama_alat} saat ini ${alat.stok_tersedia} unit.`);
    }

    const [results] = await pool.execute(
      'CALL sp_ajukan_peminjaman(?, ?, ?, ?, ?)',
      [id_user, id_alat, jumlah, tgl_pinjam, tgl_kembali]
    );
    const row = procedureRow(results);
    if (!isCreateSuccess(row)) {
      throw createError(409, row?.pesan || 'GAGAL: pengajuan peminjaman tidak dapat dibuat');
    }

    res.status(201).json({
      message: 'Pengajuan peminjaman berhasil dibuat dan menunggu persetujuan admin',
      id_peminjaman: row?.id_peminjaman_baru ?? null,
    });
  })
);

router.patch(
  '/:id/setujui',
  authorize('admin', 'petugas'),
  asyncHandler(async (req, res) => {
    const id = parseId(req.params.id, 'ID peminjaman');
    const [results] = await pool.execute('CALL sp_setujui_peminjaman(?, ?)', [id, req.user.id_user]);
    const row = procedureRow(results);

    if (!isSuccess(row)) {
      throw createError(409, row?.pesan || 'GAGAL: peminjaman tidak dapat disetujui');
    }

    res.json({ message: row.pesan });
  })
);

router.patch(
  '/:id/tolak',
  authorize('admin', 'petugas'),
  asyncHandler(async (req, res) => {
    const id = parseId(req.params.id, 'ID peminjaman');
    const catatan = cleanString(req.body.catatan);

    if (!catatan) throw createError(400, 'Catatan penolakan wajib diisi');
    if (catatan.length > 255) throw createError(400, 'Catatan maksimal 255 karakter');

    const [results] = await pool.execute('CALL sp_tolak_peminjaman(?, ?, ?)', [id, req.user.id_user, catatan]);
    const row = procedureRow(results);

    if (!isSuccess(row)) {
      throw createError(409, row?.pesan || 'GAGAL: peminjaman tidak dapat ditolak');
    }

    res.json({ message: row.pesan });
  })
);

router.post(
  '/:id/kembali',
  authorize('admin', 'petugas'),
  asyncHandler(async (req, res) => {
    const id = parseId(req.params.id, 'ID peminjaman');
    const tgl_kembali = requireDate(req.body.tgl_kembali, 'Tanggal kembali');
    const kondisi = cleanString(req.body.kondisi);

    if (!KONDISI.includes(kondisi)) {
      throw createError(400, 'Kondisi kembali tidak valid');
    }

    const [rows] = await pool.execute(
      `SELECT p.status, p.tgl_pinjam, p.tgl_kembali_rencana, a.nama_alat
         FROM peminjaman p
         JOIN alat a ON a.id_alat = p.id_alat
        WHERE p.id_peminjaman = ? LIMIT 1`,
      [id]
    );
    if (rows.length === 0) throw createError(404, 'Peminjaman tidak ditemukan');
    if (rows[0].status !== 'disetujui') {
      throw createError(409, 'Pengembalian hanya dapat diproses untuk peminjaman berstatus disetujui');
    }
    if (tgl_kembali < rows[0].tgl_pinjam) {
      throw createError(400, 'Tanggal kembali tidak boleh lebih awal dari tanggal pinjam');
    }

    const [results] = await pool.execute(
      'CALL sp_proses_pengembalian(?, ?, ?, ?)',
      [id, req.user.id_user, tgl_kembali, kondisi]
    );
    const row = procedureRow(results);

    if (row && row.pesan) {
      throw createError(409, row.pesan);
    }

    res.json({
      message: 'Pengembalian berhasil diproses',
      data: {
        hari_terlambat: Number(row?.hari_terlambat || 0),
        denda: Number(row?.denda || 0),
      },
    });
  })
);

module.exports = router;
