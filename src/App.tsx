import { useDeferredValue, useMemo, useRef, useState } from 'react';
import { Filters } from './components/Filters';
import { Message } from './components/Message';
import { Pagination } from './components/Pagination';
import { ResultRow } from './components/ResultRow';
import { applyFilters, NO_FILTERS, PAGE_SIZE } from './lib/view';
import { parseQuery } from './search/query';
import { search, type SearchIndex } from './search/search';
import { useCompanies } from './useCompanies';

export default function App() {
  const { state, retry } = useCompanies();
  return (
    <>
      <header className="border-b border-line bg-white">
        <nav className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3">
          <a href={import.meta.env.BASE_URL} className="flex items-center gap-3">
            <span className="text-2xl font-bold tracking-tight text-brand">FILESURE</span>
            <span className="border-l border-line pl-3 font-medium max-sm:hidden">Company search</span>
          </a>
          <a href="https://www.filesure.in" className="rounded-md bg-brand px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-brand-dark">filesure.in ↗</a>
        </nav>
      </header>
      {state.status === 'ready' ? (
        <SearchPage index={state.index} />
      ) : (
        <main className="mx-auto max-w-6xl px-4 py-10">
          {state.status === 'loading' ? (
            <p role="status">Loading company records…</p>
          ) : (
            <div role="alert">
              <Message title="Company records could not be loaded">
                <p>Check your connection and try again.</p>
                <p className="mt-1 text-sm break-words">{state.error}</p>
                <button onClick={retry} className="mt-4 rounded-md bg-brand px-5 py-2 font-semibold text-white">Try again</button>
              </Message>
            </div>
          )}
        </main>
      )}
      <footer className="mt-16 bg-night px-4 py-12 text-white">
        <div className="mx-auto flex max-w-6xl flex-col gap-8 sm:flex-row sm:justify-between">
          <div>
            <p className="text-2xl font-bold tracking-tight text-brand">FILESURE</p>
            <p className="mt-2 text-sm text-white/80">Instant access to business intelligence</p>
          </div>
          <div>
            <p className="inline-block border-b border-brand pb-2 text-xs font-bold tracking-wider">FILESURE</p>
            <ul className="mt-3 space-y-2 text-sm text-white/80">
              {[['filesure.in', 'https://www.filesure.in'], ['About', 'https://www.filesure.in/about'], ['Meet our team', 'https://www.filesure.in/team'], ['Terms', 'https://www.filesure.in/terms-and-conditions']].map(([label, href]) => (
                <li key={href}><a href={href} className="transition-colors hover:text-brand">{label}</a></li>
              ))}
            </ul>
          </div>
        </div>
      </footer>
    </>
  );
}

