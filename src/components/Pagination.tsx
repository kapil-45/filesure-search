export function Pagination({ page, pages, onChange }: { page: number; pages: number; onChange: (p: number) => void }) {
  if (pages < 2) return null;
  const button = 'rounded-md border border-line bg-white px-5 py-2 text-sm font-semibold text-ink transition enabled:hover:border-ink disabled:opacity-40';
  return (
    <nav aria-label="Pagination" className="mt-8 flex items-center justify-between">
      <button className={button} disabled={page === 1} onClick={() => onChange(page - 1)}>Previous</button>
      <span className="text-muted">Page {page} of {pages}</span>
      <button className={button} disabled={page === pages} onClick={() => onChange(page + 1)}>Next</button>
    </nav>
  );
}
