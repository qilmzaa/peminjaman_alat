import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { AlertCircle, Check, ClipboardCheck, Clock, PackagePlus, X } from 'lucide-react';
import PageHeader from '../components/PageHeader';
import EmptyState from '../components/EmptyState';
import Pagination from '../components/Pagination';
import Modal from '../components/Modal';
import ConfirmDialog from '../components/ConfirmDialog';
import { PageLoader, Spinner } from '../components/Loading';
import { useToast } from '../context/ToastContext';
import api, { getErrorMessage } from '../api/client';
import { formatTanggal, formatTanggalWaktu } from '../utils/format';

const LIMIT = 10;

function dateInputValue(date) {
  const localDate = new Date(date.getTime() - date.getTimezoneOffset() * 60000);
  return localDate.toISOString().slice(0, 10);
}

function emptyCreateForm() {
  const start = new Date();
  const end = new Date(start);
  end.setDate(end.getDate() + 7);
  return {
    id_user: '',
    id_alat: '',
    jumlah: '1',
    tgl_pinjam: dateInputValue(start),
    tgl_kembali_rencana: dateInputValue(end),
  };
}

export default function Pengajuan() {
  const toast = useToast();
  const [data, setData] = useState([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [approveTarget, setApproveTarget] = useState(null);
  const [approving, setApproving] = useState(false);
  const [rejectTarget, setRejectTarget] = useState(null);
  const [catatan, setCatatan] = useState('');
  const [rejectError, setRejectError] = useState('');
  const [rejecting, setRejecting] = useState(false);
  const [createOpen, setCreateOpen] = useState(false);
  const [createLoading, setCreateLoading] = useState(false);
  const [createSaving, setCreateSaving] = useState(false);
  const [createError, setCreateError] = useState('');
  const [createForm, setCreateForm] = useState(emptyCreateForm);
  const [peminjamOptions, setPeminjamOptions] = useState([]);
  const [alatOptions, setAlatOptions] = useState([]);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const response = await api.get('/peminjaman', { params: { status: 'menunggu' } });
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

  const totalPages = Math.max(1, Math.ceil(data.length / LIMIT));
  const paginated = data.slice((page - 1) * LIMIT, page * LIMIT);

  useEffect(() => {
    if (page > totalPages) setPage(totalPages);
  }, [page, totalPages]);

  const openCreate = async () => {
    setCreateOpen(true);
    setCreateLoading(true);
    setCreateError('');
    setCreateForm(emptyCreateForm());
    try {
      const [usersResponse, alatResponse] = await Promise.all([
        api.get('/users', { params: { role: 'peminjam', status: 'aktif', limit: 100 } }),
        api.get('/alat'),
      ]);
      const peminjam = usersResponse.data.data;
      const alat = alatResponse.data.data;
      setPeminjamOptions(peminjam);
      setAlatOptions(alat);
      setCreateForm((current) => ({
        ...current,
        id_user: peminjam[0]?.id_user ? String(peminjam[0].id_user) : '',
        id_alat: alat[0]?.id_alat ? String(alat[0].id_alat) : '',
      }));
    } catch (error) {
      setCreateError(getErrorMessage(error));
    } finally {
      setCreateLoading(false);
    }
  };

  const handleCreateChange = (event) => {
    const { name, value } = event.target;
    setCreateForm((current) => ({
      ...current,
      [name]: value,
      ...(name === 'tgl_pinjam' && current.tgl_kembali_rencana < value
        ? { tgl_kembali_rencana: value }
        : {}),
    }));
    if (createError) setCreateError('');
  };

  const handleCreate = async (event) => {
    event.preventDefault();
    setCreateError('');
    const jumlah = Number(createForm.jumlah);
    const selectedAlat = alatOptions.find((item) => String(item.id_alat) === createForm.id_alat);

    if (!createForm.id_user || !createForm.id_alat) {
      setCreateError('Peminjam dan alat wajib dipilih');
      return;
    }
    if (!Number.isInteger(jumlah) || jumlah < 1) {
      setCreateError('Jumlah peminjaman minimal 1 unit');
      return;
    }
    if (selectedAlat && jumlah > Number(selectedAlat.stok_tersedia)) {
      setCreateError(`Stok ${selectedAlat.nama_alat} tidak mencukupi. Tersedia ${selectedAlat.stok_tersedia} unit.`);
      return;
    }
    if (createForm.tgl_kembali_rencana < createForm.tgl_pinjam) {
      setCreateError('Tanggal kembali rencana tidak boleh lebih awal dari tanggal pinjam');
      return;
    }

    setCreateSaving(true);
    try {
      const { data: response } = await api.post('/peminjaman', {
        id_user: Number(createForm.id_user),
        id_alat: Number(createForm.id_alat),
        jumlah,
        tgl_pinjam: createForm.tgl_pinjam,
        tgl_kembali_rencana: createForm.tgl_kembali_rencana,
      });
      toast.success(response.message);
      setCreateOpen(false);
      await load();
    } catch (error) {
      setCreateError(getErrorMessage(error));
    } finally {
      setCreateSaving(false);
    }
  };

  const handleApprove = async () => {
    if (!approveTarget) return;
    setApproving(true);
    try {
      const { data: response } = await api.patch(`/peminjaman/${approveTarget.id_peminjaman}/setujui`);
      toast.success(response.message);
      setApproveTarget(null);
      load();
    } catch (error) {
      toast.error(getErrorMessage(error));
      setApproveTarget(null);
    } finally {
      setApproving(false);
    }
  };

  const openReject = (item) => {
    setRejectTarget(item);
    setCatatan('');
    setRejectError('');
  };

  const handleReject = async (event) => {
    event.preventDefault();
    if (!catatan.trim()) {
      setRejectError('Catatan penolakan wajib diisi');
      return;
    }
    setRejecting(true);
    setRejectError('');
    try {
      const { data: response } = await api.patch(`/peminjaman/${rejectTarget.id_peminjaman}/tolak`, {
        catatan: catatan.trim(),
      });
      toast.success(response.message);
      setRejectTarget(null);
      load();
    } catch (error) {
      setRejectError(getErrorMessage(error));
    } finally {
      setRejecting(false);
    }
  };

  if (loading) return <PageLoader label="Memuat pengajuan menunggu..." />;

  return (
    <div>
      <PageHeader
        title="Pengajuan Peminjaman"
        description="Ajukan peminjaman atas nama peminjam, lalu tinjau dan tindak lanjuti pengajuan."
        actions={
          <div className="flex flex-wrap gap-2">
            <button type="button" className="btn btn-primary" onClick={openCreate}>
              <PackagePlus size={17} /> Ajukan Peminjaman
            </button>
            <Link to="/laporan" className="btn btn-secondary">Lihat Laporan</Link>
          </div>
        }
      />

      <div className="mb-5 flex items-center gap-3 rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3.5">
        <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-amber-100 text-amber-700">
          <Clock size={20} />
        </div>
        <div>
          <p className="text-sm font-bold text-amber-900">{data.length} pengajuan menunggu</p>
          <p className="text-xs text-amber-700">Setujui untuk mengurangi stok, atau tolak dengan alasan yang jelas.</p>
        </div>
      </div>

      <div className="table-shell">
        {paginated.length === 0 ? (
          <EmptyState
            icon={ClipboardCheck}
            title="Tidak ada pengajuan menunggu"
            description="Semua pengajuan sudah ditindaklanjuti. Pengajuan baru akan muncul di sini."
          />
        ) : (
          <table className="data-table">
            <thead>
              <tr>
                <th>ID</th>
                <th>Peminjam</th>
                <th>Alat</th>
                <th>Jumlah</th>
                <th>Tgl Pengajuan</th>
                <th>Tgl Pinjam</th>
                <th>Kembali Rencana</th>
                <th className="text-right">Aksi</th>
              </tr>
            </thead>
            <tbody>
              {paginated.map((item) => (
                <tr key={item.id_peminjaman}>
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
                  <td className="text-xs">{formatTanggalWaktu(item.tgl_pengajuan)}</td>
                  <td>{formatTanggal(item.tgl_pinjam)}</td>
                  <td>{formatTanggal(item.tgl_kembali_rencana)}</td>
                  <td>
                    <div className="flex items-center justify-end gap-1.5">
                      <button
                        type="button"
                        className="btn btn-success btn-sm"
                        onClick={() => setApproveTarget(item)}
                      >
                        <Check size={14} />
                        Setujui
                      </button>
                      <button
                        type="button"
                        className="btn btn-sm border border-rose-200 bg-white text-rose-600 hover:bg-rose-50 focus:ring-rose-300"
                        onClick={() => openReject(item)}
                      >
                        <X size={14} />
                        Tolak
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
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
            itemLabel="pengajuan"
          />
        </div>
      ) : null}

      <Modal
        open={createOpen}
        onClose={createSaving ? () => {} : () => setCreateOpen(false)}
        title="Ajukan Peminjaman"
        description="Pilih peminjam aktif dan alat. Batas 3 peminjaman aktif per peminjam tetap diberlakukan oleh sistem."
        size="lg"
        footer={
          <div className="flex justify-end gap-2">
            <button type="button" className="btn btn-secondary" onClick={() => setCreateOpen(false)} disabled={createSaving}>
              Batal
            </button>
            <button type="submit" form="form-ajukan-admin" className="btn btn-primary" disabled={createSaving || createLoading}>
              {createSaving ? <Spinner size={16} /> : null}
              {createSaving ? 'Mengirim...' : 'Kirim Pengajuan'}
            </button>
          </div>
        }
      >
        {createError ? (
          <div className="mb-4 flex items-start gap-2.5 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-3 text-sm text-rose-700">
            <AlertCircle size={18} className="mt-0.5 shrink-0" />
            <p className="leading-relaxed">{createError}</p>
          </div>
        ) : null}
        {createLoading ? (
          <div className="py-8 text-center text-sm text-slate-500">Memuat daftar peminjam dan alat...</div>
        ) : (
          <form id="form-ajukan-admin" onSubmit={handleCreate} className="space-y-4">
            <div>
              <label htmlFor="id_user" className="label">Peminjam</label>
              <select id="id_user" name="id_user" className="input" value={createForm.id_user} onChange={handleCreateChange} required>
                <option value="">Pilih peminjam aktif</option>
                {peminjamOptions.map((item) => (
                  <option key={item.id_user} value={item.id_user}>
                    {item.nama_lengkap} (@{item.username})
                  </option>
                ))}
              </select>
              {peminjamOptions.length === 0 ? <p className="help-text">Belum ada akun peminjam aktif.</p> : null}
            </div>

            <div>
              <label htmlFor="id_alat" className="label">Alat</label>
              <select id="id_alat" name="id_alat" className="input" value={createForm.id_alat} onChange={handleCreateChange} required>
                <option value="">Pilih alat</option>
                {alatOptions.map((item) => (
                  <option key={item.id_alat} value={item.id_alat} disabled={Number(item.stok_tersedia) < 1}>
                    {item.nama_alat} · tersedia {item.stok_tersedia} unit
                  </option>
                ))}
              </select>
              {alatOptions.length === 0 ? <p className="help-text">Belum ada alat yang terdaftar.</p> : null}
            </div>

            <div>
              <label htmlFor="jumlah" className="label">Jumlah</label>
              <input
                id="jumlah"
                name="jumlah"
                type="number"
                min="1"
                max={alatOptions.find((item) => String(item.id_alat) === createForm.id_alat)?.stok_tersedia}
                className="input"
                value={createForm.jumlah}
                onChange={handleCreateChange}
                required
              />
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="tgl_pinjam" className="label">Tanggal pinjam</label>
                <input id="tgl_pinjam" name="tgl_pinjam" type="date" className="input" value={createForm.tgl_pinjam} onChange={handleCreateChange} required />
              </div>
              <div>
                <label htmlFor="tgl_kembali_rencana" className="label">Tanggal kembali rencana</label>
                <input
                  id="tgl_kembali_rencana"
                  name="tgl_kembali_rencana"
                  type="date"
                  min={createForm.tgl_pinjam}
                  className="input"
                  value={createForm.tgl_kembali_rencana}
                  onChange={handleCreateChange}
                  required
                />
              </div>
            </div>
          </form>
        )}
      </Modal>

      <ConfirmDialog
        open={Boolean(approveTarget)}
        title="Setujui Peminjaman"
        message={
          approveTarget
            ? `Setujui peminjaman #${approveTarget.id_peminjaman} oleh ${approveTarget.peminjam} untuk ${approveTarget.jumlah} unit ${approveTarget.nama_alat}? Stok alat akan otomatis berkurang.`
            : ''
        }
        confirmLabel="Ya, Setujui"
        variant="primary"
        loading={approving}
        onConfirm={handleApprove}
        onCancel={() => setApproveTarget(null)}
      />

      <Modal
        open={Boolean(rejectTarget)}
        onClose={rejecting ? () => {} : () => setRejectTarget(null)}
        title="Tolak Pengajuan"
        description={rejectTarget ? `Peminjaman #${rejectTarget.id_peminjaman} · ${rejectTarget.peminjam}` : ''}
        footer={
          <div className="flex justify-end gap-2">
            <button type="button" className="btn btn-secondary" onClick={() => setRejectTarget(null)} disabled={rejecting}>
              Batal
            </button>
            <button type="submit" form="form-tolak" className="btn btn-danger" disabled={rejecting}>
              {rejecting ? <Spinner size={16} /> : null}
              {rejecting ? 'Memproses...' : 'Tolak Pengajuan'}
            </button>
          </div>
        }
      >
        <form id="form-tolak" onSubmit={handleReject} className="space-y-4">
          {rejectError ? (
            <div className="flex items-start gap-2.5 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-3 text-sm text-rose-700">
              <AlertCircle size={18} className="mt-0.5 shrink-0" />
              <p className="leading-relaxed">{rejectError}</p>
            </div>
          ) : null}

          <div className="rounded-xl bg-slate-50 p-4 text-sm">
            <p className="font-semibold text-slate-800">{rejectTarget?.nama_alat}</p>
            <p className="mt-0.5 text-xs text-slate-500">
              {rejectTarget?.jumlah} unit · pinjam {formatTanggal(rejectTarget?.tgl_pinjam)} · kembali{' '}
              {formatTanggal(rejectTarget?.tgl_kembali_rencana)}
            </p>
          </div>

          <div>
            <label htmlFor="catatan" className="label">
              Catatan penolakan
            </label>
            <textarea
              id="catatan"
              rows={4}
              className="input resize-none"
              placeholder="Contoh: Stok tidak mencukupi untuk tanggal tersebut."
              maxLength={255}
              value={catatan}
              onChange={(event) => {
                setCatatan(event.target.value);
                if (rejectError) setRejectError('');
              }}
              required
            />
            <p className="help-text">Catatan akan tersimpan pada riwayat transaksi peminjaman.</p>
          </div>
        </form>
      </Modal>
    </div>
  );
}
