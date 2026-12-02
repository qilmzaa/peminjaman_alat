import { ArrowLeft, Printer } from 'lucide-react';
import BarcodeView from './BarcodeView';
import { formatRupiah, formatTanggal } from '../utils/format';
import { DENDA_PER_HARI_PER_UNIT } from '../utils/constants';

function Row({ label, value, strong = false, mono = false }) {
  return (
    <div className="flex items-start justify-between gap-4 py-1">
      <span className="shrink-0 text-[11px] uppercase tracking-wide text-slate-500">{label}</span>
      <span
        className={`text-right text-[12px] ${
          strong ? 'font-bold text-slate-900' : 'font-medium text-slate-800'
        } ${mono ? 'font-mono' : ''}`}
      >
        {value}
      </span>
    </div>
  );
}

function Divider() {
  return <div className="my-3 border-t border-dashed border-slate-300" />;
}

export default function StrukPengembalian({ data, petugas, onClose }) {
  const denda = Number(data.denda) || 0;
  const adaDenda = denda > 0;
  const jumlah = Number(data.jumlah) || 0;
  const hari = Number(data.hari_terlambat) || 0;
  const base = data.barcode || data.kode_alat || '';

  const now = new Date();
  const waktuCetak = `${formatTanggal(now.toISOString())} ${String(now.getHours()).padStart(2, '0')}:${String(
    now.getMinutes()
  ).padStart(2, '0')}`;

  const nomorStruk = `PMJ-${String(data.id_peminjaman || 0).padStart(5, '0')}`;

  return (
    <div className="min-h-screen bg-slate-100 px-4 py-6 print:min-h-0 print:bg-white print:px-0 print:py-0">
      {/* Toolbar hanya tampil di layar, tidak ikut tercetak */}
      <div className="no-print mx-auto mb-4 flex w-full max-w-sm items-center justify-between gap-2">
        <button type="button" className="btn btn-secondary btn-sm" onClick={onClose}>
          <ArrowLeft size={14} />
          Kembali
        </button>
        <button type="button" className="btn btn-primary btn-sm" onClick={() => window.print()}>
          <Printer size={14} />
          Cetak struk
        </button>
      </div>

      <div className="mx-auto w-full max-w-sm border border-slate-200 bg-white p-6 shadow-sm print:border-0 print:shadow-none">
        {/* Kepala struk */}
        <div className="text-center">
          <img src="/favicon.svg" alt="Logo Lab RPL" className="mx-auto h-14 w-14" />
          <p className="mt-2.5 text-base font-extrabold tracking-tight text-slate-900">
            Peminjaman Alat Lab RPL
          </p>
          <p className="text-[10px] font-medium uppercase tracking-[0.18em] text-slate-500">
            Sistem Inventaris Laboratorium
          </p>
        </div>

        <Divider />

        <Row label="No. struk" value={nomorStruk} mono strong />
        <Row label="Tgl. cetak" value={waktuCetak} />
        <Row label="Petugas" value={petugas || '-'} />

        <Divider />

        <p className="mb-1.5 text-[10px] font-bold uppercase tracking-[0.16em] text-indigo-600">
          Peminjam
        </p>
        <Row label="Nama" value={data.peminjam || '-'} strong />
        <Row label="Username" value={data.username || '-'} />

        <Divider />

        <p className="mb-1.5 text-[10px] font-bold uppercase tracking-[0.16em] text-indigo-600">
          Alat dikembalikan
        </p>
        <Row label="Kode" value={data.kode_alat || '-'} mono />
        <Row label="Nama alat" value={data.nama_alat || '-'} strong />
        <Row label="Kategori" value={data.nama_kategori || '-'} />
        <Row label="Jumlah" value={`${jumlah} unit`} />
        <Row label="Kondisi" value={data.kondisi || '-'} />

        {/* Gambar barcode agar struk sekaligus dapat dipindai. */}
        {base ? (
          <div className="mt-2.5 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5">
            <p className="mb-1.5 text-center text-[9px] font-bold uppercase tracking-[0.16em] text-slate-500">
              Barcode alat
            </p>
            <BarcodeView value={base} height={44} width={2} className="mx-auto block" />
            <p className="mt-1.5 text-center font-mono text-[11px] font-semibold text-slate-700">{base}</p>
            {jumlah > 1 ? (
              <p className="mt-0.5 text-center text-[10px] text-slate-500">
                Unit {base}-1 … {base}-{jumlah}
              </p>
            ) : null}
          </div>
        ) : null}

        <Divider />

        <p className="mb-1.5 text-[10px] font-bold uppercase tracking-[0.16em] text-indigo-600">
          Pinjam &amp; kembali
        </p>
        <Row label="Tgl. dipinjam" value={formatTanggal(data.tgl_pinjam)} strong />
        <Row label="Rencana kembali" value={formatTanggal(data.tgl_kembali_rencana)} />
        <Row label="Tgl. dikembalikan" value={formatTanggal(data.tgl_kembali)} strong />
        <Row label="Hari terlambat" value={`${hari} hari`} />

        <Divider />

        <div
          className={`rounded-xl border p-3.5 text-center ${
            adaDenda ? 'border-rose-200 bg-rose-50' : 'border-emerald-200 bg-emerald-50'
          }`}
        >
          <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-slate-500">
            Total denda
          </p>
          <p
            className={`mt-1 text-2xl font-extrabold tracking-tight ${
              adaDenda ? 'text-rose-600' : 'text-emerald-600'
            }`}
          >
            {adaDenda ? formatRupiah(denda) : 'Tidak ada denda'}
          </p>
          <p className="mt-1.5 text-[11px] leading-relaxed text-slate-500">
            {adaDenda
              ? `${hari} hari × ${jumlah} unit × ${formatRupiah(DENDA_PER_HARI_PER_UNIT)}/hari`
              : 'Dikembalikan sesuai atau sebelum tanggal rencana.'}
          </p>
        </div>

        <Divider />

        <p className="text-center text-[11px] leading-relaxed text-slate-500">
          {adaDenda
            ? 'Terima kasih. Denda keterlambatan mohon dilunasi kepada petugas laboratorium.'
            : 'Terima kasih telah mengembalikan alat laboratorium tepat waktu.'}
        </p>
        <p className="mt-1 text-center text-[10px] text-slate-400">
          Struk ini dibuat otomatis oleh sistem Peminjaman Alat Lab RPL.
        </p>
      </div>
    </div>
  );
}
