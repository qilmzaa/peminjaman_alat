import { useCallback, useEffect, useState } from 'react';
import { AlertTriangle, BarChart3, CheckCircle2, Filter, RotateCcw, Search, Wallet } from 'lucide-react';
import PageHeader from '../components/PageHeader';
import EmptyState from '../components/EmptyState';
import Pagination from '../components/Pagination';
import { StatusBadge } from '../components/Badges';
import { PageLoader, Spinner } from '../components/Loading';
import { useToast } from '../context/ToastContext';
import api, { getErrorMessage } from '../api/client';
import { formatRupiah, formatTanggal, isOverdue } from '../utils/format';
import { STATUS_OPTIONS } from '../utils/constants';

const LIMIT = 10;
const INITIAL_FILTERS = { status: '', start: '', end: '', q: '' };

export default function Laporan() {
  const toast = useToast();
  const [data, setData] = useState([]);
  const [summary, setSummary] = useState({
    total_transaksi: 0,
    total_denda: 0,
    total_terlambat: 0,
    total_dikembalikan: 0,
  });
  const [filters, setFilters] = useState(INITIAL_FILTERS);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);

  const fetchData = useCallback(
    async (params) => {
      setLoading(true);
      try {
        const response = await api.get('/laporan', { params });
        setData(response.data.data);
        setSummary(response.data.ringkasan);
        setPage(1);
      } catch (error) {
        toast.error(getErrorMessage(error));
      } finally {
        setLoading(false);
      }
    },
    [toast]
  );

  useEffect(() => {
    fetchData({});
  }, [fetchData]);

  const handleSubmit = (event) => {
    event.preventDefault();
    if (filters.start && filters.end && filters.start > filters.end) {
      toast.error('Tanggal awal tidak boleh melebihi tanggal akhir');
      return;
    }
    const params = {};
    Object.entries(filters).forEach(([key, value]) => {
      if (value) params[key] = value;
    });
    fetchData(params);
  };

  const handleReset = () => {
    setFilters(INITIAL_FILTERS);
    fetchData({});
  };

  const totalPages = Math.max(1, Math.ceil(data.length / LIMIT));
  const paginated = data.slice((page - 1) * LIMIT, page * LIMIT);

  return (
    <div>
      <PageHeader
        title="Laporan Peminjaman"
        description="Rekap seluruh transaksi peminjaman, status, keterlambatan, dan total denda."
      />

      <form onSubmit={handleSubmit} className="card mb-5 p-4">
        <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-5">
          <div>
            <label htmlFor="filter-status" className="label">
              Status
            </label>
            <select
              id="filter-status"
              className="input"
              value={filters.status}
              onChange={(event) => setFilters((current) => ({ ...current, status: event.target.value }))}
            >
              <option value="">Semua status</option>
              {STATUS_OPTIONS.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="filter-start" className="label">
              Dari tanggal
            </label>
            <input
              id="filter-start"
              type="date"
              className="input"
              value={filters.start}
              onChange={(event) => setFilters((current) => ({ ...current, start: event.target.value }))}
            />
          </div>
          <div>
            <label htmlFor="filter-end" className="label">
              Sampai tanggal
            </label>
            <input
              id="filter-end"
              type="date"
              className="input"
              value={filters.end}
              onChange={(event) => setFilters((current) => ({ ...current, end: event.target.value }))}
            />
          </div>
          <div>
            <label htmlFor="filter-q" className="label">
              Pencarian
            </label>
            <div className="relative">
              <Search size={16} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                id="filter-q"
                type="search"
                className="input pl-9"
                placeholder="Peminjam / alat"
                value={filters.q}
                onChange={(event) => setFilters((current) => ({ ...current, q: event.target.value }))}
              />
            </div>
          </div>
          <div className="flex items-end gap-2">
            <button type="submit" className="btn btn-primary flex-1" disabled={loading}>
              {loading ? <Spinner size={16} /> : <Filter size={16} />}
              Terapkan
            </button>
            <button type="button" className="btn btn-secondary !px-3" onClick={handleReset} disabled={loading} title="Reset filter">
              <RotateCcw size={16} />
            </button>
          </div>
        </div>
        <p className="mt-2 text-[11px] text-slate-400">Rentang tanggal berdasarkan tanggal pinjam.</p>
      </form>

      <div className="mb-5 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <div className="card flex items-center gap-3 p-4">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600">
            <BarChart3 size={20} />
          </div>
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">Total transaksi</p>
            <p className="mt-0.5 text-xl font-extrabold text-slate-900">{summary.total_transaksi}</p>
          </div>
        </div>
        <div className={`card flex items-center gap-3 p-4 ${Number(summary.total_denda) > 0 ? 'border-rose-200 bg-rose-50/40' : ''}`}>
          <div className={`flex h-11 w-11 items-center justify-center rounded-xl ${Number(summary.total_denda) > 0 ? 'bg-rose-100 text-rose-600' : 'bg-emerald-50 text-emerald-600'}`}>
            <Wallet size={20} />
          </div>
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">Total denda</p>
            <p className={`mt-0.5 text-xl font-extrabold ${Number(summary.total_denda) > 0 ? 'text-rose-600' : 'text-slate-900'}`}>
              {formatRupiah(summary.total_denda)}
            </p>
          </div>
        </div>
        <div className="card flex items-center gap-3 p-4">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-amber-50 text-amber-600">
            <AlertTriangle size={20} />
          </div>
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">Pengembalian terlambat</p>
            <p className="mt-0.5 text-xl font-extrabold text-slate-900">{summary.total_terlambat}</p>
          </div>
        </div>
        <div className="card flex items-center gap-3 p-4">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600">
            <CheckCircle2 size={20} />
          </div>
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">Sudah dikembalikan</p>
            <p className="mt-0.5 text-xl font-extrabold text-slate-900">{summary.total_dikembalikan}</p>
          </div>
        </div>
      </div>

      {loading ? (
        <PageLoader label="Menyusun laporan..." />
      ) : (
        <>
          <div className="table-shell">
            {paginated.length === 0 ? (
              <EmptyState
                icon={BarChart3}
                title="Tidak ada data laporan"
                description="Tidak ada transaksi yang sesuai dengan filter yang dipilih."
              />
            ) : (
              <table className="data-table">
                <thead>
                  <tr>
                    <th>ID</th>
                    <th>Peminjam</th>
                    <th>Alat</th>
                    <th>Kategori</th>
                    <th>Jumlah</th>
                    <th>Tgl Pinjam</th>
                    <th>Kembali Rencana</th>
                    <th>Tgl Kembali</th>
                    <th>Denda</th>
                    <th>Status</th>
                  </tr>
                </thead>
                <tbody>
                  {paginated.map((item) => {
                    const overdue = isOverdue(item.tgl_kembali_rencana, item.status);
                    return (
                      <tr key={item.id_peminjaman} className={overdue ? 'bg-rose-50/70' : undefined}>
                        <td className="font-semibold text-slate-900">#{item.id_peminjaman}</td>
                        <td>{item.peminjam}</td>
                        <td className="font-medium text-slate-800">{item.nama_alat}</td>
                        <td>{item.nama_kategori}</td>
                        <td>{item.jumlah} unit</td>
                        <td>{formatTanggal(item.tgl_pinjam)}</td>
                        <td className={overdue ? 'font-semibold text-rose-600' : undefined}>
                          {formatTanggal(item.tgl_kembali_rencana)}
                        </td>
                        <td>{item.tgl_kembali ? formatTanggal(item.tgl_kembali) : '-'}</td>
                        <td className={Number(item.denda) > 0 ? 'font-semibold text-rose-600' : 'text-slate-400'}>
                          {formatRupiah(item.denda)}
                        </td>
                        <td>
                          <StatusBadge status={item.status} />
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            )}
          </div>

          {data.length > 0 ? (
            <div className="mt-3 rounded-2xl border border-slate-200 bg-white">
              <Pagination
                page={page}
                totalPages={totalPages}
                total={data.length}
                limit={LIMIT}
                onPageChange={setPage}
                itemLabel="transaksi"
              />
            </div>
          ) : null}
        </>
      )}
    </div>
  );
}
