import type { Company } from '../data/types';
import { asCinQuery, matchCin, type CinMatchType } from './cin';
import { parseName, type ParsedName } from './normalize';
import { matchWords, parseQuery } from './query';

export type MatchType =
  | CinMatchType
  | 'exact-name'
  | 'exact-old-name'
  | 'name'
  | 'old-name'
  | 'fuzzy-name'
  | 'fuzzy-old-name';

export interface SearchResult {
  company: Company;
  matchType: MatchType;
  matchedOn: 'cin' | 'name' | 'oldName';
  /** Number of typo corrections used (names only). */
  distance: number;
}

export interface SearchResponse {
  kind: 'empty' | 'too-generic' | 'cin' | 'name';
  /** All matches, best first. Never truncated: paginate in the UI. */
  results: SearchResult[];
}

export interface SearchIndex {
  entries: { company: Company; name: ParsedName; oldName: ParsedName | null }[];
  vocabulary: ReadonlySet<string>;
}

/** Best first. The position in this list is the ranking tier. */
const TIERS: MatchType[] = [
  'cin-exact', 'cin-partial', 'cin-suggestion',
  'exact-name', 'exact-old-name',
  'name', 'old-name',
  'fuzzy-name', 'fuzzy-old-name',
];

export function buildIndex(companies: Company[]): SearchIndex {
  const entries = companies.map((company) => ({
    company,
    name: parseName(company.name),
    oldName: company.oldName ? parseName(company.oldName) : null,
  }));
  const vocabulary = new Set(
    entries.flatMap((e) => [...e.name.words, ...(e.oldName?.words ?? [])]),
  );
  return { entries, vocabulary };
}

interface Scored extends SearchResult {
  partial: number;
  /** Disagreements with a typed suffix or "India". */
  penalty: number;
}

function compare(a: Scored, b: Scored): number {
  const active = (s: Scored) => (s.company.status === 'Active' ? 0 : 1);
  return (
    TIERS.indexOf(a.matchType) - TIERS.indexOf(b.matchType) ||
    a.distance - b.distance ||
    a.partial - b.partial ||
    a.penalty - b.penalty ||
    active(a) - active(b) ||
    b.company.incorporated.localeCompare(a.company.incorporated) ||
    a.company.cin.localeCompare(b.company.cin)
  );
}

function scoreName(
  query: ParsedName,
  target: ParsedName,
  field: 'name' | 'oldName',
  company: Company,
  vocabulary: ReadonlySet<string>,
  typed: string,
): Scored | null {
  const old = field === 'oldName';
  const match = matchWords(query.words, target.words, vocabulary);
  if (!match) return null;

  let matchType: MatchType;
  if (query.full === target.full) matchType = old ? 'exact-old-name' : 'exact-name';
  else if (match.distance === 0) matchType = old ? 'old-name' : 'name';
  else matchType = old ? 'fuzzy-old-name' : 'fuzzy-name';

  // "(India)" and "India" both match exactly; the spelling actually typed goes first.
  const sameSpelling = (old ? company.oldName : company.name)?.toLowerCase() === typed;

  const penalty =
    (sameSpelling ? 0 : 1) +
    (query.hasIndia && !target.hasIndia ? 1 : 0) +
    (!query.hasIndia && target.hasIndia ? 1 : 0) +
    (query.form && query.form !== target.form ? 1 : 0);

  return { company, matchType, matchedOn: field, ...match, penalty };
}

const strip = ({ company, matchType, matchedOn, distance }: Scored): SearchResult => ({
  company, matchType, matchedOn, distance,
});

export function search(index: SearchIndex, text: string): SearchResponse {
  if (!text.trim()) return { kind: 'empty', results: [] };

  const cinQuery = asCinQuery(text);
  if (cinQuery) {
    const scored: Scored[] = [];
    for (const { company } of index.entries) {
      const match = matchCin(cinQuery, company.cin);
      if (match) {
        scored.push({ company, matchType: match.type, matchedOn: 'cin', distance: match.distance, partial: 0, penalty: 0 });
      }
    }
    // Real matches beat guesses; among guesses, keep only the closest ones.
    const literal = scored.filter((s) => s.matchType !== 'cin-suggestion');
    const closest = Math.min(...scored.map((s) => s.distance));
    const kept = literal.length ? literal : scored.filter((s) => s.distance === closest);
    return { kind: 'cin', results: kept.sort(compare).map(strip) };
  }

  const query = parseQuery(text, index.vocabulary);
  // Only suffixes, "India" or a single letter: matching would return nearly everything.
  if (query.words.join('').length < 2) return { kind: 'too-generic', results: [] };

  const typed = text.trim().toLowerCase();
  const scored: Scored[] = [];
  for (const { company, name, oldName } of index.entries) {
    const hits = [
      scoreName(query, name, 'name', company, index.vocabulary, typed),
      oldName && scoreName(query, oldName, 'oldName', company, index.vocabulary, typed),
    ].filter((h): h is Scored => Boolean(h));
    const [best] = hits.sort(compare);
    if (best) scored.push(best);
  }
  return { kind: 'name', results: scored.sort(compare).map(strip) };
}
