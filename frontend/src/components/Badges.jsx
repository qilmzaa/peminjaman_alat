import { KONDISI_LABELS, ROLE_LABELS, STATUS_LABELS } from '../utils/constants';

const STATUS_STYLES = {
  menunggu: 'bg-amber-50 text-amber-700 ring-1 ring-inset ring-amber-200',
  disetujui: 'bg-blue-50 text-blue-700 ring-1 ring-inset ring-blue-200',
  ditolak: 'bg-rose-50 text-rose-700 ring-1 ring-inset ring-rose-200',
  dikembalikan: 'bg-emerald-50 text-emerald-700 ring-1 ring-inset ring-emerald-200',
};

const STATUS_DOTS = {
  menunggu: 'bg-amber-500',
  disetujui: 'bg-blue-500',
  ditolak: 'bg-rose-500',
  dikembalikan: 'bg-emerald-500',
};

const KONDISI_STYLES = {
  baik: 'bg-emerald-50 text-emerald-700 ring-1 ring-inset ring-emerald-200',
  'rusak ringan': 'bg-amber-50 text-amber-700 ring-1 ring-inset ring-amber-200',
  'rusak berat': 'bg-rose-50 text-rose-700 ring-1 ring-inset ring-rose-200',
};

const ROLE_STYLES = {
  admin: 'bg-violet-50 text-violet-700 ring-1 ring-inset ring-violet-200',
  petugas: 'bg-sky-50 text-sky-700 ring-1 ring-inset ring-sky-200',
  peminjam: 'bg-indigo-50 text-indigo-700 ring-1 ring-inset ring-indigo-200',
};

export function StatusBadge({ status }) {
  return (
    <span className={`badge ${STATUS_STYLES[status] || 'bg-slate-100 text-slate-600'}`}>
      <span className={`h-1.5 w-1.5 rounded-full ${STATUS_DOTS[status] || 'bg-slate-400'}`} />
      {STATUS_LABELS[status] || status}
    </span>
  );
}

export function KondisiBadge({ kondisi }) {
  return (
    <span className={`badge ${KONDISI_STYLES[kondisi] || 'bg-slate-100 text-slate-600'}`}>
      {KONDISI_LABELS[kondisi] || kondisi}
    </span>
  );
}

export function RoleBadge({ role }) {
  return <span className={`badge ${ROLE_STYLES[role] || 'bg-slate-100 text-slate-600'}`}>{ROLE_LABELS[role] || role}</span>;
}

export function OverdueBadge({ days }) {
  return (
    <span className="badge bg-rose-100 text-rose-700 ring-1 ring-inset ring-rose-200">
      Terlambat {Number(days || 0)} hari
    </span>
  );
}
