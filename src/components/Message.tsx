import type { ReactNode } from 'react';

export const Message = ({ title, children }: { title: string; children?: ReactNode }) => (
  <div className="animate-rise rounded-xl border border-dashed border-brand bg-white px-6 py-14 text-center">
    <div aria-hidden="true" className="mx-auto mb-4 grid size-12 place-items-center rounded-full bg-tint text-2xl text-ink">⌕</div>
    <h2 className="text-xl font-semibold text-ink">{title}</h2>
    <div className="mx-auto mt-2 max-w-md text-muted">{children}</div>
  </div>
);
