# Peminjaman Alat Lab RPL

Aplikasi web untuk mengelola peminjaman alat laboratorium RPL dengan **tiga peran pengguna**: admin, petugas, dan peminjam. Fitur mencakup pengajuan atas nama peminjam, persetujuan/penolakan, pengembalian beserta denda keterlambatan, inventaris, laporan, pengguna, dan log aktivitas. Peminjam dapat mendaftar sendiri melalui halaman `/register` dan mengajukan pinjam alat secara mandiri.

Halaman depan (`/`) adalah **landing page publik** yang bisa dibuka tanpa login — memuat ringkasan fitur, alur peminjaman, serta tombol **Masuk** dan **Daftar**. Pengunjung yang sudah login akan melihat tombol **Buka Dashboard** sebagai gantinya.

Aplikasi memakai **React + Vite + Tailwind CSS** di frontend dan **Node.js + Express + MySQL/MariaDB** di backend. Backend memanfaatkan database `db_peminjaman_alat` yang sudah ada **tanpa mengubah struktur tabel, trigger, function, atau stored procedure**.

---

## Peran dan Hak Akses

| Fitur | Admin | Petugas | Peminjam |
|-------|:-----:|:-------:|:--------:|
| Login & dashboard | ✔ | ✔ | ✔ (dashboard sendiri) |
| Pengajuan (ajukan, setujui, tolak) | ✔ | ✔ | Ajukan milik sendiri saja |
| Pengembalian (termasuk scan barcode) | ✔ | ✔ | — |
| Laporan peminjaman | ✔ | ✔ | — |
| Daftar alat | ✔ (kelola) | ✔ (hanya baca) | ✔ (tombol Ajukan Pinjam) |
| Cetak label barcode | ✔ | ✔ | — |
| Kategori alat | ✔ | — | — |
| Manajemen pengguna | ✔ | — | — |
| Log aktivitas | ✔ | — | — |
| Peminjaman Saya (riwayat sendiri) | — | — | ✔ |
| Register publik (`/register`) | — | — | ✔ (akun baru role peminjam) |

Hak akses **ditegakkan di backend** melalui middleware `authenticate` + `authorize(...)` pada setiap route, bukan hanya dengan menyembunyikan menu di frontend. Peminjam selalu dibatasi pada data miliknya sendiri (`id_user` dipaksa dari token JWT).

---

## Fitur Utama

- **Landing page publik di `/`** (`pages/Landing.jsx`): navbar, hero berlatar foto pemandangan (`public/hero-pemandangan.jpg`) dengan overlay gelap, kartu peran (peminjam/petugas/admin), keunggulan, alur 3 langkah, CTA, dan footer. Tanpa login; tombol berubah menjadi **Buka Dashboard** bila pengunjung sudah masuk.
- Login semua peran (`admin`, `petugas`, `peminjam`) dengan `SHA2(password, 256)` dan status `aktif`.
- Register publik di `/register` untuk membuat akun peminjam baru (username unik, duplikat → 409).
- Autentikasi JWT (disimpan di `localStorage`) dengan pembatasan peran per endpoint.
- Dashboard per peran: statistik global (admin/petugas) atau statistik pribadi + batas 3 peminjaman aktif (peminjam).
- Alur peminjaman lengkap:
  1. Peminjam mengajukan sendiri, atau admin/petugas mengajukan atas nama peminjam.
  2. Admin/petugas menyetujui atau menolak pengajuan.
  3. Admin/petugas memproses pengembalian.
