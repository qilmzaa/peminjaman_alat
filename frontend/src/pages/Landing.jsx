import { Link } from 'react-router-dom';
import {
  ArrowRight,
  BarChart3,
  Boxes,
  ClipboardCheck,
  Clock,
  LockKeyhole,
  RotateCcw,
  ScanLine,
  ShieldCheck,
  UserRound,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';

const FITUR = [
  {
    icon: UserRound,
    title: 'Untuk Peminjam',
    description:
      'Cari alat, ajukan pinjam, dan pantau status pengajuan beserta riwayat peminjaman Anda sendiri.',
    action: 'Daftar sebagai peminjam',
    to: '/register',
  },
  {
    icon: ClipboardCheck,
    title: 'Untuk Petugas',
    description:
      'Setujui atau tolak pengajuan, proses pengembalian dengan scan barcode, dan cetak label alat.',
    action: 'Masuk sebagai petugas',
    to: '/login',
  },
  {
    icon: ShieldCheck,
    title: 'Untuk Admin',
    description:
      'Kelola alat, kategori, pengguna, laporan inventaris, dan seluruh log aktivitas sistem.',
    action: 'Masuk sebagai admin',
    to: '/login',
  },
];

const FOKUS = [
  {
    icon: Clock,
    title: 'Cepat',
    description: 'Pengajuan dan persetujuan berjalan tanpa kertas serta tanpa antre di laboratorium.',
  },
  {
    icon: LockKeyhole,
    title: 'Aman',
    description: 'Hak akses ketat — setiap peran hanya melihat data yang menjadi wewenangnya.',
  },
  {
    icon: ScanLine,
    title: 'Terlacak',
    description: 'Barcode unik pada setiap unit membuat alat mudah dipantau saat keluar dan masuk.',
  },
  {
    icon: BarChart3,
    title: 'Transparan',
    description: 'Riwayat peminjaman, denda keterlambatan, dan log aktivitas tercatat lengkap.',
  },
];

const LANGKAH = [
  {
    step: '01',
    icon: UserRound,
    title: 'Buat akun',
    description: 'Daftar gratis sebagai peminjam memakai nama dan username pilihan Anda.',
  },
  {
    step: '02',
    icon: ClipboardCheck,
    title: 'Ajukan pinjam',
    description: 'Pilih alat laboratorium, tentukan tanggal pinjam, lalu kirim pengajuan.',
  },
  {
    step: '03',
    icon: RotateCcw,
    title: 'Ambil & kembalikan',
    description: 'Setelah disetujui, ambil alat dan kembalikan tepat waktu dengan scan barcode.',
  },
];

const STATISTIK = [
  { value: '3 peran', label: 'Admin, petugas, dan peminjam' },
  { value: 'Barcode unik', label: 'Untuk setiap unit alat' },
  { value: 'Denda otomatis', label: 'Dihitung saat pengembalian' },
];

export default function Landing() {
  const { user } = useAuth();

  return (
    <div className="min-h-screen bg-white">
      {/* ================= NAVBAR ================= */}
      <header className="sticky top-0 z-40 border-b border-white/10 bg-slate-950/85 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
          <a href="#beranda" className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-500 shadow-lg shadow-indigo-950/50">
              <Boxes size={22} className="text-white" />
            </div>
            <div>
              <p className="text-sm font-extrabold tracking-tight text-white">Lab RPL</p>
              <p className="text-[10px] font-medium uppercase tracking-[0.16em] text-slate-400">
                Peminjaman Alat
              </p>
            </div>
          </a>

          <nav className="hidden items-center gap-1 md:flex">
            <a
              href="#fitur"
              className="rounded-lg px-3 py-2 text-sm font-medium text-slate-300 transition hover:bg-white/10 hover:text-white"
            >
              Fitur
            </a>
            <a
              href="#fokus"
              className="rounded-lg px-3 py-2 text-sm font-medium text-slate-300 transition hover:bg-white/10 hover:text-white"
            >
              Keunggulan
            </a>
            <a
              href="#cara-kerja"
              className="rounded-lg px-3 py-2 text-sm font-medium text-slate-300 transition hover:bg-white/10 hover:text-white"
            >
              Cara Kerja
            </a>
            <a
              href="#kontak"
              className="rounded-lg px-3 py-2 text-sm font-medium text-slate-300 transition hover:bg-white/10 hover:text-white"
            >
              Kontak
            </a>
          </nav>

          {user ? (
            <Link to="/dashboard" className="btn btn-primary shrink-0">
              Buka Dashboard
              <ArrowRight size={16} />
            </Link>
          ) : (
            <div className="flex shrink-0 items-center gap-2">
              <Link
                to="/login"
                className="inline-flex items-center justify-center gap-2 rounded-xl px-3.5 py-2.5 text-sm font-semibold text-slate-200 transition hover:bg-white/10 hover:text-white focus:outline-none focus:ring-2 focus:ring-white/30 sm:px-4"
              >
                Masuk
              </Link>
              <Link to="/register" className="btn btn-primary">
                Daftar
              </Link>
            </div>
          )}
        </div>
      </header>

      {/* ================= HERO ================= */}
      <section id="beranda" className="relative overflow-hidden bg-slate-950">
        {/* Foto pemandangan sebagai latar penuh */}
        <div
          className="absolute inset-0 bg-cover bg-center"
          style={{ backgroundImage: "url('/hero-pemandangan.jpg')" }}
          aria-hidden="true"
        />
        {/* Overlay gelap agar judul, tombol, dan statistik tetap terbaca */}
        <div className="absolute inset-0 bg-gradient-to-r from-slate-950 via-slate-950/90 to-slate-950/40" />
        <div className="absolute inset-0 bg-gradient-to-t from-slate-950/95 via-slate-950/35 to-transparent" />
        {/* Sentuhan warna brand di atas foto */}
        <div className="absolute -left-24 top-0 h-96 w-96 rounded-full bg-indigo-600/20 blur-3xl" />
        <div className="absolute -right-20 top-24 h-96 w-96 rounded-full bg-violet-500/15 blur-3xl" />
        <div className="absolute bottom-0 left-1/3 h-72 w-72 rounded-full bg-sky-500/10 blur-3xl" />

        <div className="relative z-10 mx-auto max-w-7xl px-4 pb-24 pt-16 sm:px-6 sm:pt-20 lg:px-8 lg:pb-32 lg:pt-24">
          <div className="max-w-3xl">
            <span className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/5 px-3.5 py-1.5 text-xs font-semibold text-indigo-200">
              <ShieldCheck size={14} />
              Sistem Inventaris Laboratorium
            </span>

            <h1 className="mt-6 text-4xl font-extrabold leading-[1.12] tracking-tight text-white sm:text-5xl lg:text-[56px]">
              Peminjaman alat laboratorium, <span className="text-indigo-400">cepat dan terlacak.</span>
            </h1>

            <p className="mt-5 max-w-2xl text-[15px] leading-relaxed text-slate-300 sm:text-base">
              Ajukan, setujui, dan kembalikan alat praktikum dalam satu sistem — lengkap dengan barcode
              untuk setiap unit serta laporan inventaris yang mudah dibaca. Tersedia untuk admin,
              petugas, dan peminjam.
            </p>

            <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:items-center">
              {user ? (
                <>
                  <Link to="/dashboard" className="btn btn-primary !px-6 !py-3">
                    Buka Dashboard
                    <ArrowRight size={17} />
                  </Link>
                  <Link
                    to="/alat"
                    className="inline-flex items-center justify-center gap-2 rounded-xl border border-white/25 bg-white/5 px-6 py-3 text-sm font-semibold text-white transition hover:bg-white/15 focus:outline-none focus:ring-2 focus:ring-white/30"
                  >
                    Lihat Daftar Alat
                  </Link>
                </>
              ) : (
                <>
                  <Link to="/register" className="btn btn-primary !px-6 !py-3">
                    Daftar Sekarang
                    <ArrowRight size={17} />
                  </Link>
                  <Link
                    to="/login"
                    className="inline-flex items-center justify-center gap-2 rounded-xl border border-white/25 bg-white/5 px-6 py-3 text-sm font-semibold text-white transition hover:bg-white/15 focus:outline-none focus:ring-2 focus:ring-white/30"
                  >
                    Masuk ke Akun
                  </Link>
                </>
              )}
            </div>

            <dl className="mt-12 grid max-w-2xl grid-cols-1 gap-5 border-t border-white/10 pt-8 sm:grid-cols-3">
              {STATISTIK.map((item) => (
                <div key={item.value}>
                  <dt className="text-lg font-extrabold tracking-tight text-white">{item.value}</dt>
                  <dd className="mt-1 text-xs leading-relaxed text-slate-400">{item.label}</dd>
                </div>
              ))}
            </dl>
          </div>
        </div>
      </section>

      {/* ================= 3 KARTU FITUR ================= */}
      <section id="fitur" className="relative z-10 -mt-14 scroll-mt-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="grid gap-5 md:grid-cols-3">
            {FITUR.map((item) => {
              const Icon = item.icon;
              return (
                <div
                  key={item.title}
                  className="card flex flex-col p-6 shadow-lg shadow-slate-200/60 transition hover:-translate-y-1 hover:shadow-xl"
                >
                  <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-indigo-50 text-indigo-600">
                    <Icon size={24} />
                  </div>
                  <h2 className="mt-4 text-base font-bold text-slate-900">{item.title}</h2>
                  <p className="mt-2 flex-1 text-sm leading-relaxed text-slate-500">{item.description}</p>
                  <Link
                    to={item.to}
                    className="mt-4 inline-flex items-center gap-1.5 text-sm font-semibold text-indigo-600 transition hover:text-indigo-700"
                  >
                    {item.action}
                    <ArrowRight size={15} />
                  </Link>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* ================= FOKUS LAYANAN ================= */}
      <section id="fokus" className="scroll-mt-20 bg-slate-50 py-16 sm:py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="mx-auto max-w-2xl text-center">
            <p className="text-xs font-bold uppercase tracking-[0.18em] text-indigo-600">
              Mengapa memilih kami
            </p>
            <h2 className="mt-3 text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">
              Fokus layanan kami
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-slate-500">
              Dirancang untuk kebutuhan laboratorium: proses yang ringkas, data yang akurat, dan
              pertanggungjawaban yang jelas.
            </p>
          </div>

          <div className="mt-12 grid gap-8 sm:grid-cols-2 lg:grid-cols-4">
            {FOKUS.map((item) => {
              const Icon = item.icon;
              return (
                <div key={item.title} className="text-center">
                  <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-white text-indigo-600 shadow-sm ring-1 ring-slate-200">
                    <Icon size={26} />
                  </div>
                  <h3 className="mt-4 text-base font-bold text-slate-900">{item.title}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-slate-500">{item.description}</p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* ================= CARA KERJA ================= */}
      <section id="cara-kerja" className="scroll-mt-20 py-16 sm:py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="mx-auto max-w-2xl text-center">
            <p className="text-xs font-bold uppercase tracking-[0.18em] text-indigo-600">Alur singkat</p>
            <h2 className="mt-3 text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">
              Cara kerjanya
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-slate-500">
              Tiga langkah dari mendaftar sampai mengembalikan alat laboratorium.
            </p>
          </div>

          <div className="mt-12 grid gap-5 md:grid-cols-3">
            {LANGKAH.map((item) => {
              const Icon = item.icon;
              return (
                <div key={item.step} className="card relative overflow-hidden p-6">
                  <span className="absolute right-5 top-4 text-4xl font-extrabold tracking-tight text-slate-100">
                    {item.step}
                  </span>
                  <div className="relative flex h-12 w-12 items-center justify-center rounded-2xl bg-indigo-600 text-white shadow-lg shadow-indigo-600/25">
                    <Icon size={23} />
                  </div>
                  <h3 className="relative mt-4 text-base font-bold text-slate-900">{item.title}</h3>
                  <p className="relative mt-2 text-sm leading-relaxed text-slate-500">
                    {item.description}
                  </p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* ================= CTA ================= */}
      <section className="pb-16 sm:pb-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="relative overflow-hidden rounded-3xl bg-indigo-600 px-6 py-12 text-center shadow-xl shadow-indigo-600/20 sm:px-10 sm:py-16">
            <div className="absolute -left-16 -top-16 h-56 w-56 rounded-full bg-white/10 blur-2xl" />
            <div className="absolute -bottom-20 -right-10 h-64 w-64 rounded-full bg-violet-400/30 blur-2xl" />

            <div className="relative z-10 mx-auto max-w-2xl">
              <h2 className="text-2xl font-extrabold tracking-tight text-white sm:text-3xl">
                Siap mulai meminjam alat laboratorium?
              </h2>
              <p className="mt-3 text-sm leading-relaxed text-indigo-100 sm:text-base">
                Buat akun peminjam sekarang — gratis, tanpa kertas, dan langsung bisa mengajukan
                peminjaman alat praktikum.
              </p>

              <div className="mt-7 flex flex-col items-center justify-center gap-3 sm:flex-row">
                <Link
                  to="/register"
                  className="inline-flex items-center justify-center gap-2 rounded-xl bg-white px-6 py-3 text-sm font-semibold text-indigo-700 shadow-sm transition hover:bg-indigo-50 focus:outline-none focus:ring-2 focus:ring-white/60"
                >
                  Daftar Gratis
                  <ArrowRight size={16} />
                </Link>
                <Link
                  to="/login"
                  className="inline-flex items-center justify-center gap-2 rounded-xl border border-white/40 px-6 py-3 text-sm font-semibold text-white transition hover:bg-white/10 focus:outline-none focus:ring-2 focus:ring-white/50"
                >
                  Sudah punya akun? Masuk
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ================= FOOTER ================= */}
      <footer id="kontak" className="scroll-mt-20 border-t border-white/10 bg-slate-950">
        <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
          <div className="flex flex-col gap-8 md:flex-row md:items-start md:justify-between">
            <div className="max-w-sm">
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-500">
                  <Boxes size={22} className="text-white" />
                </div>
                <div>
                  <p className="text-sm font-extrabold tracking-tight text-white">Lab RPL</p>
                  <p className="text-[10px] font-medium uppercase tracking-[0.16em] text-slate-400">
                    Peminjaman Alat
                  </p>
                </div>
              </div>
              <p className="mt-4 text-sm leading-relaxed text-slate-400">
                Sistem informasi inventaris laboratorium untuk mengelola peminjaman alat praktikum
                beserta pengajuan, pengembalian, dan laporannya.
              </p>
            </div>

            <div className="grid grid-cols-2 gap-8 sm:gap-12">
              <div>
                <p className="text-xs font-bold uppercase tracking-wider text-slate-500">Navigasi</p>
                <ul className="mt-3 space-y-2.5">
                  <li>
                    <a href="#fitur" className="text-sm text-slate-400 transition hover:text-white">
                      Fitur
                    </a>
                  </li>
                  <li>
                    <a href="#fokus" className="text-sm text-slate-400 transition hover:text-white">
                      Keunggulan
                    </a>
                  </li>
                  <li>
                    <a href="#cara-kerja" className="text-sm text-slate-400 transition hover:text-white">
                      Cara Kerja
                    </a>
                  </li>
                </ul>
              </div>
              <div>
                <p className="text-xs font-bold uppercase tracking-wider text-slate-500">Akun</p>
                <ul className="mt-3 space-y-2.5">
                  <li>
                    <Link to="/login" className="text-sm text-slate-400 transition hover:text-white">
                      Masuk
                    </Link>
                  </li>
                  <li>
                    <Link to="/register" className="text-sm text-slate-400 transition hover:text-white">
                      Daftar
                    </Link>
                  </li>
                </ul>
              </div>
            </div>
          </div>

          <div className="mt-10 border-t border-white/10 pt-6 text-center text-[11px] text-slate-500">
            Peminjaman Alat Lab RPL &copy; {new Date().getFullYear()} &middot; Sistem informasi
            inventaris laboratorium.
          </div>
        </div>
      </footer>
    </div>
  );
}