function SearchPage({ index }: { index: SearchIndex }) {
  const [query, setQuery] = useState('');
  const [filters, setFilters] = useState(NO_FILTERS);
  const [page, setPage] = useState(1);
  const top = useRef<HTMLDivElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const deferred = useDeferredValue(query);

  const { states, statuses, everyone } = useMemo(() => {
    const all = index.entries.map((e) => e.company);
    return {
      states: [...new Set(all.map((c) => c.state))].sort(),
      statuses: [...new Set(all.map((c) => c.status))].sort(),
      everyone: [...all].sort((a, b) => a.name.localeCompare(b.name)).map((company) => ({ company })),
    };
  }, [index]);

  const response = useMemo(() => search(index, deferred), [index, deferred]);
  const found = response.kind === 'empty' ? everyone : response.results;
  const shown = applyFilters<(typeof everyone)[number]>(found, filters);
  const pages = Math.ceil(shown.length / PAGE_SIZE);
  const words = response.kind === 'name' ? parseQuery(deferred, index.vocabulary).words : [];
  const guess = response.results[0]?.matchType;
  const filtered = Boolean(filters.state || filters.status);

  const reset = () => {
    setQuery('');
    setFilters(NO_FILTERS);
    setPage(1);
    input.current?.focus();
  };

  return (
    <>
      <div className="border-b border-line bg-linear-to-b from-white to-brand/15">
        <div className="mx-auto max-w-3xl px-4 py-10 text-center sm:py-14">
          <dl className="mb-6 inline-flex divide-x divide-line rounded-full border border-line bg-white text-sm">
            {[[everyone.length, 'companies'], [states.length, 'states']].map(([value, label]) => (
              <div key={label} className="flex gap-1.5 px-5 py-2"><dt className="order-2 text-muted">{label}</dt><dd className="font-bold">{value}</dd></div>
            ))}
          </dl>
          <p className="mb-4 text-sm font-semibold tracking-wide text-eyebrow">COMPANY SEARCH</p>
          <h1 className="text-3xl font-bold tracking-tight text-ink sm:text-5xl">
            Find any company on record. <em className="block font-serif font-medium text-brand-dark">Check it with confidence.</em>
          </h1>
          <p className="mx-auto mt-4 max-w-xl leading-relaxed text-muted">
            Look up a company by its current name, a previous name or its CIN. Partial names and small spelling mistakes are fine.
          </p>
          <div className="relative mt-8">
            <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="pointer-events-none absolute top-1/2 left-5 size-5 -translate-y-1/2 text-ink">
              <circle cx="11" cy="11" r="7" /><path d="m20 20-4-4" />
            </svg>
            <input
            ref={input}
            type="search"
            aria-label="Company name or CIN"
            placeholder="Company name or CIN"
            value={query}
            onChange={(e) => { setQuery(e.target.value); setPage(1); }}
            className="w-full rounded-xl border border-line bg-white py-4 pr-5 pl-13 text-lg shadow-xl shadow-brand/15 outline-none transition focus:border-brand focus:ring-4 focus:ring-brand/30"
            />
          </div>
          <div className="mt-4 flex flex-wrap items-center justify-center gap-2 text-sm text-muted">
            Try
            {['Manthan Logistics', 'harborly electricals', 'U16488TG19'].map((example) => (
              <button key={example} onClick={() => { setQuery(example); setPage(1); }} className="rounded-full border border-line bg-white px-3 py-1 font-medium text-ink transition hover:-translate-y-0.5 hover:border-brand">
                {example}
              </button>
            ))}
          </div>
        </div>
      </div>

      <main ref={top} className="mx-auto max-w-6xl scroll-mt-4 px-4 py-8">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <Filters value={filters} states={states} statuses={statuses} onChange={(f) => { setFilters(f); setPage(1); }} />
          <button onClick={reset} disabled={!query && !filtered} className="self-start py-2 font-semibold text-brand-dark hover:underline disabled:opacity-40 disabled:hover:no-underline sm:self-auto">
            Clear search and filters
          </button>
        </div>

        <p role="status" className="mt-8 mb-3 text-lg font-semibold text-ink">
          {shown.length.toLocaleString('en-IN')} {shown.length === 1 ? 'company' : 'companies'}
          {response.kind === 'empty' && !filtered ? ' on record' : ' matching'}
        </p>
        {shown.length > 0 && (guess === 'cin-suggestion' || guess?.startsWith('fuzzy')) && (
          <p className="mb-3 rounded border border-amber-300 bg-amber-50 px-4 py-2">
            {guess === 'cin-suggestion'
              ? 'No CIN matches exactly what you typed. Showing the closest match.'
              : 'No exact spelling match. Showing close spellings.'}
          </p>
        )}

        {shown.length > 0 ? (
          <ul key={`${deferred}-${page}`} className="animate-rise space-y-3">
            {shown.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE).map(({ company }) => (
              <ResultRow key={company.cin} company={company} words={words} cinQuery={response.kind === 'cin' ? deferred : ''} />
            ))}
          </ul>
        ) : response.kind === 'too-generic' ? (
          <Message title="Add more of the company name">
            Words such as “Private”, “Limited” and “India” appear in too many names. Add a distinctive word.
          </Message>
        ) : found.length > 0 ? (
          <Message title="Your filters hide every match">
            <p>{found.length} {found.length === 1 ? 'company matches' : 'companies match'} without them.</p>
            <button onClick={() => { setFilters(NO_FILTERS); setPage(1); }} className="mt-3 font-semibold text-brand-dark underline">Remove filters</button>
          </Message>
        ) : (
          <Message title="No companies found">
            <button onClick={reset} className="mb-4 rounded-md bg-brand px-5 py-2 font-semibold text-white transition hover:bg-brand-dark">Start a new search</button>
            <br />
            {response.kind === 'cin'
              ? 'Check the CIN, or search by company name instead.'
              : 'Try fewer words, for example only the first word of the name. Leave out city names, or search by CIN.'}
          </Message>
        )}

        <Pagination page={page} pages={pages} onChange={(p) => { setPage(p); top.current?.scrollIntoView(); }} />
      </main>
    </>
  );
}
