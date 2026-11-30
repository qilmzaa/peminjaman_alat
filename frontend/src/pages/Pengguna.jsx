import { useCallback, useEffect, useState } from 'react';
import { AlertCircle, Pencil, Search, UserPlus, Users } from 'lucide-react';
import PageHeader from '../components/PageHeader';
import EmptyState from '../components/EmptyState';
import Pagination from '../components/Pagination';
import Modal from '../components/Modal';
import { RoleBadge } from '../components/Badges';
import { PageLoader, Spinner } from '../components/Loading';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import api, { getErrorMessage } from '../api/client';
import { formatTanggal } from '../utils/format';
import { ROLE_OPTIONS } from '../utils/constants';

const LIMIT = 10;
const EMPTY_FORM = {
  nama_lengkap: '',
  username: '',
  password: '',
  role: 'peminjam',
  no_telp: '',
  status: 'aktif',
};

function StatusAkunBadge({ status }) {
  return (
    <span
      className={`badge ${
        status === 'aktif'
          ? 'bg-emerald-50 text-emerald-700 ring-1 ring-inset ring-emerald-200'
          : 'bg-slate-100 text-slate-500 ring-1 ring-inset ring-slate-200'
      }`}
    >
      <span className={`h-1.5 w-1.5 rounded-full ${status === 'aktif' ? 'bg-emerald-500' : 'bg-slate-400'}`} />
      {status === 'aktif' ? 'Aktif' : 'Nonaktif'}
    </span>
  );
}