- Validasi stok, batas maksimal **3 peminjaman aktif** per peminjam, dan perhitungan denda keterlambatan.
- Barcode CODE128 per unit (`ALT-001-1`, `ALT-001-2`, ...) yang dibuat di web tanpa mengubah database — tersedia di halaman Cetak Label dan Detail Alat. Saat scan, barcode unit dikenali sebagai alat dasarnya.
- Cetak label barcode, serta pemindaian (barcode dasar maupun barcode unit) saat memproses pengembalian. Sebelum cetak, muncul **ringkasan cetak** berisi daftar barang beserta jumlah label dan rentang barcode tiap alat — jumlahnya dapat diubah langsung di ringkasan, sehingga hanya barang pilihan yang tercetak (bukan seluruh stok).
- Halaman Cetak Label juga dapat **menyertakan struk peminjaman** (pilihan "Sertakan struk peminjaman"). Satu lembar cetak A4 lalu berisi **struk di bagian atas dan label barcode di bawahnya**, dipisah garis putus-putus. Pilihan "Tanpa struk" mempertahankan perilaku lama (label saja). `StrukPeminjaman` menerima prop `embedded` agar dapat dipakai di dalam halaman lain tanpa toolbar dan tanpa batas lebar `max-w-sm`.
- **Struk pengembalian** yang dapat dicetak dari modal "Pengembalian Berhasil": memuat logo web, no. struk, petugas, tanggal pinjam – dikembalikan, hari terlambat, total denda bila ada, serta **gambar barcode CODE128** alatnya sehingga struk sekaligus dapat dipindai.
- **Struk peminjaman** yang dapat dicetak dari halaman Pengembalian (kolom Aksi, saat serah-terima) dan Peminjaman Saya: memuat logo web, no. struk, data peminjam, alat beserta **gambar barcode** (dan rentang barcode unit bila jumlah lebih dari satu), periode pinjam, dan status.
- Hasil scan barcode **ditampilkan di dalam modal scan** (bukan toast sesaat): barcode terbaca tetapi tanpa pinjaman aktif akan menyebutkan nama alatnya, dan barcode yang tidak terdaftar akan menyebutkan alasannya. Kolom input juga tetap menerima ketikan scanner USB walaupun fokus sempat berpindah.
- CRUD alat dan kategori (admin saja); petugas hanya membaca daftar alat.
- Manajemen pengguna (admin): tambah, ubah, reset password, aktif/nonaktif.
- Laporan peminjaman (admin & petugas) dengan filter status, tanggal, pencarian, dan ringkasan total denda.
- Log aktivitas (admin) dengan pagination server-side.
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
│     ├─ pages/             # landing page, halaman admin, dan login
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

Data awal database menyediakan akun berikut:

| Role     | Username  | Password    |
|----------|-----------|-------------|
| Admin    | `admin`   | `admin123`  |
| Petugas  | `petugas1`| `petugas123`|
| Peminjam | `siswa1`  | `siswa123`  |
| Peminjam | `siswa2`  | `siswa123`  |

Peminjam baru dapat mendaftar sendiri lewat halaman `/register` (atau dibuat admin dari halaman Pengguna). Akun petugas dan admin hanya dibuat oleh admin.

---

## Daftar Endpoint API

Semua endpoint operasional (kecuali login, register, dan health check) memerlukan header:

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
| POST   | `/api/auth/login`    | Publik  | Login semua peran (`username`, `password`) |
| POST   | `/api/auth/register` | Publik  | Daftar akun peminjam baru (`nama_lengkap`, `username`, `password`, `no_telp` opsional) |
| GET    | `/api/auth/me`       | Semua peran login | Profil pengguna saat ini |

### Dashboard

| Method | Endpoint         | Akses | Keterangan |
|--------|------------------|-------|------------|
| GET    | `/api/dashboard` | Admin, Petugas, Peminjam | Statistik global (admin/petugas) atau statistik pribadi (peminjam) |

### Alat

| Method | Endpoint          | Akses            | Keterangan |
|--------|-------------------|------------------|------------|
| GET    | `/api/alat`       | Semua peran login | Daftar alat; filter `q`, `id_kategori` |
| GET    | `/api/alat/:id`   | Semua peran login | Detail alat |
| GET    | `/api/alat/barcode/:barcode` | Semua peran login | Cari alat berdasarkan barcode |
| POST   | `/api/alat`       | Admin            | Tambah alat |
| PUT    | `/api/alat/:id`   | Admin            | Ubah alat |
| DELETE | `/api/alat/:id`   | Admin            | Hapus alat |

