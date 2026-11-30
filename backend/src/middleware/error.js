function notFound(req, res) {
  res.status(404).json({ message: 'Endpoint tidak ditemukan' });
}

function errorHandler(err, req, res, next) {
  if (res.headersSent) return next(err);

  if (err.type === 'entity.parse.failed') {
    return res.status(400).json({ message: 'Format JSON pada permintaan tidak valid' });
  }

  if (err.status && err.expose) {
    return res.status(err.status).json({ message: err.message });
  }

  const code = err.code || '';
  const sqlState = err.sqlState || '';

  if (code === 'ER_SIGNAL_EXCEPTION' || sqlState === '45000') {
    return res.status(409).json({ message: err.sqlMessage || 'Permintaan ditolak oleh aturan database' });
  }

  if (code === 'ER_DUP_ENTRY') {
    return res.status(409).json({ message: 'Data sudah ada. Pastikan nilai unik tidak digunakan oleh data lain.' });
  }

  if (code === 'ER_ROW_IS_REFERENCED_2') {
    return res.status(409).json({ message: 'Data tidak dapat dihapus karena masih digunakan oleh data lain.' });
  }

  if (code === 'ER_NO_REFERENCED_ROW_2') {
    return res.status(400).json({ message: 'Data referensi yang dipilih tidak ditemukan.' });
  }

  if (code === 'ER_CHECK_CONSTRAINT_VIOLATED') {
    return res.status(400).json({ message: 'Data tidak memenuhi aturan validasi database.' });
  }

  if (code === 'ER_DATA_TOO_LONG') {
    return res.status(400).json({ message: 'Data yang dimasukkan terlalu panjang.' });
  }

  if (code === 'ER_TRUNCATED_WRONG_VALUE' || code === 'WARN_DATA_TRUNCATED') {
    return res.status(400).json({ message: 'Format data yang dikirim tidak valid.' });
  }

  if (code === 'ECONNREFUSED' || code === 'ER_ACCESS_DENIED_ERROR') {
    console.error('[database]', err.message);
    return res.status(500).json({ message: 'Tidak dapat terhubung ke database. Pastikan MySQL XAMPP sudah berjalan.' });
  }

  console.error('[server]', err);
  return res.status(500).json({ message: 'Terjadi kesalahan pada server. Silakan coba lagi.' });
}

module.exports = { notFound, errorHandler };
