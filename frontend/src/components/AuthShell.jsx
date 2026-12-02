import { Link } from 'react-router-dom';
import { ArrowLeft, Boxes, CheckCircle2, ShieldCheck } from 'lucide-react';

const FEATURES = [
  'Admin: kelola alat, kategori, pengguna, laporan, dan log aktivitas.',
  'Petugas: setujui pengajuan, proses pengembalian, dan cetak label.',
  'Peminjam: ajukan pinjam alat dan pantau peminjaman sendiri.',
];

export default function AuthShell({ children }) {
  return (
    <div className="min-h-screen bg-slate-100 lg:grid lg:grid-cols-[1.05fr_1fr]">
      <aside className="relative hidden overflow-hidden bg-slate-950 lg:flex">
        <div className="absolute inset-0 bg-gradient-to-br from-indigo-950 via-slate-950 to-violet-950" />
        <div className="absolute -left-24 top-16 h-80 w-80 rounded-full bg-indigo-600/20 blur-3xl" />
        <div className="absolute -right-20 bottom-0 h-96 w-96 rounded-full bg-violet-500/20 blur-3xl" />
        <div className="absolute left-1/3 top-1/2 h-56 w-56 rounded-full bg-sky-500/10 blur-3xl" />

        <div className="relative z-10 flex h-full w-full flex-col justify-between p-10 xl:p-14">
          <div className="flex items-center gap-3">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-indigo-500 shadow-lg shadow-indigo-950/50">
              <Boxes size={26} className="text-white" />
            </div>
            <div>
              <p className="text-base font-extrabold tracking-tight text-white">Lab RPL</p>
              <p className="text-[11px] font-medium uppercase tracking-[0.18em] text-slate-400">Peminjaman Alat</p>
            </div>
          </div>

          <div className="max-w-lg">
            <span className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/5 px-3 py-1.5 text-xs font-semibold text-indigo-200">
              <ShieldCheck size={14} />
              Sistem Inventaris Laboratorium
            </span>
            <h1 className="mt-6 text-4xl font-extrabold leading-[1.15] tracking-tight text-white xl:text-[44px]">
              Kelola peminjaman alat laboratorium dengan lebih mudah.
            </h1>
            <p className="mt-4 text-[15px] leading-relaxed text-slate-300">
              Satu tempat untuk mengajukan peminjaman, menyetujui pengajuan, memproses pengembalian, dan memantau
              laporan inventaris Lab RPL — dengan hak akses yang jelas untuk admin, petugas, dan peminjam.
            </p>
            <ul className="mt-8 space-y-3.5">
              {FEATURES.map((feature) => (
                <li key={feature} className="flex items-start gap-3 text-sm text-slate-200">
                  <CheckCircle2 size={19} className="mt-0.5 shrink-0 text-emerald-400" />
                  <span>{feature}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="rounded-2xl border border-white/10 bg-white/5 p-5 backdrop-blur">
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">Tiga peran pengguna</p>
            <p className="mt-2 text-xs leading-relaxed text-slate-300">
              Admin mengelola seluruh sistem, petugas menangani pengajuan dan pengembalian, dan peminjam mengajukan
              pinjam alat laboratorium.
            </p>
          </div>
        </div>
      </aside>

      <main className="flex min-h-screen items-center justify-center px-5 py-10 sm:px-8">
        <div className="w-full max-w-md">
          <Link
            to="/"
            className="mb-6 inline-flex w-fit items-center gap-1.5 rounded-lg px-2 py-1.5 -ml-2 text-sm font-semibold text-slate-500 transition hover:bg-slate-200/60 hover:text-indigo-600 focus:outline-none focus:ring-2 focus:ring-slate-300"
          >
            <ArrowLeft size={16} />
            Kembali ke beranda
          </Link>

          <div className="mb-8 flex items-center gap-3 lg:hidden">
            <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-indigo-600 shadow-lg shadow-indigo-600/25">
              <Boxes size={23} className="text-white" />
            </div>
            <div>
              <p className="text-base font-extrabold tracking-tight text-slate-900">Lab RPL</p>
              <p className="text-[11px] font-medium uppercase tracking-[0.16em] text-slate-500">Peminjaman Alat</p>
            </div>
          </div>

          {children}

          <p className="mt-10 text-center text-[11px] leading-relaxed text-slate-400">
            Peminjaman Alat Lab RPL &copy; {new Date().getFullYear()}
            <br />
            Sistem informasi inventaris laboratorium.
          </p>
        </div>
      </main>
    </div>
  );
}
