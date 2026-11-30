import { Loader2 } from 'lucide-react';

export function Spinner({ size = 18, className = '' }) {
  return <Loader2 size={size} className={`animate-spin ${className}`} />;
}

export function PageLoader({ label = 'Memuat data...' }) {
  return (
    <div className="flex min-h-[55vh] flex-col items-center justify-center gap-3 text-slate-500">
      <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-white shadow-sm">
        <Spinner size={24} className="text-indigo-600" />
      </div>
      <p className="text-sm font-medium">{label}</p>
    </div>
  );
}

export function TableLoader({ colSpan = 6, label = 'Memuat data...' }) {
  return (
    <tr>
      <td colSpan={colSpan} className="px-4 py-12 text-center">
        <div className="flex items-center justify-center gap-2 text-sm text-slate-500">
          <Spinner size={18} className="text-indigo-600" />
          {label}
        </div>
      </td>
    </tr>
  );
}
