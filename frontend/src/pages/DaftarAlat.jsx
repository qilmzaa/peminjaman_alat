import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  Barcode,
  Calendar,
  Package,
  PackagePlus,
  Search,
} from 'lucide-react';
import PageHeader from '../components/PageHeader';
import EmptyState from '../components/EmptyState';
import Pagination from '../components/Pagination';
import Modal from '../components/Modal';
import { KondisiBadge } from '../components/Badges';
import { PageLoader, Spinner } from '../components/Loading';
import { useToast } from '../context/ToastContext';
import api, { getErrorMessage } from '../api/client';
import { formatNumber } from '../utils/format';

const LIMIT = 8;

function dateInputValue(date) {
  const localDate = new Date(date.getTime() - date.getTimezoneOffset() * 60000);
  return localDate.toISOString().slice(0, 10);
}

function emptyForm() {
  const start = new Date();
  const end = new Date(start);
  end.setDate(end.getDate() + 7);
  return {
    jumlah: '1',
    tgl_pinjam: dateInputValue(start),
    tgl_kembali_rencana: dateInputValue(end),
  };
}

export default function DaftarAlat() {
  const toast = useToast();
  const [alat, setAlat] = useState([]);
  const [kategori, setKategori] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [kategoriFilter, setKategoriFilter] = useState('');
  const [page, setPage] = useState(1);

  const [target, setTarget] = useState(null);
  const [form, setForm] = useState(emptyForm);
  const [formError, setFormError] = useState('');
  const [saving, setSaving] = useState(false);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const [alatResponse, kategoriResponse] = await Promise.all([api.get('/alat'), api.get('/kategori')]);
      setAlat(alatResponse.data.data);
      setKategori(kategoriResponse.data.data);
    } catch (error) {
      toast.error(getErrorMessage(error));
    } finally {
      setLoading(false);
    }
  }, [toast]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const filtered = useMemo(() => {
    const term = search.trim().toLowerCase();
    return alat.filter((item) => {
      const matchSearch =
        !term ||
        `${item.nama_alat} ${item.kode_alat} ${item.barcode || ''}`.toLowerCase().includes(term);
      const matchKategori = !kategoriFilter || Number(item.id_kategori) === Number(kategoriFilter);
      return matchSearch && matchKategori;
    });
  }, [alat, search, kategoriFilter]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / LIMIT));
  const paginated = filtered.slice((page - 1) * LIMIT, page * LIMIT);

  useEffect(() => {
    setPage(1);
  }, [search, kategoriFilter]);

  useEffect(() => {
    if (page > totalPages) setPage(totalPages);
  }, [page, totalPages]);

  const openPinjam = (item) => {
    setTarget(item);
    setForm(emptyForm());
    setFormError('');
  };

  const handleChange = (event) => {
    const { name, value } = event.target;
    setForm((current) => ({
      ...current,
      [name]: value,
      ...(name === 'tgl_pinjam' && current.tgl_kembali_rencana < value
        ? { tgl_kembali_rencana: value }
        : {}),
    }));
    if (formError) setFormError('');
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setFormError('');

    const jumlah = Number(form.jumlah);
    if (!Number.isInteger(jumlah) || jumlah < 1) {
      setFormError('Jumlah peminjaman minimal 1 unit');
      return;
    }
    if (jumlah > Number(target.stok_tersedia)) {
      setFormError(`Stok ${target.nama_alat} tidak mencukupi. Tersedia ${target.stok_tersedia} unit.`);
      return;
    }
    if (form.tgl_kembali_rencana < form.tgl_pinjam) {
      setFormError('Tanggal kembali rencana tidak boleh lebih awal dari tanggal pinjam');
      return;
    }

    setSaving(true);
    try {
      const { data } = await api.post('/peminjaman', {
        id_alat: Number(target.id_alat),
        jumlah,
        tgl_pinjam: form.tgl_pinjam,
        tgl_kembali_rencana: form.tgl_kembali_rencana,
      });
      toast.success(data.message);
      setTarget(null);
      loadData();
    } catch (error) {
      setFormError(getErrorMessage(error));
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <PageLoader label="Memuat daftar alat..." />;

  return (
    <div>
      <PageHeader
        title="Daftar Alat"
        description="Jelajahi alat laboratorium yang tersedia, lalu ajukan pinjam langsung dari kartu alat."
      />

      <div className="card mb-5 p-4">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
          <div className="relative flex-1">
            <Search size={17} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              type="search"
              className="input pl-10"
              placeholder="Cari nama, kode, atau barcode alat..."
              value={search}
              onChange={(event) => setSearch(event.target.value)}
            />
          </div>
          <div className="sm:w-56">
            <select className="input" value={kategoriFilter} onChange={(event) => setKategoriFilter(event.target.value)}>
              <option value="">Semua kategori</option>
              {kategori.map((item) => (
                <option key={item.id_kategori} value={item.id_kategori}>
                  {item.nama_kategori}
                </option>
              ))}
            </select>
          </div>
          <div className="flex items-center justify-center rounded-xl bg-slate-50 px-3.5 py-2.5 text-xs font-semibold text-slate-500 sm:justify-start">
            {formatNumber(filtered.length)} alat
          </div>
        </div>
      </div>

      {paginated.length === 0 ? (
        <div className="table-shell">
          <EmptyState
            icon={Package}
            title="Alat tidak ditemukan"
            description={
              search || kategoriFilter
                ? 'Coba ubah kata kunci atau filter kategori.'
                : 'Belum ada alat yang terdaftar.'
            }
          />
        </div>
      ) : (
        <>
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {paginated.map((item) => {
              const stok = Number(item.stok_tersedia);
              const disabled = stok < 1 || item.kondisi === 'rusak berat';
              return (
                <div key={item.id_alat} className="card flex flex-col p-5">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <p className="text-base font-bold text-slate-900">{item.nama_alat}</p>
                      <p className="mt-0.5 text-xs text-slate-500">{item.nama_kategori}</p>
                    </div>
                    <KondisiBadge kondisi={item.kondisi} />
                  </div>

                  <div className="mt-4 space-y-2 rounded-xl bg-slate-50 p-3.5 text-sm">
                    <div className="flex items-center justify-between gap-2">
                      <span className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-slate-500">
                        <Barcode size={13} /> Barcode
                      </span>
                      <span className="font-mono text-xs font-bold text-slate-700">{item.barcode || '-'}</span>
                    </div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-slate-500">
                        <Package size={13} /> Stok tersedia
                      </span>
                      <span className="text-xs font-bold text-slate-700">{formatNumber(stok)} unit</span>
                    </div>
                  </div>

                  <div className="mt-4">
                    <button
                      type="button"
                      className="btn btn-primary w-full"
                      onClick={() => openPinjam(item)}
                      disabled={disabled}
                      title={
                        stok < 1
                          ? 'Stok tidak tersedia'
                          : item.kondisi === 'rusak berat'
                            ? 'Kondisi alat rusak berat'
                            : 'Ajukan pinjam alat ini'
                      }
                    >
                      <PackagePlus size={16} />
                      Ajukan Pinjam
                    </button>
                    {disabled ? (
                      <p className="mt-2 text-center text-[11px] text-slate-400">
                        {stok < 1 ? 'Stok habis, tidak dapat dipinjam.' : 'Alat rusak berat, tidak dapat dipinjam.'}
                      </p>
                    ) : null}
                  </div>
                </div>
              );
            })}
          </div>

          {filtered.length > 0 ? (
            <div className="mt-3 rounded-2xl border border-slate-200 bg-white">
              <Pagination
                page={page}
                totalPages={totalPages}
                total={filtered.length}
                limit={LIMIT}
                onPageChange={setPage}
                itemLabel="alat"
              />
            </div>
          ) : null}
        </>
      )}

      <Modal
        open={Boolean(target)}
        onClose={saving ? () => {} : () => setTarget(null)}
        title="Ajukan Pinjam"
        description={target ? `${target.nama_alat} · ${target.nama_kategori}` : ''}
        footer={
          <div className="flex justify-end gap-2">
            <button type="button" className="btn btn-secondary" onClick={() => setTarget(null)} disabled={saving}>
              Batal
            </button>
            <button type="submit" form="form-pinjam" className="btn btn-primary" disabled={saving}>
              {saving ? <Spinner size={16} /> : null}
              {saving ? 'Mengirim...' : 'Kirim Pengajuan'}
            </button>
          </div>
        }
      >
        <form id="form-pinjam" onSubmit={handleSubmit} className="space-y-4">
          {formError ? (
            <div className="flex items-start gap-2.5 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-3 text-sm text-rose-700">
              <AlertCircle size={18} className="mt-0.5 shrink-0" />
              <p className="leading-relaxed">{formError}</p>
            </div>
          ) : null}

          {target ? (
            <div className="rounded-xl bg-slate-50 p-4 text-sm">
              <p className="font-semibold text-slate-800">{target.nama_alat}</p>
              <p className="mt-0.5 text-xs text-slate-500">
                {target.kode_alat} · tersedia {formatNumber(target.stok_tersedia)} unit · kondisi{' '}
                {target.kondisi}
              </p>
            </div>
          ) : null}

          <div>
            <label htmlFor="jumlah" className="label">
              Jumlah
            </label>
            <input
              id="jumlah"
              name="jumlah"
              type="number"
              min="1"
              max={target?.stok_tersedia}
              className="input"
              value={form.jumlah}
              onChange={handleChange}
              required
            />
            <p className="help-text">Maksimal {formatNumber(target?.stok_tersedia || 0)} unit tersedia.</p>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="tgl_pinjam" className="label">
                Tanggal pinjam
              </label>
              <input
                id="tgl_pinjam"
                name="tgl_pinjam"
                type="date"
                className="input"
                value={form.tgl_pinjam}
                onChange={handleChange}
                required
              />
            </div>
            <div>
              <label htmlFor="tgl_kembali_rencana" className="label">
                Tanggal kembali rencana
              </label>
              <input
                id="tgl_kembali_rencana"
                name="tgl_kembali_rencana"
                type="date"
                min={form.tgl_pinjam}
                className="input"
                value={form.tgl_kembali_rencana}
                onChange={handleChange}
                required
              />
            </div>
          </div>

          <p className="flex items-start gap-2 rounded-xl border border-indigo-100 bg-indigo-50 px-3.5 py-3 text-xs leading-relaxed text-indigo-700">
            <Calendar size={15} className="mt-0.5 shrink-0" />
            Pengajuan akan diproses oleh admin atau petugas. Batas 3 peminjaman aktif berlaku untuk setiap peminjam.
          </p>
        </form>
      </Modal>
    </div>
  );
}
