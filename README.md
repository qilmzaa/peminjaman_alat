# Peminjaman Alat Lab RPL

Aplikasi web khusus admin untuk mengelola peminjaman alat laboratorium RPL: pengajuan atas nama peminjam, persetujuan/penolakan, pengembalian beserta denda keterlambatan, inventaris, laporan, pengguna, dan log aktivitas.

Aplikasi memakai **React + Vite + Tailwind CSS** di frontend dan **Node.js + Express + MySQL/MariaDB** di backend. Backend memanfaatkan database `db_peminjaman_alat` yang sudah ada **tanpa mengubah struktur tabel, trigger, function, atau stored procedure**.

---

## Fitur Utama

- Login admin dengan `SHA2(password, 256)`; akun aktif ber-role selain `admin` ditolak dengan pesan "Hanya admin yang dapat masuk".
- Autentikasi JWT (disimpan di `localStorage`) dan pembatasan fitur operasional ke role `admin`.
- Tidak ada registrasi publik atau halaman khusus petugas/peminjam.
- Dashboard admin.
- Alur peminjaman lengkap:
  1. Admin mengajukan peminjaman atas nama peminjam aktif.
  2. Admin menyetujui atau menolak pengajuan.
  3. Admin memproses pengembalian.
- Validasi stok, batas maksimal **3 peminjaman aktif** per peminjam, dan perhitungan denda keterlambatan.
- Barcode CODE128, cetak label admin, serta pemindaian saat memproses pengembalian.
- CRUD alat dan kategori (admin).
- Manajemen pengguna: tambah, ubah, reset password, aktif/nonaktif (admin).
- Laporan peminjaman dengan filter status, tanggal, pencarian, dan ringkasan total denda.
- Log aktivitas dengan pagination server-side.
- Pagination, modal, toast, loading state, konfirmasi hapus, format rupiah/tanggal, dan tampilan responsif.
- Semua query menggunakan prepared statement (`?`); password tidak pernah dikirim ke frontend.
- Error API dikembalikan dalam format JSON `{ "message": "..." }` dengan HTTP status yang sesuai.

---

## Teknologi

| Bagian    | Teknologi |
|-----------|-----------|
| Frontend  | React 18, Vite 5, React Router 6, Axios, Tailwind CSS 3, Lucide React |
| Backend   | Node.js 18+, Express 4, mysql2/promise, jsonwebtoken, cors, dotenv |
| Database  | MySQL/MariaDB (XAMPP), database `db_peminjaman_alat` |

---

## Struktur Proyek

```
peminjaman_alat/
├─ backend/
│  ├─ .env                  # konfigurasi lokal (jangan di-commit)
│  ├─ .env.example          # contoh konfigurasi
│  ├─ package.json
│  └─ src/
│     ├─ index.js           # entry point Express
│     ├─ db.js              # connection pool mysql2
│     ├─ config/
│     ├─ middleware/        # auth, role, error handler
│     ├─ routes/            # auth, alat, kategori, peminjaman, users, laporan, log, dashboard
│     └─ utils/
├─ frontend/
│  ├─ package.json
│  ├─ vite.config.js        # proxy /api → http://localhost:5000
│  ├─ tailwind.config.js
│  └─ src/
│     ├─ App.jsx            # routing + protected routes
│     ├─ api/               # axios client
│     ├─ components/        # layout, modal, pagination, badge, dll.
│     ├─ context/           # AuthContext, ToastContext
│     ├─ pages/             # halaman admin dan login
│     └─ utils/             # format rupiah/tanggal, konstanta
└─ README.md
```

---

## Prasyarat

1. **Node.js 18+** dan npm.
2. **XAMPP** dengan MySQL/MariaDB berjalan.
3. Database `db_peminjaman_alat` sudah tersedia (tabel, view, function, procedure, trigger, dan data awal). Aplikasi ini tidak membuat atau mengubah objek database tersebut.

Objek database yang digunakan backend:

