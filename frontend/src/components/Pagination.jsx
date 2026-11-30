import { ChevronLeft, ChevronRight } from 'lucide-react';

function buildPages(page, totalPages) {
  const pages = [];
  const start = Math.max(1, page - 2);
  const end = Math.min(totalPages, page + 2);

  if (start > 1) {
    pages.push(1);
    if (start > 2) pages.push('left-ellipsis');
  }
  for (let index = start; index <= end; index += 1) pages.push(index);
  if (end < totalPages) {
    if (end < totalPages - 1) pages.push('right-ellipsis');
    pages.push(totalPages);
  }
  return pages;
}

export default function Pagination({ page, totalPages = 1, total, limit = 10, onPageChange, itemLabel = 'data' }) {
  const safeTotalPages = Math.max(1, Number(totalPages || 1));
  const from = total > 0 ? (page - 1) * limit + 1 : 0;
  const to = Math.min(page * limit, Number(total || 0));
  const pages = buildPages(page, safeTotalPages);

  return (
    <div className="flex flex-col gap-3 border-t border-slate-100 px-4 py-3.5 sm:flex-row sm:items-center sm:justify-between">
      <p className="text-xs font-medium text-slate-500">
        {typeof total === 'number'
          ? `Menampilkan ${from}-${to} dari ${total} ${itemLabel}`
          : `Halaman ${page} dari ${safeTotalPages}`}
      </p>
      <div className="flex items-center gap-1">
        <button
          type="button"
          className="btn btn-secondary btn-sm !px-2.5"
          onClick={() => onPageChange(page - 1)}
          disabled={page <= 1}
          aria-label="Halaman sebelumnya"
        >
          <ChevronLeft size={16} />
        </button>
        {pages.map((item) =>
          typeof item === 'number' ? (
            <button
              key={item}
              type="button"
              onClick={() => onPageChange(item)}
              className={`h-8 min-w-8 rounded-lg px-2 text-xs font-semibold transition ${
                item === page
                  ? 'bg-indigo-600 text-white shadow-sm'
                  : 'text-slate-600 hover:bg-slate-100'
              }`}
            >
              {item}
            </button>
          ) : (
            <span key={item} className="px-1 text-xs text-slate-400">
              ...
            </span>
          )
        )}
        <button
          type="button"
          className="btn btn-secondary btn-sm !px-2.5"
          onClick={() => onPageChange(page + 1)}
          disabled={page >= safeTotalPages}
          aria-label="Halaman berikutnya"
        >
          <ChevronRight size={16} />
        </button>
      </div>
    </div>
  );
}
