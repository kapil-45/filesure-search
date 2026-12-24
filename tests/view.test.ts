import { describe, expect, it } from 'vitest';
import { formatDate, highlightCin, highlightName } from '../src/lib/view';

const hits = (parts: { text: string; hit: boolean }[]) => parts.filter((p) => p.hit).map((p) => p.text);

describe('display helpers', () => {
  it('highlights partial and misspelt words', () => {
    expect(hits(highlightName('Manthan Logistics Private Limited', ['mant', 'logistcs']))).toEqual(['Mant', 'Logistics']);
  });
  it('highlights a CIN fragment', () => {
    expect(hits(highlightCin('U16488TG1997PTC100685', 'cin: 100685'))).toEqual(['100685']);
  });
  it('formats dates without shifting the day', () => {
    expect(formatDate('1997-10-23')).toMatch(/23 Oct.* 1997/);
  });
});
