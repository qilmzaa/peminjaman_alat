import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { AlertCircle, ArrowLeft, Barcode, Boxes, Package, Tag, Warehouse } from 'lucide-react';
import PageHeader from '../components/PageHeader';
import BarcodeView from '../components/BarcodeView';
import { KondisiBadge } from '../components/Badges';
import { PageLoader } from '../components/Loading';
import api, { getErrorMessage } from '../api/client';
import { formatNumber, unitBarcode } from '../utils/format';

export default function DetailAlat() {
  const { id } = useParams();
  const [alat, setAlat] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    const load = async () => {
      setLoading(true);
      setError('');
      try {
        const { data } = await api.get(`/alat/${id}`);
        if (active) setAlat(data.data);
      } catch (requestError) {
        if (active) setError(getErrorMessage(requestError));
      } finally {
        if (active) setLoading(false);
      }
    };
    load();
    return () => {
      active = false;
    };
  }, [id]);

  if (loading) return <PageLoader label="Memuat detail alat..." />;

  const totalUnits = Number(alat?.total_aset) || 0;
  const unitBase = alat?.barcode || alat?.kode_alat || 'UNIT';
  const unitList = Array.from({ length: totalUnits }, (_, index) => unitBarcode(unitBase, index + 1));

  if (error || !alat) {
    return (
      <div className="card p-8 text-center">
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-rose-50 text-rose-500">
          <AlertCircle size={28} />
        </div>
        <h2 className="mt-4 text-lg font-bold text-slate-900">Detail alat tidak dapat ditampilkan</h2>
        <p className="mt-1 text-sm text-slate-500">{error || 'Alat tidak ditemukan.'}</p>
        <Link to="/alat" className="btn btn-primary mt-5">
          <ArrowLeft size={16} />
          Kembali ke Daftar Alat
        </Link>
      </div>
    );
  }

  return (
    <div>
      <PageHeader
        title="Detail Alat"
        description="Informasi lengkap alat laboratorium beserta barcode untuk pemindaian."
        actions={
          <Link to="/alat" className="btn btn-secondary">
            <ArrowLeft size={16} />
            Kembali
          </Link>
        }
      />

      <div className="grid gap-5 lg:grid-cols-[1.15fr_1fr]">
        <div className="card overflow-hidden">
          <div className="flex items-start justify-between gap-4 border-b border-slate-100 bg-slate-50/70 p-5">
            <div className="flex items-center gap-3">
              <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-indigo-50 text-indigo-600">
                <Boxes size={24} />
              </div>
              <div>
                <h2 className="text-xl font-extrabold text-slate-900">{alat.nama_alat}</h2>
                <p className="mt-0.5 text-sm text-slate-500">{alat.nama_kategori}</p>
              </div>
            </div>
            <KondisiBadge kondisi={alat.kondisi} />
          </div>

          <div className="grid gap-4 p-5 sm:grid-cols-2">
            <div className="rounded-xl border border-slate-200 bg-white p-4">
              <p className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wide text-slate-500">
                <Tag size={13} /> Kode alat
              </p>
              <p className="mt-1.5 font-mono text-lg font-bold text-slate-900">{alat.kode_alat}</p>
            </div>
            <div className="rounded-xl border border-slate-200 bg-white p-4">
              <p className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wide text-slate-500">
                <Barcode size={13} /> Barcode
              </p>
              <p className="mt-1.5 font-mono text-lg font-bold text-slate-900">{alat.barcode || '-'}</p>
            </div>
            <div className="rounded-xl border border-slate-200 bg-white p-4">
              <p className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wide text-slate-500">
                <Warehouse size={13} /> Stok tersedia
              </p>
              <p className="mt-1.5 text-lg font-extrabold text-slate-900">
                {formatNumber(alat.stok_tersedia)}
                <span className="ml-1 text-xs font-medium text-slate-400">/ {formatNumber(alat.total_aset)} unit</span>
              </p>
            </div>
            <div className="rounded-xl border border-slate-200 bg-white p-4">
              <p className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wide text-slate-500">
                <Package size={13} /> Sedang dipinjam
              </p>
              <p className="mt-1.5 text-lg font-extrabold text-slate-900">{formatNumber(alat.sedang_dipinjam)} unit</p>
            </div>
          </div>

          <div className="border-t border-slate-100 px-5 py-4">
            <p className="text-[11px] font-bold uppercase tracking-wide text-slate-500">Keterangan</p>
            <p className="mt-1 text-sm leading-relaxed text-slate-600">{alat.keterangan || 'Tidak ada keterangan tambahan.'}</p>
          </div>
        </div>

        <div className="card flex flex-col">
          <div className="border-b border-slate-100 px-5 py-4">
            <h2 className="text-base font-bold text-slate-900">Barcode Alat</h2>
            <p className="mt-0.5 text-sm text-slate-500">Format CODE 128. Gunakan untuk scan saat pengajuan atau pengembalian.</p>
          </div>
          <div className="flex flex-1 flex-col items-center gap-4 p-6">
            <div className="w-full rounded-2xl border border-dashed border-slate-300 bg-white p-5">
              <BarcodeView value={alat.barcode} height={86} width={2.2} displayValue fontSize={15} className="mx-auto" />
            </div>
            <div className="text-center">
              <p className="font-mono text-xl font-extrabold tracking-wide text-slate-900">{alat.barcode || '-'}</p>
              <p className="mt-1 text-sm text-slate-500">{alat.nama_alat}</p>
              <p className="mt-0.5 text-xs text-slate-400">{alat.kode_alat} · {alat.nama_kategori}</p>
            </div>

            <div className="w-full rounded-2xl border border-slate-100 bg-slate-50/70 p-4">
              <div className="flex items-center justify-between gap-2">
                <p className="text-[11px] font-bold uppercase tracking-wide text-slate-500">Barcode per unit</p>
                <span className="rounded-full bg-white px-2.5 py-1 text-[11px] font-bold text-slate-600 ring-1 ring-inset ring-slate-200">
                  {formatNumber(totalUnits)} unit
                </span>
              </div>
              {totalUnits < 1 ? (
                <p className="mt-3 text-sm text-slate-500">Belum ada unit terdaftar untuk alat ini.</p>
              ) : (
                <div className="mt-3 max-h-64 space-y-2 overflow-y-auto pr-1">
                  {unitList.map((code) => (
                    <div
                      key={code}
                      className="flex items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white px-3 py-2"
                    >
                      <div className="flex items-center gap-2.5">
                        <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-lg bg-indigo-50 text-[10px] font-bold text-indigo-600">
                          {code.split('-').pop()}
                        </span>
                        <span className="font-mono text-xs font-bold text-slate-700">{code}</span>
                      </div>
                      <BarcodeView value={code} height={22} width={1.1} className="max-w-[110px]" />
                    </div>
                  ))}
                </div>
              )}
              <p className="mt-3 text-[11px] leading-relaxed text-slate-400">
                Scan barcode unit akan dikenali sebagai alat ini saat pengajuan atau pengembalian.
              </p>
            </div>

            <Link to="/alat" className="btn btn-primary w-full">
              <ArrowLeft size={16} />
              Kembali ke Daftar Alat
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
