export type LegalForm = 'private' | 'public' | null;

export interface ParsedName {
  /** Meaningful words, without legal suffixes or "India". */
  words: string[];
  hasIndia: boolean;
  form: LegalForm;
  /** Canonical full text for exact matching: "Pvt Ltd" equals "Private Limited". */
  full: string;
}

const CANONICAL: Record<string, string> = { pvt: 'private', ltd: 'limited' };

export function tokenize(text: string): string[] {
  const tokens = text
    .toLowerCase()
    .replace(/&/g, ' and ')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim()
    .split(' ')
    .filter(Boolean)
    .map((t) => CANONICAL[t] ?? t);
  // "(P) Ltd" and "P. Ltd" mean Private Limited.
  return tokens.map((t, i) => (t === 'p' && tokens[i + 1] === 'limited' ? 'private' : t));
}

export function toParsedName(tokens: string[]): ParsedName {
  const isPrivate = tokens.includes('private');
  const isLimited = tokens.includes('limited');
  return {
    words: tokens.filter((t) => t !== 'private' && t !== 'limited' && t !== 'india'),
    hasIndia: tokens.includes('india'),
    form: isPrivate ? 'private' : isLimited ? 'public' : null,
    full: tokens.join(' '),
  };
}

export const parseName = (text: string): ParsedName => toParsedName(tokenize(text));