- Tabel: `users`, `kategori`, `alat`, `peminjaman`, `pengembalian`, `log_aktivitas`
- View: `v_inventaris_alat`, `v_laporan_peminjaman`
- Function: `fn_pinjam_aktif`, `fn_hitung_denda`
- Procedure: `sp_ajukan_peminjaman`, `sp_setujui_peminjaman`, `sp_tolak_peminjaman`, `sp_proses_pengembalian`
- Trigger: `trg_alat_bi_barcode`, `trg_alat_bu_cek_stok`, `trg_peminjaman_ai_log`, `trg_peminjaman_au_log`, `trg_pengembalian_ai`

---

## Instalasi

### 1. Backend

```bash
cd backend
npm install
```

Salin konfigurasi contoh lalu sesuaikan dengan environment lokal:

```bash
copy .env.example .env        # Windows
# atau
cp .env.example .env          # Linux/macOS
```

Isi `backend/.env`:

```env
PORT=5000
NODE_ENV=development

DB_HOST=localhost
DB_PORT=3306
DB_USER=root
DB_PASSWORD=
DB_NAME=db_peminjaman_alat

JWT_SECRET=ganti-dengan-string-acak-yang-panjang
JWT_EXPIRES_IN=8h

CORS_ORIGIN=http://localhost:5173
```

> Untuk XAMPP bawaan, biasanya `DB_USER=root` dan `DB_PASSWORD=` (kosong).

Jalankan backend:

```bash
npm run dev     # node --watch
# atau
npm start
```

Backend berjalan di `http://localhost:5000`. Cek kesehatan API:

```bash
curl http://localhost:5000/api/health
```

### 2. Frontend

Buka terminal lain:

```bash
cd frontend
npm install
npm run dev
```

Frontend berjalan di `http://localhost:5173` (Vite mem-proxy `/api` ke `http://localhost:5000`).

Jika backend berada di alamat lain, buat `frontend/.env`:

```env
VITE_API_URL=http://localhost:5000/api
```

Build produksi:

```bash
npm run build
npm run preview
```

---

## Akun Demo

Data awal database menyediakan akun admin berikut:

| Role  | Username | Password   |
|-------|----------|------------|
| Admin | `admin`  | `admin123` |

Petugas dan peminjam yang tersisa di tabel pengguna hanya dapat dikelola admin; mereka tidak dapat login ke panel.

---

## Daftar Endpoint API

Semua endpoint operasional (kecuali login dan health check) memerlukan header:

```
Authorization: Bearer <token>
```

### Umum

| Method | Endpoint        | Akses | Keterangan |
|--------|-----------------|-------|------------|
| GET    | `/api`          | Publik | Info API |
| GET    | `/api/health`   | Publik | Cek koneksi database |

### Auth

| Method | Endpoint             | Akses   | Keterangan |
|--------|----------------------|---------|------------|
| POST   | `/api/auth/login`    | Publik  | Login (`username`, `password`) |
| GET    | `/api/auth/me`       | Admin   | Profil admin saat ini |

### Dashboard

| Method | Endpoint         | Akses | Keterangan |
|--------|------------------|-------|------------|
| GET    | `/api/dashboard` | Admin | Statistik & data terbaru untuk panel admin |

### Alat

| Method | Endpoint          | Akses            | Keterangan |
|--------|-------------------|------------------|------------|
| GET    | `/api/alat`       | Admin            | Daftar alat; filter `q`, `id_kategori` |
| GET    | `/api/alat/:id`   | Admin            | Detail alat |
| GET    | `/api/alat/barcode/:barcode` | Admin | Cari alat berdasarkan barcode |
| POST   | `/api/alat`       | Admin            | Tambah alat |
| PUT    | `/api/alat/:id`   | Admin            | Ubah alat |
| DELETE | `/api/alat/:id`   | Admin            | Hapus alat |

### Kategori

| Method | Endpoint              | Akses | Keterangan |
|--------|-----------------------|-------|------------|
| GET    | `/api/kategori`       | Admin | Daftar kategori + jumlah alat |
| POST   | `/api/kategori`       | Admin | Tambah kategori |
| PUT    | `/api/kategori/:id`   | Admin | Ubah kategori |
| DELETE | `/api/kategori/:id`   | Admin | Hapus kategori |

