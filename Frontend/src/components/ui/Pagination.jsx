import { HiChevronLeft, HiChevronRight } from 'react-icons/hi';

export default function Pagination({ page, total, limit, onChange, label = 'Paginación' }) {
  const tp = Math.ceil(total / limit);
  if (tp <= 1) return null;

  const pages = [];
  for (let i = Math.max(1, page - 2); i <= Math.min(tp, page + 2); i++) pages.push(i);

  const base = 'grid h-10 min-w-10 place-items-center rounded-control px-3 text-sm font-bold tabular transition-colors duration-short';

  return (
    <nav aria-label={label} className="mt-10 flex items-center justify-center gap-1">
      <button type="button" onClick={() => onChange(page - 1)} disabled={page <= 1} aria-label="Página anterior" className={`${base} hover:bg-paper-2 disabled:opacity-30`}>
        <HiChevronLeft className="h-5 w-5" aria-hidden="true" />
      </button>
      {pages[0] > 1 && <span className="px-1 text-muted" aria-hidden="true">…</span>}
      {pages.map((p) => (
        <button
          type="button"
          key={p}
          onClick={() => onChange(p)}
          aria-current={p === page ? 'page' : undefined}
          aria-label={`Página ${p}`}
          className={`${base} ${p === page ? 'bg-primary text-primary-ink' : 'hover:bg-paper-2'}`}
        >
          {p}
        </button>
      ))}
      {pages[pages.length - 1] < tp && <span className="px-1 text-muted" aria-hidden="true">…</span>}
      <button type="button" onClick={() => onChange(page + 1)} disabled={page >= tp} aria-label="Página siguiente" className={`${base} hover:bg-paper-2 disabled:opacity-30`}>
        <HiChevronRight className="h-5 w-5" aria-hidden="true" />
      </button>
    </nav>
  );
}
