import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { AlertTriangle, ClipboardList, Printer } from 'lucide-react';
import PageHeader from '../components/PageHeader';
import EmptyState from '../components/EmptyState';
import Pagination from '../components/Pagination';
import { StatusBadge } from '../components/Badges';
import StrukPeminjaman from '../components/StrukPeminjaman';
import { PageLoader } from '../components/Loading';
import { useToast } from '../context/ToastContext';
import { useAuth } from '../context/AuthContext';
import api, { getErrorMessage } from '../api/client';
import { formatRupiah, formatTanggal, isOverdue, toDateOnly } from '../utils/format';
import { STATUS_OPTIONS } from '../utils/constants';

const LIMIT = 10;

const FILTERS = [{ value: '', label: 'Semua' }, ...STATUS_OPTIONS];

function isRejected(item) {
  return item.status === 'ditolak';
}

function isReturnedLate(item) {
  if (item.status !== 'dikembalikan' || !item.tgl_kembali || !item.tgl_kembali_rencana) return false;
  return toDateOnly(item.tgl_kembali) > toDateOnly(item.tgl_kembali_rencana);
}

export default function PeminjamanSaya() {
  const toast = useToast();
  const { user } = useAuth();
  const [data, setData] = useState([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState('');
  const [page, setPage] = useState(1);
  const [struk, setStruk] = useState(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const response = await api.get('/peminjaman');
      setData(response.data.data);
    } catch (error) {
      toast.error(getErrorMessage(error));
    } finally {
      setLoading(false);
    }
  }, [toast]);

  useEffect(() => {
    load();
  }, [load]);

  const filtered = useMemo(() => {
    if (!statusFilter) return data;
    return data.filter((item) => item.status === statusFilter);
  }, [data, statusFilter]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / LIMIT));
  const paginated = filtered.slice((page - 1) * LIMIT, page * LIMIT);

  useEffect(() => {
    setPage(1);
  }, [statusFilter]);

  useEffect(() => {
    if (page > totalPages) setPage(totalPages);
  }, [page, totalPages]);

  // Cetak struk: tunggu React selesai me-render area struk, lalu panggil dialog cetak.
  useEffect(() => {
    if (!struk) return undefined;
    const handleAfterPrint = () => setStruk(null);
    window.addEventListener('afterprint', handleAfterPrint);
    const timer = window.setTimeout(() => window.print(), 80);
    return () => {
      window.removeEventListener('afterprint', handleAfterPrint);
      window.clearTimeout(timer);
    };
  }, [struk]);

  if (struk) {
    return (
      <StrukPeminjaman
        data={struk}
        petugas={user?.nama_lengkap}
        onClose={() => setStruk(null)}
      />
    );
  }

  if (loading) return <PageLoader label="Memuat peminjaman Anda..." />;

  return (
    <div>
      <PageHeader
        title="Peminjaman Saya"
        description="Riwayat seluruh peminjaman alat yang Anda ajukan beserta status, tanggal kembali, dan denda."
      />

      <div className="card mb-5 p-4">
        <div className="flex flex-wrap items-center gap-2">
          {FILTERS.map((option) => {
            const active = statusFilter === option.value;
            return (
              <button
                key={option.value || 'semua'}
                type="button"
                onClick={() => setStatusFilter(option.value)}
                className={`rounded-xl px-3.5 py-2 text-xs font-semibold transition ${
                  active
                    ? 'bg-indigo-600 text-white shadow-sm'
                    : 'border border-slate-200 bg-white text-slate-600 hover:border-indigo-300 hover:text-indigo-600'
                }`}
              >
                {option.label}
              </button>
            );
          })}
        </div>
      </div>

      <div className="table-shell">
        {paginated.length === 0 ? (
          <EmptyState
            icon={ClipboardList}
            title="Tidak ada peminjaman"
            description={
              statusFilter
                ? 'Tidak ada peminjaman dengan status tersebut.'
                : 'Anda belum pernah mengajukan peminjaman alat.'
            }
            action={
              !statusFilter ? (
                <Link to="/alat" className="btn btn-primary btn-sm">
                  Ajukan Pinjam
                </Link>
              ) : null
            }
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
                <th>Dikembalikan</th>
                <th>Status</th>
                <th>Denda</th>
                <th>Catatan</th>
                <th className="text-right">Aksi</th>
              </tr>
            </thead>
            <tbody>
              {paginated.map((item) => {
                const overdue = isOverdue(item.tgl_kembali_rencana, item.status);
                const lateReturn = isReturnedLate(item);
                const rejected = isRejected(item);
                return (
                  <tr key={item.id_peminjaman} className={overdue ? 'bg-rose-50/70' : undefined}>
                    <td className="font-semibold text-slate-900">#{item.id_peminjaman}</td>
                    <td>
                      <p className="font-semibold text-slate-800">{item.nama_alat}</p>
                      <p className="text-xs text-slate-500">
                        {item.kode_alat} · {item.nama_kategori}
                      </p>
                    </td>
                    <td>{item.jumlah} unit</td>
                    <td>{formatTanggal(item.tgl_pinjam)}</td>
                    <td className={overdue ? 'font-semibold text-rose-600' : undefined}>
                      <span className="inline-flex items-center gap-1.5">
                        {overdue ? <AlertTriangle size={14} className="text-rose-500" /> : null}
                        {formatTanggal(item.tgl_kembali_rencana)}
                      </span>
                    </td>
                    <td className={lateReturn ? 'font-semibold text-rose-600' : undefined}>
                      {item.tgl_kembali ? formatTanggal(item.tgl_kembali) : '-'}
                    </td>
                    <td>
                      <div className="flex flex-col gap-1">
                        <StatusBadge status={item.status} />
                        {overdue ? (
                          <span className="text-[11px] font-semibold text-rose-600">Terlambat</span>
                        ) : null}
                      </div>
                    </td>
                    <td className={Number(item.denda) > 0 ? 'font-semibold text-rose-600' : 'text-slate-400'}>
                      {formatRupiah(item.denda)}
                    </td>
                    <td className="max-w-[220px] whitespace-normal text-xs text-slate-500">
                      {rejected && item.catatan ? item.catatan : '-'}
                    </td>
                    <td>
                      <div className="flex justify-end">
                        {item.status === 'disetujui' || item.status === 'dikembalikan' ? (
                          <button
                            type="button"
                            className="btn btn-secondary btn-sm"
                            onClick={() => setStruk(item)}
                          >
                            <Printer size={14} />
                            Cetak Struk
                          </button>
                        ) : (
                          <span className="text-xs text-slate-400">—</span>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </div>

      {filtered.length > 0 ? (
        <div className="mt-3 rounded-2xl border border-slate-200 bg-white">
          <Pagination
            page={page}
            totalPages={totalPages}
            total={filtered.length}
            limit={LIMIT}
            onPageChange={setPage}
            itemLabel="peminjaman"
          />
        </div>
      ) : null}
    </div>
  );
}
