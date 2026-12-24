import { allowedEdits, editDistance } from './fuzzy';
import { tokenize, toParsedName, type ParsedName } from './normalize';

const SOFT_WORDS = ['private', 'limited', 'india'];

/**
 * Cleans up what the user typed, using the words that occur in company names:
 * joins split words ("blue peak"), splits glued ones ("manthanlogistics"),
 * and recognises half-typed or misspelt suffixes ("priv", "limted").
 */
export function parseQuery(text: string, vocabulary: ReadonlySet<string>): ParsedName {
  const words = [...vocabulary];
  const isKnown = (t: string) => words.some((w) => w.startsWith(t));

  const joined: string[] = [];
  const tokens = tokenize(text);
  for (let i = 0; i < tokens.length; i++) {
    const a = tokens[i]!;
    const b = tokens[i + 1];
    if (b && (vocabulary.has(a + b) || (isKnown(a + b) && !isKnown(b)))) {
      joined.push(a + b);
      i++;
    } else {
      joined.push(a);
    }
  }

  const split = joined.flatMap((t) => {
    if (isKnown(t) || SOFT_WORDS.includes(t)) return [t];
    for (let i = 3; i <= t.length - 3; i++) {
      const head = t.slice(0, i);
      const tail = t.slice(i);
      if (vocabulary.has(head) && (vocabulary.has(tail) || SOFT_WORDS.includes(tail))) {
        return [head, tail];
      }
    }
    return [t];
  });

  const suffixed = split.map((t, i) => {
    if (SOFT_WORDS.includes(t) || isKnown(t)) return t;
    const halfTyped = i === split.length - 1 && split.length > 1 && t.length >= 2;
    const match = SOFT_WORDS.find(
      (s) => (halfTyped && s.startsWith(t)) || (t.length >= 4 && editDistance(t, s) <= 1),
    );
    return match ?? t;
  });

  return toParsedName(suffixed);
}

export interface WordMatch {
  /** Total typo edits. 0 means every word matched exactly or as a prefix. */
  distance: number;
  /** How many query words were only partially typed. */
  partial: number;
}

/**
 * Every query word must match a different name word, in any order.
 * Returns the cheapest assignment, or null if some word has no match.
 */
export function matchWords(
  query: string[],
  name: string[],
  vocabulary: ReadonlySet<string>,
): WordMatch | null {
  if (!query.length) return null;
  let best: WordMatch | null = null;
  const used = new Set<number>();

  const visit = (q: number, distance: number, partial: number) => {
    if (q === query.length) {
      if (!best || distance < best.distance || (distance === best.distance && partial < best.partial)) {
        best = { distance, partial };
      }
      return;
    }
    const typed = query[q]!;
    // A word that is correct (or a correct beginning) is never "corrected" into another one.
    const known = [...vocabulary].some((w) => w.startsWith(typed));
    name.forEach((word, i) => {
      if (used.has(i)) return;
      let cost: number;
      let isPartial = 0;
      if (word === typed) cost = 0;
      else if (word.startsWith(typed) && (typed.length >= 2 || query.length > 1)) {
        cost = 0;
        isPartial = 1;
      } else if (known) return;
      else {
        cost = editDistance(typed, word);
        // Also allow one typo inside a half-typed longer word, e.g. "logst".
        if (cost > allowedEdits(typed)) {
          if (typed.length < 5 || editDistance(typed, word.slice(0, typed.length)) > 1) return;
          cost = 1;
          isPartial = 1;
        }
      }
      used.add(i);
      visit(q + 1, distance + cost, partial + isPartial);
      used.delete(i);
    });
  };

  visit(0, 0, 0);
  return best;
}
