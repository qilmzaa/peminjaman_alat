import { useCallback, useEffect, useMemo, useState } from 'react';
import { AlertCircle, Pencil, Plus, Search, Tags, Trash2 } from 'lucide-react';
import PageHeader from '../components/PageHeader';
import EmptyState from '../components/EmptyState';
import Pagination from '../components/Pagination';
import Modal from '../components/Modal';
import ConfirmDialog from '../components/ConfirmDialog';
import { PageLoader, Spinner } from '../components/Loading';
import { useToast } from '../context/ToastContext';
import api, { getErrorMessage } from '../api/client';

const LIMIT = 10;

export default function Kategori() {
  const toast = useToast();
  const [data, setData] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState({ nama_kategori: '', deskripsi: '' });
  const [formError, setFormError] = useState('');
  const [saving, setSaving] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const response = await api.get('/kategori');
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
    const term = search.trim().toLowerCase();
    if (!term) return data;
    return data.filter((item) =>
      `${item.nama_kategori} ${item.deskripsi || ''}`.toLowerCase().includes(term)
    );
  }, [data, search]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / LIMIT));
  const paginated = filtered.slice((page - 1) * LIMIT, page * LIMIT);

  useEffect(() => {
    setPage(1);
  }, [search]);

  useEffect(() => {
    if (page > totalPages) setPage(totalPages);
  }, [page, totalPages]);

  const openCreate = () => {
    setEditing(null);
    setForm({ nama_kategori: '', deskripsi: '' });
    setFormError('');
    setFormOpen(true);
  };

  const openEdit = (item) => {
    setEditing(item);
    setForm({ nama_kategori: item.nama_kategori, deskripsi: item.deskripsi || '' });
    setFormError('');
    setFormOpen(true);
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setFormError('');
    if (!form.nama_kategori.trim()) {
      setFormError('Nama kategori wajib diisi');
      return;
    }

    setSaving(true);
    try {
      const payload = { nama_kategori: form.nama_kategori.trim(), deskripsi: form.deskripsi.trim() };
      const { data: response } = editing
        ? await api.put(`/kategori/${editing.id_kategori}`, payload)
        : await api.post('/kategori', payload);
      toast.success(response.message);
      setFormOpen(false);
      load();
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
      const { data: response } = await api.delete(`/kategori/${deleteTarget.id_kategori}`);
      toast.success(response.message);
      load();
    } catch (error) {
      toast.error(getErrorMessage(error));
    } finally {
      setDeleting(false);
      setDeleteTarget(null);
    }
  };

  if (loading) return <PageLoader label="Memuat kategori..." />;

  return (
    <div>
      <PageHeader
        title="Kategori Alat"
        description="Kelola kategori untuk mengelompokkan alat laboratorium."
        actions={
          <button type="button" className="btn btn-primary" onClick={openCreate}>
            <Plus size={17} />
            Tambah Kategori
          </button>
        }
      />

      <div className="card mb-5 p-4">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
          <div className="relative flex-1">
            <Search size={17} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              type="search"
              className="input pl-10"
              placeholder="Cari kategori..."
              value={search}
              onChange={(event) => setSearch(event.target.value)}
            />
          </div>
          <div className="rounded-xl bg-slate-50 px-3.5 py-2.5 text-center text-xs font-semibold text-slate-500">
            {filtered.length} kategori
          </div>
        </div>
      </div>

      <div className="table-shell">
        {paginated.length === 0 ? (
          <EmptyState
            icon={Tags}
            title="Kategori tidak ditemukan"
            description={search ? 'Coba gunakan kata kunci lain.' : 'Belum ada kategori yang terdaftar.'}
            action={
              !search ? (
                <button type="button" className="btn btn-primary btn-sm" onClick={openCreate}>
                  <Plus size={15} /> Tambah Kategori
                </button>
              ) : null
            }
          />
        ) : (
          <table className="data-table">
            <thead>
              <tr>
                <th>Nama Kategori</th>
                <th>Deskripsi</th>
                <th>Jumlah Alat</th>
                <th className="text-right">Aksi</th>
              </tr>
            </thead>
            <tbody>
              {paginated.map((item) => (
                <tr key={item.id_kategori}>
                  <td>
                    <p className="font-semibold text-slate-800">{item.nama_kategori}</p>
                    <p className="text-xs text-slate-400">ID #{item.id_kategori}</p>
                  </td>
                  <td className="max-w-[360px] whitespace-normal text-slate-600">{item.deskripsi || '-'}</td>
                  <td>
                    <span className={`badge ${Number(item.jumlah_alat) > 0 ? 'bg-indigo-50 text-indigo-700' : 'bg-slate-100 text-slate-500'}`}>
                      {item.jumlah_alat} alat
                    </span>
                  </td>
                  <td>
                    <div className="flex items-center justify-end gap-1.5">
                      <button type="button" className="btn btn-secondary btn-sm" onClick={() => openEdit(item)}>
                        <Pencil size={14} />
                        Ubah
                      </button>
                      <button
                        type="button"
                        className="btn btn-sm border border-rose-200 bg-white text-rose-600 hover:bg-rose-50 focus:ring-rose-300"
                        onClick={() => setDeleteTarget(item)}
                        aria-label={`Hapus kategori ${item.nama_kategori}`}
                      >
                        <Trash2 size={14} />
                      </button>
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
            itemLabel="kategori"
          />
        </div>
      ) : null}

      <Modal
        open={formOpen}
        onClose={saving ? () => {} : () => setFormOpen(false)}
        title={editing ? 'Ubah Kategori' : 'Tambah Kategori'}
        description={editing ? `Perbarui kategori ${editing.nama_kategori}.` : 'Buat kategori baru untuk mengelompokkan alat.'}
        footer={
          <div className="flex justify-end gap-2">
            <button type="button" className="btn btn-secondary" onClick={() => setFormOpen(false)} disabled={saving}>
              Batal
            </button>
            <button type="submit" form="form-kategori" className="btn btn-primary" disabled={saving}>
              {saving ? <Spinner size={16} /> : null}
              {saving ? 'Menyimpan...' : editing ? 'Simpan Perubahan' : 'Tambah Kategori'}
            </button>
          </div>
        }
      >
        <form id="form-kategori" onSubmit={handleSubmit} className="space-y-4">
          {formError ? (
            <div className="flex items-start gap-2.5 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-3 text-sm text-rose-700">
              <AlertCircle size={18} className="mt-0.5 shrink-0" />
              <p className="leading-relaxed">{formError}</p>
            </div>
          ) : null}
          <div>
            <label htmlFor="nama_kategori" className="label">
              Nama kategori
            </label>
            <input
              id="nama_kategori"
              type="text"
              className="input"
              maxLength={50}
              placeholder="Contoh: Jaringan"
              value={form.nama_kategori}
              onChange={(event) => {
                setForm((current) => ({ ...current, nama_kategori: event.target.value }));
                if (formError) setFormError('');
              }}
              required
            />
          </div>
          <div>
            <label htmlFor="deskripsi" className="label">
              Deskripsi <span className="font-normal text-slate-400">(opsional)</span>
            </label>
            <textarea
              id="deskripsi"
              rows={3}
              className="input resize-none"
              maxLength={255}
              placeholder="Deskripsi singkat kategori..."
              value={form.deskripsi}
              onChange={(event) => setForm((current) => ({ ...current, deskripsi: event.target.value }))}
            />
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Hapus Kategori"
        message={
          deleteTarget
            ? Number(deleteTarget.jumlah_alat) > 0
              ? `Kategori "${deleteTarget.nama_kategori}" masih digunakan oleh ${deleteTarget.jumlah_alat} alat dan tidak dapat dihapus. Pindahkan alat ke kategori lain terlebih dahulu.`
              : `Apakah Anda yakin ingin menghapus kategori "${deleteTarget.nama_kategori}"? Tindakan ini tidak dapat dibatalkan.`
            : ''
        }
        confirmLabel="Ya, Hapus"
        loading={deleting}
        onConfirm={handleDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
