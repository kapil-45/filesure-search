import type { Company } from '../data/types';
import { allowedEdits, editDistance } from '../search/fuzzy';
import { tokenize } from '../search/normalize';

export const PAGE_SIZE = 10;
export interface Filters { state: string; status: string }
export const NO_FILTERS: Filters = { state: '', status: '' };

export const applyFilters = <T extends { company: Company }>(items: T[], f: Filters): T[] =>
  items.filter(({ company: c }) => (!f.state || c.state === f.state) && (!f.status || c.status === f.status));

export interface Part { text: string; hit: boolean }

/** Marks typed words (or their close spellings) inside a company name. */
export function highlightName(name: string, words: string[]): Part[] {
  return name.split(/([A-Za-z0-9]+)/).filter(Boolean).flatMap((text) => {
    const word = tokenize(text)[0];
    if (!word) return [{ text, hit: false }];
    const prefix = words.filter((w) => word.startsWith(w)).sort((a, b) => b.length - a.length)[0];
    if (prefix) {
      return [{ text: text.slice(0, prefix.length), hit: true }, { text: text.slice(prefix.length), hit: false }]
        .filter((p) => p.text);
    }
    return [{ text, hit: words.some((w) => editDistance(w, word) <= allowedEdits(w)) }];
  });
}

export function highlightCin(cin: string, query: string): Part[] {
  const q = query.toUpperCase().replace(/^\s*CIN\b/, '').replace(/[^A-Z0-9]/g, '');
  const at = q ? cin.indexOf(q) : -1;
  if (at < 0) return [{ text: cin, hit: false }];
  return [
    { text: cin.slice(0, at), hit: false },
    { text: q, hit: true },
    { text: cin.slice(at + q.length), hit: false },
  ].filter((p) => p.text);
}

export const formatDate = (iso: string) => {
  const date = new Date(`${iso}T00:00:00Z`);
  return Number.isNaN(date.getTime())
    ? iso
    : date.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' });
};
export const formatInr = (n: number) =>
  new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(n);
