import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertCircle,
  Barcode,
  Package,
  Pencil,
  Plus,
  Search,
  Trash2,
} from 'lucide-react';
import PageHeader from '../components/PageHeader';
import EmptyState from '../components/EmptyState';
import Pagination from '../components/Pagination';
import Modal from '../components/Modal';
import ConfirmDialog from '../components/ConfirmDialog';
import BarcodeView from '../components/BarcodeView';
import { KondisiBadge } from '../components/Badges';
import { Spinner } from '../components/Loading';
import { useToast } from '../context/ToastContext';
import { useAuth } from '../context/AuthContext';
import api, { getErrorMessage } from '../api/client';
import { formatNumber } from '../utils/format';
import { KONDISI_OPTIONS } from '../utils/constants';

const LIMIT = 8;

const EMPTY_FORM = {
  kode_alat: '',
  barcode: '',
  id_kategori: '',
  nama_alat: '',
  stok: '0',
  kondisi: 'baik',
  keterangan: '',
};

export default function Alat() {
  const toast = useToast();
  const { user } = useAuth();
  const isAdmin = user?.role === 'admin';

  const [alat, setAlat] = useState([]);
  const [kategori, setKategori] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [kategoriFilter, setKategoriFilter] = useState('');
  const [page, setPage] = useState(1);

  const [barcodeTarget, setBarcodeTarget] = useState(null);

  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [formError, setFormError] = useState('');
  const [saving, setSaving] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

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

  const openBarcode = (item) => {
    setBarcodeTarget(item);
  };

  const openCreate = () => {
    setEditing(null);
    setForm({ ...EMPTY_FORM, id_kategori: kategori[0]?.id_kategori || '' });
    setFormError('');
    setFormOpen(true);
  };

  const openEdit = (item) => {
    setEditing(item);
    setForm({
      kode_alat: item.kode_alat,
      barcode: item.barcode || '',
      id_kategori: item.id_kategori,
      nama_alat: item.nama_alat,
      stok: String(item.stok_tersedia),
      kondisi: item.kondisi,
      keterangan: item.keterangan || '',
    });
    setFormError('');
    setFormOpen(true);
  };

  const handleFormChange = (event) => {
    const { name, value } = event.target;
    setForm((current) => ({
      ...current,
      [name]: name === 'kode_alat' ? value.toUpperCase() : value,
    }));
    if (formError) setFormError('');
  };

  const handleSave = async (event) => {
    event.preventDefault();
    setFormError('');

    if (!form.kode_alat.trim()) {
      setFormError('Kode alat wajib diisi');
      return;
    }
    if (!form.nama_alat.trim()) {
      setFormError('Nama alat wajib diisi');
      return;
    }
    if (!form.id_kategori) {
      setFormError('Kategori wajib dipilih');
      return;
    }
    if (!Number.isInteger(Number(form.stok)) || Number(form.stok) < 0) {
      setFormError('Stok harus berupa angka bulat 0 atau lebih');
      return;
    }

    setSaving(true);
    try {
      const payload = {
        kode_alat: form.kode_alat.trim(),
        barcode: form.barcode.trim(),
        id_kategori: Number(form.id_kategori),
        nama_alat: form.nama_alat.trim(),
        stok: Number(form.stok),
        kondisi: form.kondisi,
        keterangan: form.keterangan.trim(),
      };
      const { data } = editing
        ? await api.put(`/alat/${editing.id_alat}`, payload)
        : await api.post('/alat', payload);
      toast.success(data.message);
      setFormOpen(false);
      loadData();
    } catch (error) {
      setFormError(getErrorMessage(error));
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      const { data } = await api.delete(`/alat/${deleteTarget.id_alat}`);
      toast.success(data.message);
      setDeleteTarget(null);
      loadData();
    } catch (error) {
      toast.error(getErrorMessage(error));
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div>
      <PageHeader
        title={isAdmin ? 'Kelola Alat' : 'Daftar Alat'}
        description={
          isAdmin
            ? 'Tambah, ubah, dan hapus data alat laboratorium. Barcode akan otomatis mengikuti kode alat jika dikosongkan.'
            : 'Daftar alat laboratorium beserta stok dan kondisinya. Perubahan data alat hanya dapat dilakukan oleh admin.'
        }
        actions={
          isAdmin ? (
            <button type="button" className="btn btn-primary" onClick={openCreate}>
              <Plus size={17} />
              Tambah Alat
            </button>
          ) : null
        }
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

      {loading ? (
        <div className="card flex min-h-[260px] items-center justify-center gap-2 text-sm text-slate-500">
          <Spinner size={20} className="text-indigo-600" />
          Memuat daftar alat...
        </div>
      ) : (
        <>
          <div className="table-shell">
            {paginated.length === 0 ? (
              <EmptyState
                icon={Package}
                title="Alat tidak ditemukan"
                description={search || kategoriFilter ? 'Coba ubah kata kunci atau filter kategori.' : 'Belum ada alat yang terdaftar.'}
                action={
                  !search && !kategoriFilter && isAdmin ? (
                    <button type="button" className="btn btn-primary btn-sm" onClick={openCreate}>
                      <Plus size={15} /> Tambah Alat
                    </button>
                  ) : null
                }
              />
            ) : (
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Alat</th>
                    <th>Kategori</th>
                    <th>Stok Tersedia</th>
                    <th>Dipinjam</th>
                    <th>Kondisi</th>
                    <th>Keterangan</th>
                    <th className="text-right">Aksi</th>
                  </tr>
                </thead>
                <tbody>
                  {paginated.map((item) => (
                    <tr key={item.id_alat}>
                      <td>
                        <Link
                          to={`/alat/${item.id_alat}`}
                          className="font-semibold text-slate-800 transition hover:text-indigo-600"
                        >
                          {item.nama_alat}
                        </Link>
                        <p className="mt-0.5 flex items-center gap-2 text-xs text-slate-500">
                          <span className="font-mono">{item.kode_alat}</span>
                          <span className="text-slate-300">•</span>
                          <span className="inline-flex items-center gap-1">
                            <Barcode size={12} />
                            {item.barcode || '-'}
                          </span>
                        </p>
                      </td>
                      <td>{item.nama_kategori}</td>
                      <td>
                        <span className="font-semibold text-slate-800">{formatNumber(item.stok_tersedia)}</span>
                        <span className="ml-1 text-xs text-slate-400">/ {formatNumber(item.total_aset)}</span>
                      </td>
                      <td>{formatNumber(item.sedang_dipinjam)} unit</td>
                      <td>
                        <KondisiBadge kondisi={item.kondisi} />
                      </td>
                      <td className="max-w-[220px] whitespace-normal text-xs text-slate-500">
                        {item.keterangan || '-'}
                      </td>
                      <td>
                        <div className="flex items-center justify-end gap-1.5">
                          <button
                            type="button"
                            className="btn btn-secondary btn-sm"
                            onClick={() => openBarcode(item)}
                            aria-label={`Lihat barcode ${item.nama_alat}`}
                          >
                            <Barcode size={14} />
                            Barcode
                          </button>
                          {isAdmin ? (
                            <>
                              <button
                                type="button"
                                className="btn btn-secondary btn-sm"
                                onClick={() => openEdit(item)}
                                aria-label={`Ubah ${item.nama_alat}`}
                              >
                                <Pencil size={14} />
                                Ubah
                              </button>
                              <button
                                type="button"
                                className="btn btn-sm border border-rose-200 bg-white text-rose-600 hover:bg-rose-50 focus:ring-rose-300"
                                onClick={() => setDeleteTarget(item)}
                                aria-label={`Hapus ${item.nama_alat}`}
                              >
                                <Trash2 size={14} />
                              </button>
                            </>
                          ) : null}
                        </div>
                      </td>
                    </tr>
                  ))}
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
                itemLabel="alat"
              />
            </div>
          ) : null}
        </>
      )}

      <Modal
        open={formOpen}
        onClose={saving ? () => {} : () => setFormOpen(false)}
        title={editing ? 'Ubah Data Alat' : 'Tambah Alat Baru'}
        description={editing ? `Perbarui informasi untuk ${editing.nama_alat}.` : 'Masukkan data alat laboratorium baru.'}
        size="lg"
        footer={
          <div className="flex justify-end gap-2">
            <button type="button" className="btn btn-secondary" onClick={() => setFormOpen(false)} disabled={saving}>
              Batal
            </button>
            <button type="submit" form="form-alat" className="btn btn-primary" disabled={saving}>
              {saving ? <Spinner size={16} /> : null}
              {saving ? 'Menyimpan...' : editing ? 'Simpan Perubahan' : 'Tambah Alat'}
            </button>
          </div>
        }
      >
        <form id="form-alat" onSubmit={handleSave} className="space-y-4">
          {formError ? (
            <div className="flex items-start gap-2.5 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-3 text-sm text-rose-700">
              <AlertCircle size={18} className="mt-0.5 shrink-0" />
              <p className="leading-relaxed">{formError}</p>
            </div>
          ) : null}

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="kode_alat" className="label">
                Kode alat
              </label>
              <input
                id="kode_alat"
                name="kode_alat"
                type="text"
                className="input font-mono uppercase"
                placeholder="Contoh: ALT-010"
                maxLength={20}
                value={form.kode_alat}
                onChange={handleFormChange}
                required
              />
            </div>
            <div>
              <label htmlFor="barcode" className="label">
                Barcode <span className="font-normal text-slate-400">(opsional)</span>
              </label>
              <input
                id="barcode"
                name="barcode"
                type="text"
                className="input font-mono"
                placeholder="Kosongkan untuk otomatis"
                maxLength={30}
                value={form.barcode}
                onChange={handleFormChange}
              />
              <p className="help-text">Jika kosong, barcode otomatis mengikuti kode alat.</p>
            </div>
          </div>

          <div>
            <label htmlFor="nama_alat" className="label">
              Nama alat
            </label>
            <input
              id="nama_alat"
              name="nama_alat"
              type="text"
              className="input"
              placeholder="Contoh: Laptop Praktik"
              maxLength={100}
              value={form.nama_alat}
              onChange={handleFormChange}
              required
            />
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="id_kategori" className="label">
                Kategori
              </label>
              <select
                id="id_kategori"
                name="id_kategori"
                className="input"
                value={form.id_kategori}
                onChange={handleFormChange}
                required
              >
                <option value="">Pilih kategori</option>
                {kategori.map((item) => (
                  <option key={item.id_kategori} value={item.id_kategori}>
                    {item.nama_kategori}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="stok" className="label">
                Stok tersedia
              </label>
              <input
                id="stok"
                name="stok"
                type="number"
                min="0"
                className="input"
                value={form.stok}
                onChange={handleFormChange}
                required
              />
            </div>
          </div>

          <div>
            <label htmlFor="kondisi" className="label">
              Kondisi
            </label>
            <select id="kondisi" name="kondisi" className="input" value={form.kondisi} onChange={handleFormChange}>
              {KONDISI_OPTIONS.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="keterangan" className="label">
              Keterangan <span className="font-normal text-slate-400">(opsional)</span>
            </label>
            <textarea
              id="keterangan"
              name="keterangan"
              rows={3}
              className="input resize-none"
              maxLength={255}
              placeholder="Catatan tambahan mengenai alat..."
              value={form.keterangan}
              onChange={handleFormChange}
            />
          </div>
        </form>
      </Modal>

      <Modal
        open={Boolean(barcodeTarget)}
        onClose={() => setBarcodeTarget(null)}
        title="Barcode Alat"
        description={barcodeTarget ? `${barcodeTarget.kode_alat} · ${barcodeTarget.nama_kategori}` : ''}
        size="md"
        footer={
          <div className="flex justify-end">
            <button type="button" className="btn btn-secondary" onClick={() => setBarcodeTarget(null)}>
              Tutup
            </button>
          </div>
        }
      >
        {barcodeTarget ? (
          <div className="text-center">
            <p className="text-lg font-extrabold text-slate-900">{barcodeTarget.nama_alat}</p>
            <p className="mt-0.5 text-sm text-slate-500">{barcodeTarget.kode_alat}</p>

            <div className="mt-5 rounded-2xl border border-dashed border-slate-300 bg-white p-5">
              <BarcodeView
                value={barcodeTarget.barcode}
                height={90}
                width={2.3}
                displayValue
                fontSize={15}
                className="mx-auto"
              />
            </div>

            <p className="mt-4 font-mono text-xl font-extrabold tracking-wide text-slate-900">
              {barcodeTarget.barcode || '-'}
            </p>
            <p className="mt-1 text-xs text-slate-500">
              Stok tersedia: {formatNumber(barcodeTarget.stok_tersedia)} unit
            </p>

            <div className="mt-5 flex flex-col gap-2 sm:flex-row">
              <Link to={`/alat/${barcodeTarget.id_alat}`} className="btn btn-secondary flex-1">
                <Package size={15} />
                Detail Alat
              </Link>
            </div>
          </div>
        ) : null}
      </Modal>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Hapus Alat"
        message={`Apakah Anda yakin ingin menghapus "${deleteTarget?.nama_alat}"? Tindakan ini tidak dapat dibatalkan.`}
        confirmLabel="Ya, Hapus"
        loading={deleting}
        onConfirm={handleDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
