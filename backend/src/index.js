require('dotenv').config();

const express = require('express');
const cors = require('cors');
const { pool, testConnection } = require('./db');
const { notFound, errorHandler } = require('./middleware/error');

const authRoutes = require('./routes/auth');
const alatRoutes = require('./routes/alat');
const kategoriRoutes = require('./routes/kategori');
const peminjamanRoutes = require('./routes/peminjaman');
const laporanRoutes = require('./routes/laporan');
const usersRoutes = require('./routes/users');
const logRoutes = require('./routes/log');
const dashboardRoutes = require('./routes/dashboard');
const backupRoutes = require('./routes/backup');

const app = express();
const PORT = Number(process.env.PORT || 5000);

app.disable('x-powered-by');

// Dipasang sebelum parser JSON umum: file SQL yang diunggah untuk restore bisa
// lebih besar daripada batas 1mb yang berlaku untuk endpoint lain.
app.use('/api/backup', express.json({ limit: '10mb' }), backupRoutes);
app.use(express.json({ limit: '1mb' }));

const allowedOrigins = (process.env.CORS_ORIGIN || '')
  .split(',')
  .map((origin) => origin.trim())
  .filter(Boolean);

app.use(
  cors({
    origin: allowedOrigins.length > 0 ? allowedOrigins : true,
  })
);

app.get('/api', (req, res) => {
  res.json({ message: 'API Peminjaman Alat Lab RPL berjalan' });
});

app.get('/api/health', async (req, res, next) => {
  try {
    await pool.query('SELECT 1');
    res.json({ status: 'ok', database: 'terhubung' });
  } catch (error) {
    next(error);
  }
});

app.use('/api/auth', authRoutes);
app.use('/api/alat', alatRoutes);
app.use('/api/kategori', kategoriRoutes);
app.use('/api/peminjaman', peminjamanRoutes);
app.use('/api/laporan', laporanRoutes);
app.use('/api/users', usersRoutes);
app.use('/api/log', logRoutes);
app.use('/api/dashboard', dashboardRoutes);

app.use(notFound);
app.use(errorHandler);

async function start() {
  try {
    await testConnection();
    console.log(`[database] Terhubung ke ${process.env.DB_NAME || 'db_peminjaman_alat'}`);
  } catch (error) {
    console.error('[database] Gagal terhubung:', error.message);
    console.error('Pastikan MySQL XAMPP sudah berjalan dan konfigurasi backend/.env benar.');
    process.exit(1);
  }

  const server = app.listen(PORT, () => {
    console.log(`[server] API berjalan di http://localhost:${PORT}/api`);
  });

  const shutdown = async () => {
    console.log('\n[server] Menghentikan server...');
    server.close(async () => {
      await pool.end();
      process.exit(0);
    });
  };

  process.on('SIGINT', shutdown);
  process.on('SIGTERM', shutdown);
}

start();

module.exports = app;
