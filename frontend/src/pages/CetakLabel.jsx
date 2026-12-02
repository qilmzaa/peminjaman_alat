import { useCallback, useEffect, useMemo, useState } from 'react';
import { CheckSquare, Printer, Search, Square, Tag } from 'lucide-react';
import PageHeader from '../components/PageHeader';
import EmptyState from '../components/EmptyState';
import Modal from '../components/Modal';
import BarcodeView from '../components/BarcodeView';
import StrukPeminjaman from '../components/StrukPeminjaman';
import { PageLoader } from '../components/Loading';
import { useToast } from '../context/ToastContext';
import { useAuth } from '../context/AuthContext';
import api, { getErrorMessage } from '../api/client';
import { formatNumber, formatTanggal, unitBarcode } from '../utils/format';
import { STATUS_LABELS } from '../utils/constants';

export default function CetakLabel() {
  const toast = useToast();
  const { user } = useAuth();
  const [alat, setAlat] = useState([]);
  const [peminjaman, setPeminjaman] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [selected, setSelected] = useState(() => new Set());
  const [units, setUnits] = useState({});
  const [summaryOpen, setSummaryOpen] = useState(false);
  const [strukId, setStrukId] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [alatResponse, pinjamanResponse] = await Promise.all([
        api.get('/alat'),
        api.get('/peminjaman'),
      ]);
      setAlat(alatResponse.data.data);
      setPeminjaman(pinjamanResponse.data.data || []);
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
    if (!term) return alat;
    return alat.filter((item) =>
      `${item.nama_alat} ${item.kode_alat} ${item.barcode || ''} ${item.nama_kategori}`.toLowerCase().includes(term)
    );
  }, [alat, search]);

  const allSelected = filtered.length > 0 && filtered.every((item) => selected.has(item.id_alat));

  const toggleAll = () => {
    setSelected((current) => {
      const next = new Set(current);
      if (allSelected) {
        filtered.forEach((item) => next.delete(item.id_alat));
      } else {
        filtered.forEach((item) => next.add(item.id_alat));
      }
      return next;
    });
  };

  const toggleOne = (id) => {
    setSelected((current) => {
      const next = new Set(current);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const totalUnits = (item) => Number(item.total_aset) || 0;

  const getUnits = (item) => {
    const max = totalUnits(item);
    if (max < 1) return 0;
    const value = Number.parseInt(units[item.id_alat], 10);
    if (!Number.isInteger(value) || value < 1) return max;
    return Math.min(max, value);
  };

  const setUnitsFor = (id, value) => {
    setUnits((current) => ({ ...current, [id]: value }));
  };

  const selectedAlat = useMemo(
    () => alat.filter((item) => selected.has(item.id_alat)),
    [alat, selected]
  );

  const labels = useMemo(
    () =>
      selectedAlat.flatMap((item) => {
        const base = item.barcode || item.kode_alat;
        const count = getUnits(item);
        return Array.from({ length: count }, (_, index) => ({
          ...item,
          unitNumber: index + 1,
          unitValue: unitBarcode(base, index + 1),
        }));
      }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [selectedAlat, units]
  );

  // Struk peminjaman yang disertakan pada lembar cetak yang sama (opsional).
  const strukData = useMemo(
    () => peminjaman.find((item) => String(item.id_peminjaman) === strukId) || null,
    [peminjaman, strukId]
  );

  const hasPrintable = labels.length > 0 || Boolean(strukData);

  const handlePrint = () => {
    if (!hasPrintable) {
      toast.info('Pilih minimal satu alat atau sertakan struk peminjaman untuk dicetak');
      return;
    }
    setSummaryOpen(true);
  };

  const handleConfirmPrint = () => {
    setSummaryOpen(false);
    // Tunggu modal lepas dari DOM dulu supaya dialog cetak tidak ikut menangkap modal.
    window.setTimeout(() => window.print(), 150);
  };

  if (loading) return <PageLoader label="Memuat data alat..." />;

  return (
    <div className="cetak-label-page">
      <div className="no-print">
        <PageHeader
          title="Cetak Label Barcode"
          description="Pilih alat lalu cetak label barcode ukuran 50mm × 25mm. Setiap unit mendapat barcode unik (ALT-001-1, ALT-001-2, ...)."
          actions={
            <button type="button" className="btn btn-primary" onClick={handlePrint} disabled={!hasPrintable}>
              <Printer size={17} />
              Cetak {labels.length > 0 ? `${formatNumber(labels.length)} Label` : 'Struk'}
            </button>
          }
        />

        <div className="mb-5 grid gap-4 sm:grid-cols-3">
          <div className="card flex items-center gap-3 p-4">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600">
              <Tag size={20} />
            </div>
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">Alat dipilih</p>
              <p className="mt-0.5 text-xl font-extrabold text-slate-900">{selectedAlat.length}</p>
            </div>
          </div>
          <div className="card flex items-center gap-3 p-4">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600">
              <Printer size={20} />
            </div>
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">Total label</p>
              <p className="mt-0.5 text-xl font-extrabold text-slate-900">{labels.length}</p>
            </div>
          </div>
          <div className="card flex items-center gap-3 p-4">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-amber-50 text-amber-600">
              <CheckSquare size={20} />
            </div>
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">Ukuran label</p>
              <p className="mt-0.5 text-sm font-bold text-slate-900">50 × 25 mm</p>
            </div>
          </div>
        </div>

        <div className="card mb-5 p-4">
          <div className="relative">
            <Search size={17} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              type="search"
              className="input pl-10"
              placeholder="Cari nama, kode, atau barcode alat..."
              value={search}
              onChange={(event) => setSearch(event.target.value)}
            />
          </div>
        </div>

        <div className="table-shell mb-6">
          {filtered.length === 0 ? (
            <EmptyState
              icon={Tag}
              title="Alat tidak ditemukan"
              description="Coba ubah kata kunci pencarian."
            />
          ) : (
            <table className="data-table">
              <thead>
                <tr>
                  <th className="w-12">
                    <button
                      type="button"
                      onClick={toggleAll}
                      className="inline-flex items-center gap-2 text-slate-500 transition hover:text-indigo-600"
                      aria-label={allSelected ? 'Batalkan pilih semua' : 'Pilih semua'}
                    >
                      {allSelected ? <CheckSquare size={18} className="text-indigo-600" /> : <Square size={18} />}
                    </button>
                  </th>
                  <th>Alat</th>
                  <th>Barcode Unit</th>
                  <th>Kategori</th>
                  <th>Stok</th>
                  <th className="w-32">Jumlah Unit</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((item) => {
                  const checked = selected.has(item.id_alat);
                  return (
                    <tr key={item.id_alat} className={checked ? 'bg-indigo-50/40' : undefined}>
                      <td>
                        <button
                          type="button"
                          onClick={() => toggleOne(item.id_alat)}
                          className="inline-flex items-center text-slate-400 transition hover:text-indigo-600"
                          aria-label={`${checked ? 'Batalkan pilihan' : 'Pilih'} ${item.nama_alat}`}
                        >
                          {checked ? <CheckSquare size={18} className="text-indigo-600" /> : <Square size={18} />}
                        </button>
                      </td>
                      <td>
                        <p className="font-semibold text-slate-800">{item.nama_alat}</p>
                        <p className="text-xs text-slate-500">{item.kode_alat}</p>
                      </td>
                      <td>
                        <p className="font-mono text-xs text-slate-700">
                          {item.barcode || item.kode_alat}-1
                          {totalUnits(item) > 1 ? ` … ${item.barcode || item.kode_alat}-${totalUnits(item)}` : ''}
                        </p>
                        <p className="mt-0.5 text-[11px] text-slate-400">{formatNumber(totalUnits(item))} barcode unik</p>
                      </td>
                      <td>{item.nama_kategori}</td>
                      <td>{formatNumber(item.stok_tersedia)}</td>
                      <td>
                        <input
                          type="number"
                          min="1"
                          max={totalUnits(item) || 1}
                          className="input py-1.5"
                          value={units[item.id_alat] ?? totalUnits(item)}
                          onChange={(event) => setUnitsFor(item.id_alat, event.target.value)}
                          disabled={!checked || totalUnits(item) < 1}
                          aria-label={`Jumlah unit ${item.nama_alat}`}
                        />
                        <p className="mt-1 text-[10px] text-slate-400">maks {formatNumber(totalUnits(item))}</p>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
        </div>

        {/* Penyerta struk: dicetak di atas daftar barcode pada lembar yang sama. */}
        <div className="card mb-5 p-4">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="min-w-0">
              <p className="text-sm font-semibold text-slate-800">Sertakan struk peminjaman</p>
              <p className="mt-0.5 text-xs leading-relaxed text-slate-500">
                Struk dicetak di bagian atas lembar, diikuti label barcode di bawahnya. Pilih
                &quot;Tanpa struk&quot; bila ingin mencetak label saja.
              </p>
            </div>
            <select
              className="input sm:w-80"
              value={strukId}
              onChange={(event) => setStrukId(event.target.value)}
              aria-label="Struk peminjaman yang disertakan"
            >
              <option value="">Tanpa struk (label saja)</option>
              {peminjaman.map((item) => (
                <option key={item.id_peminjaman} value={String(item.id_peminjaman)}>
                  #{item.id_peminjaman} · {item.peminjam} · {item.nama_alat} ·{' '}
                  {STATUS_LABELS[item.status] || item.status}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="mb-3 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="text-lg font-bold tracking-tight text-slate-900">Pratinjau Label</h2>
            <p className="mt-0.5 text-sm text-slate-500">
              Label dicetak sesuai ukuran asli 50mm × 25mm. Gunakan tombol Cetak untuk membuka dialog cetak browser.
            </p>
          </div>
          <button type="button" className="btn btn-primary" onClick={handlePrint} disabled={!hasPrintable}>
            <Printer size={16} />
            Cetak
          </button>
        </div>
      </div>

      {hasPrintable ? (
        <div className="print-area rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
          {/* Struk di atas, label barcode di bawah — satu lembar cetak yang sama. */}
          {strukData ? (
            <>
              <StrukPeminjaman data={strukData} petugas={user?.nama_lengkap} embedded />
              {labels.length > 0 ? (
                <>
                  <div className="my-4 border-t border-dashed border-slate-300" />
                  <p className="mb-2 text-[11px] font-bold uppercase tracking-[0.16em] text-slate-500">
                    Label Barcode
                  </p>
                </>
              ) : null}
            </>
          ) : null}

          <div className="label-grid">
            {labels.map((item) => (
              <div key={`${item.id_alat}-${item.unitNumber}`} className="label-card">
                <BarcodeView
                  value={item.unitValue}
                  height={30}
                  width={1.3}
                  className="max-h-[9mm] w-full"
                />
                <p className="label-kode">{item.unitValue}</p>
                <p className="label-nama">{item.nama_alat}</p>
              </div>
            ))}
          </div>
        </div>
      ) : (
        <div className="no-print card border-dashed p-10 text-center">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-slate-100 text-slate-400">
            <Tag size={26} />
          </div>
          <p className="mt-4 text-sm font-semibold text-slate-700">Belum ada isi untuk dicetak</p>
          <p className="mt-1 text-sm text-slate-500">
            Pilih satu atau beberapa alat pada tabel di atas, atau sertakan struk peminjaman.
          </p>
        </div>
      )}

      <Modal
        open={summaryOpen}
        onClose={() => setSummaryOpen(false)}
        title="Ringkasan Cetak"
        description={`Periksa isi lembar — ${strukData ? '1 struk peminjaman' : ''}${
          strukData && labels.length > 0 ? ' dan ' : ''
        }${formatNumber(labels.length)} label akan dicetak.`}
        size="lg"
        footer={
          <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
            <button type="button" className="btn btn-secondary" onClick={() => setSummaryOpen(false)}>
              Batal
            </button>
            <button type="button" className="btn btn-primary" onClick={handleConfirmPrint}>
              <Printer size={16} />
              {labels.length > 0
                ? `Cetak ${formatNumber(labels.length)} Label`
                : 'Cetak Struk'}
            </button>
          </div>
        }
      >
        <div className="space-y-3">
          {strukData ? (
            <div className="rounded-xl border border-indigo-200 bg-indigo-50/60 p-3.5">
              <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-indigo-600">
                Struk peminjaman (bagian atas lembar)
              </p>
              <p className="mt-1 font-semibold text-slate-800">
                #{strukData.id_peminjaman} · {strukData.peminjam}
              </p>
              <p className="text-xs text-slate-500">
                {strukData.nama_alat} · pinjam {formatTanggal(strukData.tgl_pinjam)} · kembali{' '}
                {formatTanggal(strukData.tgl_kembali_rencana)}
              </p>
            </div>
          ) : null}

          {selectedAlat.length === 0 ? (
            <p className="py-6 text-center text-sm text-slate-500">
              Belum ada alat yang dipilih. Centang alat pada tabel terlebih dahulu untuk menyertakan
              label barcode.
            </p>
          ) : (
            selectedAlat.map((item) => {
              const count = getUnits(item);
              const base = item.barcode || item.kode_alat;
              return (
                <div
                  key={item.id_alat}
                  className="rounded-xl border border-slate-200 p-3.5 transition hover:border-indigo-200 hover:bg-indigo-50/40"
                >
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="font-semibold text-slate-800">{item.nama_alat}</p>
                      <p className="text-xs text-slate-500">
                        {item.kode_alat} · {item.nama_kategori} · stok {formatNumber(totalUnits(item))}
                      </p>
                      <p className="mt-1 font-mono text-[11px] text-slate-500">
                        {count > 1 ? `${base}-1 … ${base}-${count}` : `${base}-1`}
                      </p>
                    </div>
                    <div className="flex shrink-0 items-center gap-2">
                      <input
                        type="number"
                        min="1"
                        max={totalUnits(item) || 1}
                        className="input w-24 py-1.5 text-center"
                        value={units[item.id_alat] ?? totalUnits(item)}
                        onChange={(event) => setUnitsFor(item.id_alat, event.target.value)}
                        aria-label={`Jumlah label ${item.nama_alat}`}
                      />
                      <span className="text-xs font-medium text-slate-500">label</span>
                    </div>
                  </div>
                </div>
              );
            })
          )}

          <div className="flex items-center justify-between rounded-xl bg-indigo-50 px-4 py-3">
            <p className="text-sm font-semibold text-indigo-700">
              {strukData ? '1 struk · ' : ''}
              Total {formatNumber(selectedAlat.length)} alat · {formatNumber(labels.length)} label
            </p>
            <p className="text-lg font-extrabold text-indigo-700">{formatNumber(labels.length)}</p>
          </div>

          <p className="text-[11px] leading-relaxed text-slate-400">
            Hanya barang di atas yang dicetak. Ubah angka pada kolom label untuk mencetak lebih sedikit
            dari stok, lalu tekan tombol cetak.
          </p>
        </div>
      </Modal>
    </div>
  );
}