export default function Pengguna() {
  const { user, refreshUser } = useAuth();
  const toast = useToast();
  const [data, setData] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, limit: LIMIT, total: 0, totalPages: 1 });
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('');

  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [formError, setFormError] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    const timer = window.setTimeout(() => setDebouncedSearch(search.trim()), 350);
    return () => window.clearTimeout(timer);
  }, [search]);

  useEffect(() => {
    setPage(1);
  }, [debouncedSearch, roleFilter, statusFilter]);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const params = { page, limit: LIMIT };
      if (debouncedSearch) params.q = debouncedSearch;
      if (roleFilter) params.role = roleFilter;
      if (statusFilter) params.status = statusFilter;
      const response = await api.get('/users', { params });
      setData(response.data.data);
      setPagination(response.data.pagination);
    } catch (error) {
      toast.error(getErrorMessage(error));
    } finally {
      setLoading(false);
    }
  }, [page, debouncedSearch, roleFilter, statusFilter, toast]);

  useEffect(() => {
    load();
  }, [load]);

  const openCreate = () => {
    setEditing(null);
    setForm(EMPTY_FORM);
    setFormError('');
    setFormOpen(true);
  };

  const openEdit = (item) => {
    setEditing(item);
    setForm({
      nama_lengkap: item.nama_lengkap,
      username: item.username,
      password: '',
      role: item.role,
      no_telp: item.no_telp || '',
      status: item.status,
    });
    setFormError('');
    setFormOpen(true);
  };

  const handleChange = (event) => {
    setForm((current) => ({ ...current, [event.target.name]: event.target.value }));
    if (formError) setFormError('');
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setFormError('');

    if (form.nama_lengkap.trim().length < 3) {
      setFormError('Nama lengkap minimal 3 karakter');
      return;
    }
    if (!/^[A-Za-z0-9._-]{3,50}$/.test(form.username.trim())) {
      setFormError('Username harus 3-50 karakter: huruf, angka, titik, garis bawah, atau tanda hubung');
      return;
    }
    if (!editing && form.password.length < 6) {
      setFormError('Password minimal 6 karakter');
      return;
    }
    if (editing && form.password && form.password.length < 6) {
      setFormError('Password baru minimal 6 karakter');
      return;
    }

    setSaving(true);
    try {
      const payload = {
        nama_lengkap: form.nama_lengkap.trim(),
        username: form.username.trim(),
        role: form.role,
        no_telp: form.no_telp.trim(),
        status: form.status,
      };
      if (form.password) payload.password = form.password;

      const { data: response } = editing
        ? await api.put(`/users/${editing.id_user}`, payload)
        : await api.post('/users', payload);

      toast.success(response.message);
      setFormOpen(false);
      load();
      if (editing && editing.id_user === user.id_user) {
        await refreshUser();
      }
    } catch (error) {
      setFormError(getErrorMessage(error));
    } finally {
      setSaving(false);
    }
  };

  const isEditingSelf = editing?.id_user === user.id_user;

  return (
    <div>
      <PageHeader
        title="Kelola Pengguna"
        description="Tambah pengguna, atur role, status akun, dan reset password."
        actions={
          <button type="button" className="btn btn-primary" onClick={openCreate}>
            <UserPlus size={17} />
            Tambah Pengguna
          </button>
        }
      />

      <div className="card mb-5 p-4">
        <div className="grid gap-3 md:grid-cols-[1fr_180px_180px]">
          <div className="relative">
            <Search size={17} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              type="search"
              className="input pl-10"
              placeholder="Cari nama atau username..."
              value={search}
              onChange={(event) => setSearch(event.target.value)}
            />
          </div>
          <select className="input" value={roleFilter} onChange={(event) => setRoleFilter(event.target.value)}>
            <option value="">Semua role</option>
            {ROLE_OPTIONS.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
          <select className="input" value={statusFilter} onChange={(event) => setStatusFilter(event.target.value)}>
            <option value="">Semua status</option>
            <option value="aktif">Aktif</option>
            <option value="nonaktif">Nonaktif</option>
          </select>
        </div>
      </div>

      {loading && data.length === 0 ? (
        <PageLoader label="Memuat pengguna..." />
      ) : (
        <>
          <div className={`table-shell transition-opacity ${loading ? 'opacity-60' : ''}`}>
            {data.length === 0 ? (
              <EmptyState
                icon={Users}
                title="Pengguna tidak ditemukan"
                description="Coba ubah kata kunci atau filter yang digunakan."
                action={
                  <button type="button" className="btn btn-primary btn-sm" onClick={openCreate}>
                    <UserPlus size={15} /> Tambah Pengguna
                  </button>
                }
              />
            ) : (
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Pengguna</th>
                    <th>Role</th>
                    <th>No. Telepon</th>
                    <th>Status</th>
                    <th>Terdaftar</th>
                    <th className="text-right">Aksi</th>
                  </tr>
                </thead>
                <tbody>
                  {data.map((item) => (
                    <tr key={item.id_user}>
                      <td>
                        <p className="font-semibold text-slate-800">
                          {item.nama_lengkap}
                          {item.id_user === user.id_user ? (
                            <span className="ml-2 rounded-full bg-indigo-50 px-2 py-0.5 text-[10px] font-bold text-indigo-600">
                              Anda
                            </span>
                          ) : null}
                        </p>
                        <p className="text-xs text-slate-500">@{item.username}</p>
                      </td>
                      <td>
                        <RoleBadge role={item.role} />
                      </td>
                      <td>{item.no_telp || '-'}</td>
                      <td>
                        <StatusAkunBadge status={item.status} />
                      </td>
                      <td>{formatTanggal(item.created_at)}</td>
                      <td>
                        <div className="flex justify-end">
                          <button type="button" className="btn btn-secondary btn-sm" onClick={() => openEdit(item)}>
                            <Pencil size={14} />
                            Ubah
                          </button>
                        </div>
                      </td>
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
                itemLabel="pengguna"
              />
            </div>
          ) : null}
        </>
      )}

      <Modal
        open={formOpen}
        onClose={saving ? () => {} : () => setFormOpen(false)}
        title={editing ? 'Ubah Pengguna' : 'Tambah Pengguna'}
        description={editing ? `Perbarui data akun @${editing.username}.` : 'Buat akun baru dengan role tertentu.'}
        size="lg"
        footer={
          <div className="flex justify-end gap-2">
            <button type="button" className="btn btn-secondary" onClick={() => setFormOpen(false)} disabled={saving}>
              Batal
            </button>
            <button type="submit" form="form-pengguna" className="btn btn-primary" disabled={saving}>
              {saving ? <Spinner size={16} /> : null}
              {saving ? 'Menyimpan...' : editing ? 'Simpan Perubahan' : 'Tambah Pengguna'}
            </button>
          </div>
        }
      >
        <form id="form-pengguna" onSubmit={handleSubmit} className="space-y-4">
          {formError ? (
            <div className="flex items-start gap-2.5 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-3 text-sm text-rose-700">
              <AlertCircle size={18} className="mt-0.5 shrink-0" />
              <p className="leading-relaxed">{formError}</p>
            </div>
          ) : null}

          <div>
            <label htmlFor="nama_lengkap" className="label">
              Nama lengkap
            </label>
            <input
              id="nama_lengkap"
              name="nama_lengkap"
              type="text"
              className="input"
              maxLength={100}
              value={form.nama_lengkap}
              onChange={handleChange}
              required
            />
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="username" className="label">
                Username
              </label>
              <input
                id="username"
                name="username"
                type="text"
                className="input"
                maxLength={50}
                value={form.username}
                onChange={handleChange}
                required
              />
            </div>
            <div>
              <label htmlFor="no_telp" className="label">
                No. telepon <span className="font-normal text-slate-400">(opsional)</span>
              </label>
              <input
                id="no_telp"
                name="no_telp"
                type="tel"
                className="input"
                maxLength={15}
                value={form.no_telp}
                onChange={handleChange}
              />
            </div>
          </div>

          <div>
            <label htmlFor="password" className="label">
              {editing ? 'Reset password' : 'Password'}
              {editing ? <span className="font-normal text-slate-400"> (opsional)</span> : null}
            </label>
            <input
              id="password"
              name="password"
              type="password"
              className="input"
              autoComplete="new-password"
              placeholder={editing ? 'Kosongkan jika tidak diubah' : 'Minimal 6 karakter'}
              value={form.password}
              onChange={handleChange}
              minLength={form.password ? 6 : undefined}
            />
            <p className="help-text">
              {editing ? 'Isi kolom ini hanya jika ingin mereset password pengguna.' : 'Password akan disimpan dalam bentuk hash SHA-256 oleh database.'}
            </p>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="role" className="label">
                Role
              </label>
              <select id="role" name="role" className="input" value={form.role} onChange={handleChange}>
                {ROLE_OPTIONS.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="status" className="label">
                Status akun
              </label>
              <select
                id="status"
                name="status"
                className="input"
                value={form.status}
                onChange={handleChange}
                disabled={isEditingSelf}
              >
                <option value="aktif">Aktif</option>
                <option value="nonaktif">Nonaktif</option>
              </select>
              {isEditingSelf ? (
                <p className="help-text text-amber-600">Anda tidak dapat menonaktifkan akun sendiri.</p>
              ) : null}
            </div>
          </div>
        </form>
      </Modal>
    </div>
  );
}
