import { useCallback, useEffect, useMemo, useState } from 'react';
import { CheckSquare, Printer, Search, Square, Tag } from 'lucide-react';
import PageHeader from '../components/PageHeader';
import EmptyState from '../components/EmptyState';
import BarcodeView from '../components/BarcodeView';
import { PageLoader } from '../components/Loading';
import { useToast } from '../context/ToastContext';
import api, { getErrorMessage } from '../api/client';
import { formatNumber } from '../utils/format';

const MAX_COPIES = 20;

export default function CetakLabel() {
  const toast = useToast();
  const [alat, setAlat] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [selected, setSelected] = useState(() => new Set());
  const [copies, setCopies] = useState({});

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const { data } = await api.get('/alat');
      setAlat(data.data);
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

  const getCopies = (id) => {
    const value = Number.parseInt(copies[id], 10);
    if (!Number.isInteger(value) || value < 1) return 1;
    return Math.min(MAX_COPIES, value);
  };

  const setCopiesFor = (id, value) => {
    setCopies((current) => ({ ...current, [id]: value }));
  };

  const selectedAlat = useMemo(
    () => alat.filter((item) => selected.has(item.id_alat)),
    [alat, selected]
  );

  const labels = useMemo(
    () =>
      selectedAlat.flatMap((item) =>
        Array.from({ length: getCopies(item.id_alat) }, (_, index) => ({
          ...item,
          copyIndex: index + 1,
        }))
      ),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [selectedAlat, copies]
  );

  const handlePrint = () => {
    if (labels.length === 0) {
      toast.info('Pilih minimal satu alat untuk dicetak');
      return;
    }
    window.print();
  };

  if (loading) return <PageLoader label="Memuat data alat..." />;

  return (
    <div className="cetak-label-page">
      <div className="no-print">
        <PageHeader
          title="Cetak Label Barcode"
          description="Pilih alat, atur jumlah salinan, lalu cetak label barcode ukuran 50mm × 25mm."
          actions={
            <button type="button" className="btn btn-primary" onClick={handlePrint} disabled={labels.length === 0}>
              <Printer size={17} />
              Cetak {labels.length > 0 ? `${formatNumber(labels.length)} Label` : ''}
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
                  <th>Barcode</th>
                  <th>Kategori</th>
                  <th>Stok</th>
                  <th className="w-32">Salinan</th>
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
                      <td className="font-mono text-xs">{item.barcode || '-'}</td>
                      <td>{item.nama_kategori}</td>
                      <td>{formatNumber(item.stok_tersedia)}</td>
                      <td>
                        <input
                          type="number"
                          min="1"
                          max={MAX_COPIES}
                          className="input py-1.5"
                          value={copies[item.id_alat] ?? 1}
                          onChange={(event) => setCopiesFor(item.id_alat, event.target.value)}
                          disabled={!checked}
                          aria-label={`Jumlah salinan ${item.nama_alat}`}
                        />
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
        </div>

        <div className="mb-3 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="text-lg font-bold tracking-tight text-slate-900">Pratinjau Label</h2>
            <p className="mt-0.5 text-sm text-slate-500">
              Label dicetak sesuai ukuran asli 50mm × 25mm. Gunakan tombol Cetak untuk membuka dialog cetak browser.
            </p>
          </div>
          <button type="button" className="btn btn-primary" onClick={handlePrint} disabled={labels.length === 0}>
            <Printer size={16} />
            Cetak
          </button>
        </div>
      </div>

      {labels.length === 0 ? (
        <div className="no-print card border-dashed p-10 text-center">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-slate-100 text-slate-400">
            <Tag size={26} />
          </div>
          <p className="mt-4 text-sm font-semibold text-slate-700">Belum ada label untuk dicetak</p>
          <p className="mt-1 text-sm text-slate-500">Pilih satu atau beberapa alat pada tabel di atas.</p>
        </div>
      ) : (
        <div className="print-area rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
          <div className="label-grid">
            {labels.map((item) => (
              <div key={`${item.id_alat}-${item.copyIndex}`} className="label-card">
                <BarcodeView
                  value={item.barcode}
                  height={30}
                  width={1.3}
                  className="max-h-[9mm] w-full"
                />
                <p className="label-kode">{item.kode_alat}</p>
                <p className="label-nama">{item.nama_alat}</p>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