### Peminjaman

| Method | Endpoint                       | Akses           | Keterangan |
|--------|--------------------------------|-----------------|------------|
| GET    | `/api/peminjaman`              | Admin           | Daftar transaksi; filter `status`, `q`, `start`, `end`, `id_user` |
| GET    | `/api/peminjaman/aktif-by-barcode/:barcode` | Admin | Peminjaman aktif berdasarkan barcode alat |
| POST   | `/api/peminjaman`              | Admin           | Ajukan atas nama peminjam (`id_user`, `id_alat`, `jumlah`, `tgl_pinjam`, `tgl_kembali_rencana`) |
| PATCH  | `/api/peminjaman/:id/setujui`  | Admin           | Setujui pengajuan |
| PATCH  | `/api/peminjaman/:id/tolak`    | Admin           | Tolak pengajuan (`catatan` wajib) |
| POST   | `/api/peminjaman/:id/kembali`  | Admin           | Proses pengembalian (`tgl_kembali`, `kondisi`) |

### Laporan, Pengguna, Log

| Method | Endpoint         | Akses          | Keterangan |
|--------|------------------|----------------|------------|
| GET    | `/api/laporan`   | Admin          | Laporan + ringkasan; filter `status`, `start`, `end`, `q` |
| GET    | `/api/users`     | Admin          | Daftar pengguna; pagination `page`, `limit`; filter `q`, `role`, `status` |
| POST   | `/api/users`     | Admin          | Tambah pengguna |
| PUT    | `/api/users/:id` | Admin          | Ubah data/reset password/status pengguna |
| GET    | `/api/log`       | Admin          | Log aktivitas; pagination `page`, `limit`; filter `q` |

---

## Aturan Bisnis Penting

- **Login** memakai `password = SHA2(?, 256)`, `status = 'aktif'`, dan `role = 'admin'`.
- **Batas 3 peminjaman aktif** ditegakkan oleh `sp_ajukan_peminjaman`; admin memilih peminjam aktif pada form pengajuan.
- **Stok** divalidasi sebelum pengajuan melalui view `v_inventaris_alat`.
- **Persetujuan/penolakan** memanggil stored procedure yang sudah ada dan memeriksa pesan hasilnya.
- **Pengembalian** memanggil `sp_proses_pengembalian`; denda dihitung berdasarkan keterlambatan dan dikembalikan ke frontend untuk ditampilkan.
- **Foreign key / duplikasi data** dipetakan menjadi pesan error yang mudah dipahami (misalnya username sudah dipakai atau data masih dipakai).
- **Akun sendiri** tidak dapat dinonaktifkan oleh admin yang sedang login.

---

## Hasil Pengujian

Pengujian dilakukan pada environment lokal XAMPP:

- **API smoke test:** 67/67 skenario lulus, mencakup autentikasi, otorisasi role, registrasi, batas 3 peminjaman aktif, validasi stok, persetujuan/penolakan, pengembalian dengan denda keterlambatan, CRUD alat/kategori/pengguna, laporan, log, dan error handling.
- **UI end-to-end:** login salah menampilkan pesan error, login tiap role berhasil, registrasi peminjam, pengajuan, persetujuan petugas, pengembalian dengan denda, verifikasi log, dan tampilan mobile berjalan sesuai harapan.
- **Build produksi frontend:** `npm run build` berhasil tanpa error.
- **Console browser:** tidak ada error JavaScript setelah perbaikan validasi pola username pada halaman registrasi.

---

## Catatan

- Jangan meng-commit file `backend/.env` karena berisi kredensial lokal dan `JWT_SECRET`.
- Aplikasi tidak menjalankan migrasi atau perubahan skema database. Pastikan database `db_peminjaman_alat` sudah diimpor sebelum menjalankan backend.
- Untuk menghentikan server, tekan `Ctrl+C` pada masing-masing terminal.
# peminjaman_alat