### Kategori

| Method | Endpoint              | Akses | Keterangan |
|--------|-----------------------|-------|------------|
| GET    | `/api/kategori`       | Semua peran login | Daftar kategori + jumlah alat |
| POST   | `/api/kategori`       | Admin | Tambah kategori |
| PUT    | `/api/kategori/:id`   | Admin | Ubah kategori |
| DELETE | `/api/kategori/:id`   | Admin | Hapus kategori |

### Peminjaman

| Method | Endpoint                       | Akses           | Keterangan |
|--------|--------------------------------|-----------------|------------|
| GET    | `/api/peminjaman`              | Semua peran login | Daftar transaksi; filter `status`, `q`, `start`, `end`, `id_user`. Peminjam selalu melihat data miliknya sendiri |
| GET    | `/api/peminjaman/aktif-by-barcode/:barcode` | Admin, Petugas | Peminjaman aktif berdasarkan barcode alat |
| POST   | `/api/peminjaman`              | Semua peran login | Ajukan peminjaman (`id_alat`, `jumlah`, `tgl_pinjam`, `tgl_kembali_rencana`). Peminjam tidak mengirim `id_user`; admin/petugas wajib mengirim `id_user` peminjam |
| PATCH  | `/api/peminjaman/:id/setujui`  | Admin, Petugas  | Setujui pengajuan |
| PATCH  | `/api/peminjaman/:id/tolak`    | Admin, Petugas  | Tolak pengajuan (`catatan` wajib) |
| POST   | `/api/peminjaman/:id/kembali`  | Admin, Petugas  | Proses pengembalian (`tgl_kembali`, `kondisi`) |

### Laporan, Pengguna, Log

| Method | Endpoint         | Akses          | Keterangan |
|--------|------------------|----------------|------------|
| GET    | `/api/laporan`   | Admin, Petugas | Laporan + ringkasan; filter `status`, `start`, `end`, `q` |
| GET    | `/api/users/peminjam` | Admin, Petugas | Daftar peminjam aktif (`id_user`, `nama_lengkap`, `username`) untuk form pengajuan |
| GET    | `/api/users`     | Admin          | Daftar pengguna; pagination `page`, `limit`; filter `q`, `role`, `status` |
| POST   | `/api/users`     | Admin          | Tambah pengguna |
| PUT    | `/api/users/:id` | Admin          | Ubah data/reset password/status pengguna |
| GET    | `/api/log`       | Admin          | Log aktivitas; pagination `page`, `limit`; filter `q` |

---

## Aturan Bisnis Penting

- **Login** memakai `password = SHA2(?, 256)`, `status = 'aktif'`, dan terbuka untuk semua role (`admin`, `petugas`, `peminjam`).
- **Register publik** hanya membuat akun ber-role `peminjam` dengan status `aktif`.
- **Batas 3 peminjaman aktif** ditegakkan oleh `sp_ajukan_peminjaman`; admin/petugas memilih peminjam aktif pada form pengajuan, peminjam mengajukan untuk dirinya sendiri.
- **Stok** divalidasi sebelum pengajuan melalui view `v_inventaris_alat`.
- **Persetujuan/penolakan** (admin & petugas) memanggil stored procedure yang sudah ada dan memeriksa pesan hasilnya.
- **Pengembalian** memanggil `sp_proses_pengembalian`; denda dihitung berdasarkan keterlambatan dan dikembalikan ke frontend untuk ditampilkan. Hasilnya tersedia sebagai **struk cetak** (`StrukPengembalian`) berisi logo web, tanggal pinjam – dikembalikan, nominal denda, dan gambar barcode alat. Saat mencetak, halaman hanya merender area struk sehingga sidebar/header tidak ikut tercetak dan tidak menghasilkan halaman kosong.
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
