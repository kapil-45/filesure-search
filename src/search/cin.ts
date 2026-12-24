
const CIN_PATTERN = /^[LU]\d{5}[A-Z]{2}\d{4}[A-Z]{3}\d{6}$/;
/** Positions (0-based) that must be digits in a 21-character CIN. */
const DIGIT_POSITIONS = new Set([1, 2, 3, 4, 5, 8, 9, 10, 11, 15, 16, 17, 18, 19, 20]);
const TO_DIGIT: Record<string, string> = { O: '0', I: '1' };
const TO_LETTER: Record<string, string> = { '0': 'O', '1': 'I' };

export type CinMatchType = 'cin-exact' | 'cin-partial' | 'cin-suggestion';

const compact = (text: string) =>
  text.toUpperCase().replace(/^\s*CIN\b/, '').replace(/[^A-Z0-9]/g, '');

/** Fixes O/0 and I/1 mix-ups where the CIN layout says which one is meant. */
function repairConfusables(cin: string): string {
  if (cin.length !== 21) return cin;
  return [...cin]
    .map((c, i) => (i === 0 ? c : (DIGIT_POSITIONS.has(i) ? TO_DIGIT[c] : TO_LETTER[c]) ?? c))
    .join('');
}

/** Returns the cleaned identifier if the query looks like a CIN or part of one, else null. */
export function asCinQuery(text: string): string | null {
  const value = compact(text);
  const digits = value.replace(/\D/g, '').length;
  // Company names contain no digits, so four or more digits means a CIN fragment.
  const looksLikeCin = digits >= 4 || (/^[LU][0-9OI]/.test(value) && digits > 0);
  return looksLikeCin ? value : null;
}

/** Short fragments must be exact: with a typo they would match unrelated companies. */
const allowedCinEdits = (length: number) => (length < 8 ? 0 : length < 14 ? 1 : 2);

/**
 * Fewest edits that turn the query into some stretch of the CIN.
 * A query starting with L or U is compared from the start of the CIN.
 */
function fragmentDistance(query: string, cin: string): number {
  const anchored = /^[LU]/.test(query);
  let twoBack: number[] = [];
  // previous[j]: cost of matching the query so far, ending at CIN position j.
  let previous = Array.from({ length: cin.length + 1 }, (_, j) => (anchored ? j : 0));
  for (let i = 1; i <= query.length; i++) {
    const current = [i];
    for (let j = 1; j <= cin.length; j++) {
      const cost = query[i - 1] === cin[j - 1] ? 0 : 1;
      let best = Math.min(previous[j]! + 1, current[j - 1]! + 1, previous[j - 1]! + cost);
      if (i > 1 && j > 1 && query[i - 1] === cin[j - 2] && query[i - 2] === cin[j - 1]) {
        best = Math.min(best, twoBack[j - 2]! + 1);
      }
      current.push(best);
    }
    twoBack = previous;
    previous = current;
  }
  return Math.min(...previous);
}

export interface CinMatch {
  type: CinMatchType;
  /** Number of typos corrected. */
  distance: number;
}

export function matchCin(query: string, cin: string): CinMatch | null {
  const repaired = repairConfusables(query);
  if (repaired === cin) return { type: 'cin-exact', distance: 0 };
  if (/^\d{6}$/.test(query)) return cin.endsWith(query) ? { type: 'cin-partial', distance: 0 } : null;
  if (cin.includes(query)) return { type: 'cin-partial', distance: 0 };
  const allowed = allowedCinEdits(query.length);
  if (!allowed) return null;
  const distance = fragmentDistance(repaired, cin);
  return distance <= allowed ? { type: 'cin-suggestion', distance } : null;
}

export const isValidCin = (value: string) => CIN_PATTERN.test(value);
