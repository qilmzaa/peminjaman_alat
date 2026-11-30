import { useCallback, useEffect, useState } from 'react';
import { ScrollText, Search } from 'lucide-react';
import PageHeader from '../components/PageHeader';
import EmptyState from '../components/EmptyState';
import Pagination from '../components/Pagination';
import { PageLoader } from '../components/Loading';
import { useToast } from '../context/ToastContext';
import api, { getErrorMessage } from '../api/client';
import { formatTanggalWaktu } from '../utils/format';

const LIMIT = 10;

function activityClass(activity = '') {
  if (activity.includes('DISETUJUI')) return 'bg-blue-50 text-blue-700 ring-1 ring-inset ring-blue-200';
  if (activity.includes('DITOLAK')) return 'bg-rose-50 text-rose-700 ring-1 ring-inset ring-rose-200';
  if (activity.includes('DIKEMBALIKAN')) return 'bg-emerald-50 text-emerald-700 ring-1 ring-inset ring-emerald-200';
  if (activity.includes('PENGAJUAN')) return 'bg-indigo-50 text-indigo-700 ring-1 ring-inset ring-indigo-200';
  return 'bg-slate-100 text-slate-600 ring-1 ring-inset ring-slate-200';
}

export default function LogAktivitas() {
  const toast = useToast();
  const [data, setData] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, limit: LIMIT, total: 0, totalPages: 1 });
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');

  useEffect(() => {
    const timer = window.setTimeout(() => setDebouncedSearch(search.trim()), 350);
    return () => window.clearTimeout(timer);
  }, [search]);

  useEffect(() => {
    setPage(1);
  }, [debouncedSearch]);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const params = { page, limit: LIMIT };
      if (debouncedSearch) params.q = debouncedSearch;
      const response = await api.get('/log', { params });
      setData(response.data.data);
      setPagination(response.data.pagination);
    } catch (error) {
      toast.error(getErrorMessage(error));
    } finally {
      setLoading(false);
    }
  }, [page, debouncedSearch, toast]);

  useEffect(() => {
    load();
  }, [load]);

  return (
    <div>
      <PageHeader
        title="Log Aktivitas"
        description="Jejak aktivitas pengguna dan perubahan status peminjaman yang dicatat otomatis oleh database."
      />

      <div className="card mb-5 p-4">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
          <div className="relative flex-1">
            <Search size={17} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              type="search"
              className="input pl-10"
              placeholder="Cari pengguna, aktivitas, atau keterangan..."
              value={search}
              onChange={(event) => setSearch(event.target.value)}
            />
          </div>
          <div className="rounded-xl bg-slate-50 px-3.5 py-2.5 text-center text-xs font-semibold text-slate-500">
            {pagination.total} aktivitas
          </div>
        </div>
      </div>

      {loading && data.length === 0 ? (
        <PageLoader label="Memuat log aktivitas..." />
      ) : (
        <>
          <div className={`table-shell transition-opacity ${loading ? 'opacity-60' : ''}`}>
            {data.length === 0 ? (
              <EmptyState
                icon={ScrollText}
                title="Belum ada log aktivitas"
                description="Aktivitas pengajuan, persetujuan, penolakan, dan pengembalian akan tercatat di sini."
              />
            ) : (
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Waktu</th>
                    <th>Pengguna</th>
                    <th>Aktivitas</th>
                    <th>Keterangan</th>
                  </tr>
                </thead>
                <tbody>
                  {data.map((item) => (
                    <tr key={item.id_log}>
                      <td className="whitespace-nowrap text-xs font-medium text-slate-600">
                        {formatTanggalWaktu(item.waktu)}
                      </td>
                      <td>
                        {item.nama_user ? (
                          <>
                            <p className="font-semibold text-slate-800">{item.nama_user}</p>
                            <p className="text-xs text-slate-500">@{item.username}</p>
                          </>
                        ) : (
                          <span className="text-slate-400">Sistem</span>
                        )}
                      </td>
                      <td>
                        <span className={`badge ${activityClass(item.aktivitas)}`}>{item.aktivitas}</span>
                      </td>
                      <td className="max-w-[520px] whitespace-normal text-sm text-slate-600">{item.keterangan || '-'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>

          {pagination.total > 0 ? (
            <div className="mt-3 rounded-2xl border border-slate-200 bg-white">
              <Pagination
                page={pagination.page}
                totalPages={pagination.totalPages}
                total={pagination.total}
                limit={pagination.limit}
                onPageChange={setPage}
                itemLabel="aktivitas"
              />
            </div>
          ) : null}
        </>
      )}
    </div>
  );
}
