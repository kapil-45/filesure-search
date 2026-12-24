import type { Company } from '../data/types';
import { formatDate, formatInr, highlightCin, highlightName } from '../lib/view';
import { Highlight } from './Highlight';

const TONE: Record<string, string> = {
  Active: 'border-emerald-300 bg-emerald-50 text-emerald-800',
  'Strike Off': 'border-rose-300 bg-rose-50 text-rose-800',
  'Under Liquidation': 'border-amber-300 bg-amber-50 text-amber-900',
  Amalgamated: 'border-slate-300 bg-slate-100 text-slate-700',
};

export function ResultRow({ company: c, words, cinQuery }: { company: Company; words: string[]; cinQuery: string }) {
  const facts = [
    ['CIN', <Highlight parts={highlightCin(c.cin, cinQuery)} />],
    ['State', c.state],
    ['Incorporated', formatDate(c.incorporated)],
    ['Paid-up capital', formatInr(c.paidUpCapitalInr)],
  ] as const;
  return (
    <li className="group rounded-xl border border-line bg-white p-5 transition duration-200 hover:-translate-y-0.5 hover:border-brand hover:shadow-lg hover:shadow-brand/15 sm:p-6">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <h2 className="text-lg leading-snug font-semibold text-ink transition-colors group-hover:text-brand-dark">
          <Highlight parts={highlightName(c.name, words)} />
        </h2>
        <span className={`rounded-full border px-3 py-0.5 text-xs font-semibold ${TONE[c.status] ?? TONE.Amalgamated}`}>
          {c.status}
        </span>
      </div>
      {c.oldName && (
        <p className="mt-1 text-sm text-muted">
          Formerly known as <span className="font-semibold text-ink"><Highlight parts={highlightName(c.oldName, words)} /></span>
        </p>
      )}
      <dl className="mt-4 grid grid-cols-2 gap-x-6 gap-y-3 border-t border-line pt-4 md:grid-cols-[2fr_1fr_1fr_1fr]">
        {facts.map(([label, value]) => (
          <div key={label} className={label === 'CIN' ? 'col-span-2 md:col-span-1' : ''}>
            <dt className="text-xs text-muted">{label}</dt>
            <dd className="mt-0.5 text-sm font-semibold tabular-nums break-words">{value}</dd>
          </div>
        ))}
      </dl>
    </li>
  );
}
