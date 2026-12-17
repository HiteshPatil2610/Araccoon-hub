import { useState } from 'react';

export function usePagination<T>(items: readonly T[], size: number, filterKey: string) {
  const [position, setPosition] = useState({ filterKey, page: 1 });
  const pages = Math.max(1, Math.ceil(items.length / size));
  const page = position.filterKey === filterKey ? Math.min(position.page, pages) : 1;
  if (position.filterKey !== filterKey || position.page !== page) setPosition({ filterKey, page });
  return {
    items: items.slice((page - 1) * size, page * size),
    page, pages,
    go: (next: number) => setPosition({ filterKey, page: next }),
  };
}

export function Pagination({ page, pages, onChange }: {
  page: number; pages: number; onChange: (next: number) => void;
}) {
  if (pages <= 1) return null;
  return (
    <nav aria-label="Product pages" className="flex flex-wrap items-center justify-center gap-3 my-6">
      <button type="button" className="btn btn-ghost min-h-11" disabled={page === 1} onClick={() => onChange(page - 1)}>Previous</button>
      <span aria-live="polite" className="text-sm font-bold">Page {page} of {pages}</span>
      <button type="button" className="btn btn-primary min-h-11" disabled={page === pages} onClick={() => onChange(page + 1)}>Next</button>
    </nav>
  );
}
