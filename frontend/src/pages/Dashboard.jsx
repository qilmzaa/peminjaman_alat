import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowRight,
  Boxes,
  CheckCircle2,
  ClipboardCheck,
  ClipboardList,
  Clock,
  Package,
  Tags,
  Users,
  Wallet,
} from 'lucide-react';
import { PageLoader } from '../components/Loading';
import { StatusBadge } from '../components/Badges';
import EmptyState from '../components/EmptyState';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import api, { getErrorMessage } from '../api/client';
import { formatRupiah, formatTanggal, isOverdue } from '../utils/format';

const TONES = {
  indigo: 'bg-indigo-50 text-indigo-600',
  emerald: 'bg-emerald-50 text-emerald-600',
  amber: 'bg-amber-50 text-amber-600',
  rose: 'bg-rose-50 text-rose-600',
  sky: 'bg-sky-50 text-sky-600',
  violet: 'bg-violet-50 text-violet-600',
};

function StatCard({ label, value, subtext, icon: Icon, tone = 'indigo', to = null }) {
  const content = (
    <>
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">{label}</p>
          <p className="mt-2 text-2xl font-extrabold tracking-tight text-slate-900">{value}</p>
        </div>
        <div className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ${TONES[tone]}`}>
          <Icon size={21} />
        </div>
      </div>
      <p className="mt-3 text-xs leading-relaxed text-slate-500">{subtext}</p>
    </>
  );
  const className = 'card block p-5 transition hover:-translate-y-0.5 hover:shadow-md';

  return to ? (
    <Link to={to} className={className}>{content}</Link>
  ) : (
    <div className={className}>{content}</div>
  );
}

function greeting() {
  const hour = new Date().getHours();
  if (hour < 11) return 'Selamat pagi';
  if (hour < 15) return 'Selamat siang';
  if (hour < 19) return 'Selamat sore';
  return 'Selamat malam';
}

export default function Dashboard() {
  const { user } = useAuth();
  const toast = useToast();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const response = await api.get('/dashboard');
      setData(response.data);
    } catch (error) {
      toast.error(getErrorMessage(error));
    } finally {
      setLoading(false);
    }
  }, [toast]);

  useEffect(() => {
    load();
  }, [load]);

  if (loading) return <PageLoader label="Menyiapkan dashboard..." />;
  if (!data) {
    return (
      <EmptyState
        title="Dashboard gagal dimuat"
        description="Periksa koneksi ke server lalu coba kembali."
        action={<button type="button" className="btn btn-primary" onClick={load}>Coba lagi</button>}
      />
    );
  }

  const { stats, recent } = data;
  const firstName = user.nama_lengkap.split(' ')[0];
  const role = data.role || user.role;

  if (role === 'peminjam') return <PeminjamDashboard stats={stats} recent={recent} firstName={firstName} />;

  const isPetugas = role === 'petugas';
  const roleLabel = isPetugas ? 'Dashboard Petugas' : 'Dashboard Admin';

  return (
    <div>
      <div className="relative mb-6 overflow-hidden rounded-3xl bg-slate-900 px-6 py-7 text-white shadow-soft sm:px-8 sm:py-9">
        <div className="absolute -right-16 -top-20 h-64 w-64 rounded-full bg-indigo-500/30 blur-3xl" />
        <div className="absolute -bottom-24 left-1/3 h-56 w-56 rounded-full bg-violet-500/20 blur-3xl" />
        <div className="relative z-10">
          <p className="text-xs font-bold uppercase tracking-[0.18em] text-indigo-300">{roleLabel}</p>
          <h1 className="mt-2 text-2xl font-extrabold tracking-tight sm:text-3xl">
            {greeting()}, {firstName}
          </h1>
          <p className="mt-2 max-w-2xl text-sm leading-relaxed text-slate-300">
            {isPetugas
              ? 'Tinjau pengajuan, proses pengembalian, dan pantau laporan peminjaman alat.'
              : 'Kelola pengajuan, pengembalian, inventaris, dan pengguna dari satu panel.'}
          </p>
          <div className="mt-5 flex flex-wrap gap-2.5">
            <Link to="/pengajuan" className="btn bg-white text-slate-900 hover:bg-slate-100">
              <ClipboardCheck size={17} /> Kelola Peminjaman
            </Link>
            <Link to="/alat" className="btn border border-white/20 bg-white/10 text-white hover:bg-white/15">
              <Package size={17} /> {isPetugas ? 'Daftar Alat' : 'Kelola Alat'}
            </Link>
            {!isPetugas ? (
              <Link to="/pengguna" className="btn border border-white/20 bg-white/10 text-white hover:bg-white/15">
                <Users size={17} /> Kelola Pengguna
              </Link>
            ) : null}
          </div>
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="Menunggu Persetujuan"
          value={stats.menunggu}
          subtext={`Pengajuan yang perlu ditinjau ${isPetugas ? 'petugas' : 'admin'}.`}
          icon={Clock}
          tone="amber"
          to="/pengajuan"
        />
        <StatCard
          label="Sedang Dipinjam"
          value={stats.disetujui}
          subtext="Peminjaman disetujui dan belum dikembalikan."
          icon={CheckCircle2}
          tone="indigo"
          to="/pengembalian"
        />
        <StatCard
          label="Terlambat"
          value={stats.terlambat}
          subtext="Peminjaman melewati tanggal kembali rencana."
          icon={AlertTriangle}
          tone={stats.terlambat > 0 ? 'rose' : 'emerald'}
          to="/pengembalian"
        />
        <StatCard
          label="Total Denda"
          value={formatRupiah(stats.total_denda)}
          subtext={`${stats.dikembalikan} peminjaman telah dikembalikan.`}
          icon={Wallet}
          tone={Number(stats.total_denda) > 0 ? 'rose' : 'emerald'}
          to="/laporan"
        />
      </div>

      <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard label="Jenis Alat" value={stats.total_alat} subtext="Jenis alat terdaftar." icon={Package} tone="indigo" to="/alat" />
        <StatCard label="Stok Tersedia" value={stats.stok_tersedia} subtext="Unit inventaris tersedia." icon={Boxes} tone="sky" to="/alat" />
        <StatCard label="Kategori" value={stats.total_kategori} subtext="Kategori inventaris." icon={Tags} tone="emerald" to={isPetugas ? null : '/kategori'} />
        <StatCard label="Peminjam" value={stats.total_peminjam} subtext="Akun peminjam terdaftar." icon={Users} tone="violet" to={isPetugas ? null : '/pengguna'} />
      </div>

      <div className="mt-6">
        <div className="mb-3 flex items-center justify-between gap-3">
          <div>
            <h2 className="section-title">Peminjaman Perlu Perhatian</h2>
            <p className="mt-0.5 text-sm text-slate-500">Pengajuan menunggu dan peminjaman yang sedang berjalan.</p>
          </div>
          <Link to="/pengajuan" className="hidden items-center gap-1.5 text-sm font-semibold text-indigo-600 hover:text-indigo-700 sm:flex">
            Lihat semua <ArrowRight size={16} />
          </Link>
        </div>

        <div className="table-shell">
          {recent.length === 0 ? (
            <EmptyState
              title="Belum ada peminjaman"
              description="Belum ada pengajuan atau peminjaman yang perlu ditangani."
              action={<Link to="/pengajuan" className="btn btn-primary btn-sm">Buka Pengajuan</Link>}
            />
          ) : (
            <table className="data-table">
              <thead>
                <tr>
                  <th>ID</th>
                  <th>Peminjam</th>
                  <th>Alat</th>
                  <th>Jumlah</th>
                  <th>Tgl Pinjam</th>
                  <th>Kembali Rencana</th>
                  <th>Status</th>
                  <th>Denda</th>
                </tr>
              </thead>
              <tbody>
                {recent.map((item) => {
                  const overdue = isOverdue(item.tgl_kembali_rencana, item.status);
                  return (
                    <tr key={item.id_peminjaman} className={overdue ? 'bg-rose-50/70' : undefined}>
                      <td className="font-semibold text-slate-900">#{item.id_peminjaman}</td>
                      <td>{item.peminjam}</td>
                      <td>
                        <p className="font-semibold text-slate-800">{item.nama_alat}</p>
                        <p className="text-xs text-slate-500">{item.nama_kategori}</p>
                      </td>
                      <td>{item.jumlah} unit</td>
                      <td>{formatTanggal(item.tgl_pinjam)}</td>
                      <td className={overdue ? 'font-semibold text-rose-600' : undefined}>
                        {formatTanggal(item.tgl_kembali_rencana)}
                      </td>
                      <td><StatusBadge status={item.status} /></td>
                      <td className={Number(item.denda) > 0 ? 'font-semibold text-rose-600' : 'text-slate-400'}>
                        {formatRupiah(item.denda)}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
        </div>
      </div>
    </div>
  );
}

function PeminjamDashboard({ stats, recent, firstName }) {
  return (
    <div>
      <div className="relative mb-6 overflow-hidden rounded-3xl bg-slate-900 px-6 py-7 text-white shadow-soft sm:px-8 sm:py-9">
        <div className="absolute -right-16 -top-20 h-64 w-64 rounded-full bg-indigo-500/30 blur-3xl" />
        <div className="absolute -bottom-24 left-1/3 h-56 w-56 rounded-full bg-violet-500/20 blur-3xl" />
        <div className="relative z-10">
          <p className="text-xs font-bold uppercase tracking-[0.18em] text-indigo-300">Dashboard Peminjam</p>
          <h1 className="mt-2 text-2xl font-extrabold tracking-tight sm:text-3xl">
            {greeting()}, {firstName}
          </h1>
          <p className="mt-2 max-w-2xl text-sm leading-relaxed text-slate-300">
            {stats.pinjam_aktif} dari {stats.batas_aktif} peminjaman aktif. Ajukan pinjam alat dan pantau
            status pengajuan Anda di sini.
          </p>
          <div className="mt-5 flex flex-wrap gap-2.5">
            <Link to="/alat" className="btn bg-white text-slate-900 hover:bg-slate-100">
              <Package size={17} /> Lihat Daftar Alat
            </Link>
            <Link to="/peminjaman-saya" className="btn border border-white/20 bg-white/10 text-white hover:bg-white/15">
              <ClipboardList size={17} /> Peminjaman Saya
            </Link>
          </div>
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="Menunggu Persetujuan"
          value={stats.menunggu}
          subtext="Pengajuan yang menunggu tinjauan."
          icon={Clock}
          tone="amber"
          to="/peminjaman-saya"
        />
        <StatCard
          label="Sedang Dipinjam"
          value={stats.disetujui}
          subtext="Peminjaman disetujui dan belum dikembalikan."
          icon={CheckCircle2}
          tone="indigo"
          to="/peminjaman-saya"
        />
        <StatCard
          label="Terlambat"
          value={stats.terlambat}
          subtext="Peminjaman melewati tanggal kembali rencana."
          icon={AlertTriangle}
          tone={stats.terlambat > 0 ? 'rose' : 'emerald'}
          to="/peminjaman-saya"
        />
        <StatCard
          label="Total Denda"
          value={formatRupiah(stats.total_denda)}
          subtext={`${stats.dikembalikan} peminjaman telah dikembalikan.`}
          icon={Wallet}
          tone={Number(stats.total_denda) > 0 ? 'rose' : 'emerald'}
          to="/peminjaman-saya"
        />
      </div>

      <div className="mt-6">
        <div className="mb-3 flex items-center justify-between gap-3">
          <div>
            <h2 className="section-title">Peminjaman Terbaru</h2>
            <p className="mt-0.5 text-sm text-slate-500">Enam peminjaman terakhir yang Anda ajukan.</p>
          </div>
          <Link to="/peminjaman-saya" className="hidden items-center gap-1.5 text-sm font-semibold text-indigo-600 hover:text-indigo-700 sm:flex">
            Lihat semua <ArrowRight size={16} />
          </Link>
        </div>

        <div className="table-shell">
          {recent.length === 0 ? (
            <EmptyState
              title="Belum ada peminjaman"
              description="Ajukan pinjam alat pertama Anda dari daftar alat."
              action={<Link to="/alat" className="btn btn-primary btn-sm">Buka Daftar Alat</Link>}
            />
          ) : (
            <table className="data-table">
              <thead>
                <tr>
                  <th>ID</th>
                  <th>Alat</th>
                  <th>Jumlah</th>
                  <th>Tgl Pinjam</th>
                  <th>Kembali Rencana</th>
                  <th>Status</th>
                  <th>Denda</th>
                </tr>
              </thead>
              <tbody>
                {recent.map((item) => {
                  const overdue = isOverdue(item.tgl_kembali_rencana, item.status);
                  return (
                    <tr key={item.id_peminjaman} className={overdue ? 'bg-rose-50/70' : undefined}>
                      <td className="font-semibold text-slate-900">#{item.id_peminjaman}</td>
                      <td>
                        <p className="font-semibold text-slate-800">{item.nama_alat}</p>
                        <p className="text-xs text-slate-500">{item.nama_kategori}</p>
                      </td>
                      <td>{item.jumlah} unit</td>
                      <td>{formatTanggal(item.tgl_pinjam)}</td>
                      <td className={overdue ? 'font-semibold text-rose-600' : undefined}>
                        {formatTanggal(item.tgl_kembali_rencana)}
                      </td>
                      <td><StatusBadge status={item.status} /></td>
                      <td className={Number(item.denda) > 0 ? 'font-semibold text-rose-600' : 'text-slate-400'}>
                        {formatRupiah(item.denda)}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
        </div>
      </div>
    </div>
  );
}
