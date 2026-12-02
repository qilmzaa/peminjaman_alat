import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  AlertTriangle,
  CheckCircle2,
  Printer,
  RotateCcw,
  ScanLine,
  Wallet,
} from 'lucide-react';
import PageHeader from '../components/PageHeader';
import EmptyState from '../components/EmptyState';
import Pagination from '../components/Pagination';
import Modal from '../components/Modal';
import BarcodeScanner from '../components/BarcodeScanner';
import StrukPengembalian from '../components/StrukPengembalian';
import StrukPeminjaman from '../components/StrukPeminjaman';
import { OverdueBadge } from '../components/Badges';
import { PageLoader, Spinner } from '../components/Loading';
import { useToast } from '../context/ToastContext';
import { useAuth } from '../context/AuthContext';
import api, { getErrorMessage } from '../api/client';
import { diffDays, formatRupiah, formatTanggal, isOverdue, todayISO } from '../utils/format';
import { DENDA_PER_HARI_PER_UNIT, KONDISI_OPTIONS } from '../utils/constants';

const LIMIT = 10;

export default function Pengembalian() {
  const toast = useToast();
  const { user } = useAuth();
  const [data, setData] = useState([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [target, setTarget] = useState(null);
  const [form, setForm] = useState({ tgl_kembali: todayISO(), kondisi: 'baik' });
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [result, setResult] = useState(null);
  // struk: { type: 'pengembalian' | 'peminjaman', data } — null saat tidak mencetak.
  const [struk, setStruk] = useState(null);
  const [scanOpen, setScanOpen] = useState(false);
  const [scanMatches, setScanMatches] = useState([]);
  const [scanNotice, setScanNotice] = useState(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const response = await api.get('/peminjaman', { params: { status: 'disetujui' } });
      setData(response.data.data);
    } catch (requestError) {
      toast.error(getErrorMessage(requestError));
    } finally {
      setLoading(false);
    }
  }, [toast]);

  useEffect(() => {
    load();
  }, [load]);

  const totalPages = Math.max(1, Math.ceil(data.length / LIMIT));
  const paginated = data.slice((page - 1) * LIMIT, page * LIMIT);
  const overdueCount = useMemo(() => data.filter((item) => isOverdue(item.tgl_kembali_rencana, item.status)).length, [data]);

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

  const openProcess = (item) => {
    setTarget(item);
    setForm({ tgl_kembali: todayISO(), kondisi: 'baik' });
    setError('');
  };

  const openScanner = () => {
    setScanNotice(null);
    setScanMatches([]);
    setScanOpen(true);
  };

  const handleBarcodeScan = async (value) => {
    setScanMatches([]);
    setScanNotice({ type: 'info', text: `Memeriksa barcode ${value}...` });
    try {
      const { data } = await api.get(`/peminjaman/aktif-by-barcode/${encodeURIComponent(value)}`);
      const matches = data.data || [];
      const alat = data.alat;

      if (matches.length === 0) {
        // Barcode terbaca dengan benar, tetapi memang tidak ada pinjaman aktif.
        setScanNotice({
          type: 'info',
          text: alat
            ? `Barcode terbaca — ${alat.nama_alat} (${alat.kode_alat}). Namun tidak ada peminjaman aktif untuk alat ini, sehingga tidak ada yang bisa diproses pengembaliannya.`
            : `Barcode ${value} terbaca, tetapi tidak ada peminjaman aktif.`,
        });
        return;
      }
      if (matches.length === 1) {
        setScanNotice(null);
        setScanOpen(false);
        openProcess(matches[0]);
        return;
      }
      setScanNotice(null);
      setScanOpen(false);
      setScanMatches(matches);
    } catch (requestError) {
      setScanNotice({ type: 'error', text: getErrorMessage(requestError) });
    }
  };

  const lateDays = target ? Math.max(0, diffDays(target.tgl_kembali_rencana, form.tgl_kembali)) : 0;
  const estimatedDenda = target ? lateDays * Number(target.jumlah) * DENDA_PER_HARI_PER_UNIT : 0;

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (!target) return;
    if (!form.tgl_kembali) {
      setError('Tanggal kembali wajib diisi');
      return;
    }
    if (form.tgl_kembali < target.tgl_pinjam) {
      setError('Tanggal kembali tidak boleh lebih awal dari tanggal pinjam');
      return;
    }

    setSubmitting(true);
    setError('');
    try {
      const { data: response } = await api.post(`/peminjaman/${target.id_peminjaman}/kembali`, {
        tgl_kembali: form.tgl_kembali,
        kondisi: form.kondisi,
      });
      toast.success(response.message);
      setResult({
        ...response.data,
        id_peminjaman: target.id_peminjaman,
        peminjam: target.peminjam,
        username: target.username,
        nama_alat: target.nama_alat,
        kode_alat: target.kode_alat,
        barcode: target.barcode || target.kode_alat,
        nama_kategori: target.nama_kategori,
        jumlah: target.jumlah,
        tgl_pinjam: target.tgl_pinjam,
        tgl_kembali_rencana: target.tgl_kembali_rencana,
        tgl_kembali: form.tgl_kembali,
        kondisi: form.kondisi,
      });
      setTarget(null);
      load();
    } catch (requestError) {
      setError(getErrorMessage(requestError));
    } finally {
      setSubmitting(false);
    }
  };

  // Saat mencetak, hanya struk yang dirender agar dialog cetak tidak
  // menangkap sidebar/header dan tidak menghasilkan halaman kosong.
  if (struk) {
    return struk.type === 'peminjaman' ? (
      <StrukPeminjaman
        data={struk.data}
        petugas={user?.nama_lengkap}
        onClose={() => setStruk(null)}
      />
    ) : (
      <StrukPengembalian
        data={struk.data}
        petugas={user?.nama_lengkap}
        onClose={() => setStruk(null)}
      />
    );
  }

  if (loading) return <PageLoader label="Memuat peminjaman aktif..." />;

  return (
    <div>
      <PageHeader
        title="Proses Pengembalian"
        description="Catat pengembalian alat, kondisi saat dikembalikan, serta denda keterlambatan."
        actions={
          <button type="button" className="btn btn-primary" onClick={openScanner}>
            <ScanLine size={17} />
            Scan Barcode
          </button>
        }
      />

      <div className="mb-5 flex flex-col gap-3 rounded-2xl border border-indigo-200 bg-indigo-50 px-4 py-3.5 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-start gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-indigo-100 text-indigo-700">
            <ScanLine size={20} />
          </div>
          <div>
            <p className="text-sm font-bold text-indigo-900">Scan barcode untuk menemukan peminjaman</p>
            <p className="text-xs leading-relaxed text-indigo-700">
              Pindai barcode alat. Jika ada lebih dari satu peminjaman aktif, pilih peminjaman yang akan diproses.
            </p>
          </div>
        </div>
        <button type="button" className="btn btn-secondary btn-sm shrink-0" onClick={openScanner}>
          <ScanLine size={14} />
          Mulai Scan
        </button>
      </div>

      <div className="mb-5 grid gap-4 sm:grid-cols-2">
        <div className="card flex items-center gap-3 p-4">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600">
            <RotateCcw size={20} />
          </div>
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">Sedang dipinjam</p>
            <p className="mt-0.5 text-xl font-extrabold text-slate-900">{data.length} peminjaman</p>
          </div>
        </div>
        <div className="card flex items-center gap-3 p-4">
          <div className={`flex h-11 w-11 items-center justify-center rounded-xl ${overdueCount > 0 ? 'bg-rose-50 text-rose-600' : 'bg-emerald-50 text-emerald-600'}`}>
            <AlertTriangle size={20} />
          </div>
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">Melewati tenggat</p>
            <p className={`mt-0.5 text-xl font-extrabold ${overdueCount > 0 ? 'text-rose-600' : 'text-slate-900'}`}>
              {overdueCount} peminjaman
            </p>
          </div>
        </div>
      </div>

      <div className="mb-4 flex items-start gap-2.5 rounded-2xl border border-slate-200 bg-white px-4 py-3 text-xs text-slate-500">
        <AlertCircle size={16} className="mt-0.5 shrink-0 text-indigo-500" />
        <p className="leading-relaxed">
          Baris berwarna merah menandakan peminjaman yang sudah melewati tanggal kembali rencana. Denda dihitung
          otomatis oleh database sebesar <span className="font-semibold text-slate-700">{formatRupiah(DENDA_PER_HARI_PER_UNIT)}</span>{' '}
          per hari per unit.
        </p>
      </div>

      <div className="table-shell">
        {paginated.length === 0 ? (
          <EmptyState
            icon={RotateCcw}
            title="Tidak ada peminjaman aktif"
            description="Semua peminjaman yang disetujui sudah dikembalikan, atau belum ada pengajuan yang disetujui."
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
                <th>Keterlambatan</th>
                <th className="text-right">Aksi</th>
              </tr>
            </thead>
            <tbody>
              {paginated.map((item) => {
                const overdue = isOverdue(item.tgl_kembali_rencana, item.status);
                return (
                  <tr key={item.id_peminjaman} className={overdue ? 'bg-rose-50/80 hover:bg-rose-50' : undefined}>
                    <td className="font-semibold text-slate-900">#{item.id_peminjaman}</td>
                    <td>
                      <p className="font-semibold text-slate-800">{item.peminjam}</p>
                      <p className="text-xs text-slate-500">@{item.username}</p>
                    </td>
                    <td>
                      <p className="font-semibold text-slate-800">{item.nama_alat}</p>
                      <p className="text-xs text-slate-500">
                        {item.kode_alat} · {item.nama_kategori}
                      </p>
                    </td>
                    <td>{item.jumlah} unit</td>
                    <td>{formatTanggal(item.tgl_pinjam)}</td>
                    <td className={overdue ? 'font-bold text-rose-600' : undefined}>
                      {formatTanggal(item.tgl_kembali_rencana)}
                    </td>
                    <td>
                      {overdue ? (
                        <OverdueBadge days={item.hari_terlambat_sekarang} />
                      ) : (
                        <span className="badge bg-emerald-50 text-emerald-700 ring-1 ring-inset ring-emerald-200">
                          Tepat waktu
                        </span>
                      )}
                    </td>
                    <td>
                      <div className="flex flex-wrap items-center justify-end gap-1.5">
                        <button
                          type="button"
                          className="btn btn-secondary btn-sm"
                          onClick={() => setStruk({ type: 'peminjaman', data: item })}
                        >
                          <Printer size={14} />
                          Cetak Struk
                        </button>
                        <button type="button" className="btn btn-primary btn-sm" onClick={() => openProcess(item)}>
                          <RotateCcw size={14} />
                          Proses Pengembalian
                        </button>
                      </div>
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
            itemLabel="peminjaman"
          />
        </div>
      ) : null}

      <Modal
        open={Boolean(target)}
        onClose={submitting ? () => {} : () => setTarget(null)}
        title="Proses Pengembalian"
        description={target ? `Peminjaman #${target.id_peminjaman} · ${target.peminjam}` : ''}
        footer={
          <div className="flex justify-end gap-2">
            <button type="button" className="btn btn-secondary" onClick={() => setTarget(null)} disabled={submitting}>
              Batal
            </button>
            <button type="submit" form="form-kembali" className="btn btn-primary" disabled={submitting}>
              {submitting ? <Spinner size={16} /> : null}
              {submitting ? 'Memproses...' : 'Proses Pengembalian'}
            </button>
          </div>
        }
      >
        {target ? (
          <form id="form-kembali" onSubmit={handleSubmit} className="space-y-4">
            {error ? (
              <div className="flex items-start gap-2.5 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-3 text-sm text-rose-700">
                <AlertCircle size={18} className="mt-0.5 shrink-0" />
                <p className="leading-relaxed">{error}</p>
              </div>
            ) : null}

            <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
              <p className="text-sm font-bold text-slate-900">{target.nama_alat}</p>
              <p className="mt-0.5 text-xs text-slate-500">
                {target.jumlah} unit · pinjam {formatTanggal(target.tgl_pinjam)} · rencana kembali{' '}
                {formatTanggal(target.tgl_kembali_rencana)}
              </p>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="tgl_kembali" className="label">
                  Tanggal kembali
                </label>
                <input
                  id="tgl_kembali"
                  type="date"
                  className="input"
                  min={target.tgl_pinjam}
                  value={form.tgl_kembali}
                  onChange={(event) => {
                    setForm((current) => ({ ...current, tgl_kembali: event.target.value }));
                    if (error) setError('');
                  }}
                  required
                />
              </div>
              <div>
                <label htmlFor="kondisi" className="label">
                  Kondisi saat kembali
                </label>
                <select
                  id="kondisi"
                  className="input"
                  value={form.kondisi}
                  onChange={(event) => setForm((current) => ({ ...current, kondisi: event.target.value }))}
                >
                  {KONDISI_OPTIONS.map((option) => (
                    <option key={option.value} value={option.value}>
                      {option.label}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div
              className={`rounded-xl border p-4 ${
                lateDays > 0 ? 'border-rose-200 bg-rose-50' : 'border-emerald-200 bg-emerald-50'
              }`}
            >
              <div className="flex items-center justify-between gap-3">
                <div>
                  <p className={`text-xs font-bold uppercase tracking-wide ${lateDays > 0 ? 'text-rose-700' : 'text-emerald-700'}`}>
                    Estimasi denda
                  </p>
                  <p className={`mt-1 text-2xl font-extrabold ${lateDays > 0 ? 'text-rose-700' : 'text-emerald-700'}`}>
                    {formatRupiah(estimatedDenda)}
                  </p>
                </div>
                <div className="text-right text-xs">
                  <p className={lateDays > 0 ? 'font-semibold text-rose-700' : 'font-semibold text-emerald-700'}>
                    {lateDays > 0 ? `Terlambat ${lateDays} hari` : 'Tidak terlambat'}
                  </p>
                  <p className="mt-0.5 text-slate-500">
                    {target.jumlah} unit × {formatRupiah(DENDA_PER_HARI_PER_UNIT)}/hari
                  </p>
                </div>
              </div>
              <p className="mt-2 text-[11px] leading-relaxed text-slate-500">
                Denda final dihitung oleh database menggunakan fungsi <span className="font-mono">fn_hitung_denda</span>{' '}
                saat pengembalian diproses.
              </p>
            </div>
          </form>
        ) : null}
      </Modal>

      <BarcodeScanner
        open={scanOpen}
        onClose={() => setScanOpen(false)}
        onScan={handleBarcodeScan}
        notice={scanNotice}
        title="Scan Barcode Pengembalian"
        description="Pindai barcode alat untuk menemukan peminjaman berstatus disetujui."
      />

      <Modal
        open={scanMatches.length > 0}
        onClose={() => setScanMatches([])}
        title="Pilih Peminjaman"
        description={
          scanMatches.length > 0
            ? `Ditemukan ${scanMatches.length} peminjaman aktif untuk barcode ${scanMatches[0].barcode}.`
            : ''
        }
        size="lg"
        footer={
          <div className="flex justify-end">
            <button type="button" className="btn btn-secondary" onClick={() => setScanMatches([])}>
              Tutup
            </button>
          </div>
        }
      >
        <div className="space-y-3">
          {scanMatches.map((item) => (
            <div key={item.id_peminjaman} className="rounded-xl border border-slate-200 p-4">
              <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
                <div>
                  <p className="text-sm font-bold text-slate-900">
                    #{item.id_peminjaman} · {item.nama_alat}
                  </p>
                  <p className="mt-0.5 text-xs text-slate-500">
                    {item.kode_alat} · {item.nama_kategori} · {item.jumlah} unit
                  </p>
                  <p className="mt-1 text-sm text-slate-600">
                    Peminjam: <span className="font-semibold text-slate-800">{item.peminjam}</span>{' '}
                    <span className="text-xs text-slate-400">@{item.username}</span>
                  </p>
                  <p className="mt-0.5 text-xs text-slate-500">
                    Pinjam {formatTanggal(item.tgl_pinjam)} · rencana kembali {formatTanggal(item.tgl_kembali_rencana)}
                  </p>
                </div>
                <div className="shrink-0">
                  {Number(item.terlambat) ? (
                    <OverdueBadge days={item.hari_terlambat_sekarang} />
                  ) : (
                    <span className="badge bg-emerald-50 text-emerald-700 ring-1 ring-inset ring-emerald-200">
                      Tepat waktu
                    </span>
                  )}
                </div>
              </div>
              <button
                type="button"
                className="btn btn-primary btn-sm mt-3"
                onClick={() => {
                  setScanMatches([]);
                  openProcess(item);
                }}
              >
                <RotateCcw size={14} />
                Proses Pengembalian
              </button>
            </div>
          ))}
        </div>
      </Modal>

      <Modal
        open={Boolean(result)}
        onClose={() => setResult(null)}
        title="Pengembalian Berhasil"
        size="sm"
        footer={
          <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
            <button type="button" className="btn btn-secondary" onClick={() => setResult(null)}>
              Selesai
            </button>
            <button
              type="button"
              className="btn btn-primary"
              onClick={() => setStruk({ type: 'pengembalian', data: result })}
            >
              <Printer size={16} />
              Cetak Struk
            </button>
          </div>
        }
      >
        {result ? (
          <div className="text-center">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-600">
              <CheckCircle2 size={30} />
            </div>
            <h3 className="mt-4 text-lg font-bold text-slate-900">Pengembalian berhasil diproses</h3>
            <p className="mt-1 text-sm text-slate-500">
              {result.nama_alat} · {result.jumlah} unit · {result.peminjam}
            </p>
            <p className="mt-0.5 text-xs text-slate-400">Tanggal kembali {formatTanggal(result.tgl_kembali)}</p>

            <div className="mt-5 grid grid-cols-2 gap-3 text-left">
              <div className="rounded-xl bg-slate-50 p-3.5">
                <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">Hari terlambat</p>
                <p className="mt-1 text-xl font-extrabold text-slate-900">{result.hari_terlambat} hari</p>
              </div>
              <div className={`rounded-xl p-3.5 ${Number(result.denda) > 0 ? 'bg-rose-50' : 'bg-emerald-50'}`}>
                <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">Total denda</p>
                <p className={`mt-1 text-xl font-extrabold ${Number(result.denda) > 0 ? 'text-rose-600' : 'text-emerald-600'}`}>
                  {formatRupiah(result.denda)}
                </p>
              </div>
            </div>
            <p className="mt-4 flex items-center justify-center gap-1.5 text-xs text-slate-500">
              <Wallet size={14} />
              Stok alat sudah dikembalikan secara otomatis.
            </p>
          </div>
        ) : null}
      </Modal>
    </div>
  );
}
