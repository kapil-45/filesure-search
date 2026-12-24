import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { parseCompanies } from '../src/data/parseCompanies';
import { isValidCin } from '../src/search/cin';
import { editDistance } from '../src/search/fuzzy';
import { buildIndex, search } from '../src/search/search';

const companies = parseCompanies(readFileSync('public/companies.csv', 'utf8'));
const index = buildIndex(companies);
const run = (q: string) => search(index, q).results;
const cins = (q: string) => run(q).map((r) => r.company.cin);
/** Independent of the app's normaliser, so it can check it. */
const core = (n: string) =>
  n.toLowerCase().replace(/[^a-z ]/g, ' ').split(/\s+/)
    .filter((w) => w && !['private', 'pvt', 'limited', 'ltd', 'india'].includes(w)).join(' ');
const rowsWithCore = (c: string) =>
  companies.filter((x) => core(x.name) === c || (x.oldName && core(x.oldName) === c));

describe('data loading', () => {
  it('loads every row with typed fields', () => {
    expect(companies).toHaveLength(600);
    expect(companies.filter((c) => c.oldName)).toHaveLength(90);
    expect(companies.every((c) => isValidCin(c.cin))).toBe(true);
    expect(companies[0]).toMatchObject({
      cin: 'U63241UP2023PTC100000', state: 'Uttar Pradesh',
      status: 'Strike Off', paidUpCapitalInr: 14200000, oldName: null,
    });
  });

  it('rejects bad input instead of dropping rows', () => {
    const header = 'company_number,name,old_name,state,incorporated,status,paid_up_capital_inr';
    const row = 'U1,A,,Delhi,2000-01-01,Active,1';
    expect(() => parseCompanies('name\nA')).toThrow(/missing columns/);
    expect(() => parseCompanies(`${header}\n${row}\n${row}`)).toThrow(/duplicate/);
    expect(() => parseCompanies(`${header}\nU1,A`)).toThrow(/row 1/);
  });
});

describe('completeness across the whole dataset', () => {
  it('finds every company by CIN, ranked first', () => {
    for (const c of companies) expect(cins(c.cin)).toEqual([c.cin]);
  });

  it('finds every company by its current and old name', () => {
    for (const c of companies) {
      expect(cins(c.name)).toContain(c.cin);
      expect(run(c.name)[0]!.company.name).toBe(c.name);
      if (c.oldName) expect(cins(c.oldName)).toContain(c.cin);
    }
  });

  it('never misses a similarly named company', () => {
    for (const key of new Set(companies.map((c) => core(c.name)))) {
      const found = new Set(cins(key));
      for (const c of rowsWithCore(key)) expect(found, key).toContain(c.cin);
    }
  });

  it('works with the words in reverse order', () => {
    for (const c of companies) {
      expect(cins(core(c.name).split(' ').reverse().join(' '))).toContain(c.cin);
    }
  });
});

describe('company names', () => {
  it('returns all seven Manthan Logistics companies', () => {
    const results = run('Manthan Logistics');
    expect(results.filter((r) => r.matchedOn === 'name')).toHaveLength(7);
    // The "India" variant is kept, but ranked after the closer names.
    expect(results[6]!.company.name).toBe('Manthan Logistics India Private Limited');
  });

  it('matches partial words in any order', () => {
    expect(cins('logis mant')).toEqual(cins('Manthan Logistics'));
  });

  it.each([
    'PVT LTD', 'private limited', 'limited', 'India', 'm', '(P) Ltd',
  ])('asks for more than "%s"', (q) => {
    expect(search(index, q)).toEqual({ kind: 'too-generic', results: [] });
  });

  it.each([
    'Manthan Logistics Pvt. Ltd.', 'manthan logistics (p) ltd', 'MANTHAN-LOGISTICS',
    'manthanlogistics', 'man than logistics', 'Manthan Logistics Priv', 'Manthan Logistics Pvt Limted',
  ])('handles the formatting of "%s"', (q) => {
    expect(new Set(cins(q))).toEqual(new Set(cins('Manthan Logistics')));
  });

  it('treats "(India)" and "India" the same', () => {
    expect(run('Girnar Infra India Limited')[0]!.matchType).toBe('exact-name');
  });

  it('returns nothing for unrelated text', () => {
    expect(run('Reliance Industries')).toEqual([]);
    expect(run('zzzzzz')).toEqual([]);
  });
});

describe('previous names', () => {
  it('lists the current Harbourly Electricals before the renamed one', () => {
    const results = run('Harbourly Electricals Private Limited');
    expect(results[0]).toMatchObject({ matchType: 'exact-name', company: { cin: 'U78609RJ2019PTC145210' } });
    expect(results.find((r) => r.company.cin === 'U16488TG1997PTC100685')).toMatchObject({
      matchType: 'exact-old-name', matchedOn: 'oldName',
      company: { name: 'Manthan Logistics Private Limited' },
    });
  });

  it('finds a company by a "Pvt Ltd" old name typed in full', () => {
    expect(cins('Everline Foods Private Limited')).toContain('U91543WB1991PTC100411');
  });
});

describe('spelling mistakes', () => {
  it.each([
    ['Manthan Logistcs', 'Manthan Logistics'],
    ['Mnathan Logistics', 'Manthan Logistics'],
    ['Vasundhara Chemicals', 'Vasundhra Chemicals'],
    ['Harborly Electricals', 'Harbourly Electricals'],
    ['Sahyadri Logistics', 'Sahyadriya Logistics'],
    ['blue peak infra', 'Bluepeak Infra'],
    ['lotus field helthcare', 'Lotusfield Healthcare'],
  ])('"%s" finds the same companies as "%s"', (typo, correct) => {
    expect(cins(correct).length).toBeGreaterThan(0);
    expect(new Set(cins(typo))).toEqual(new Set(cins(correct)));
  });

  // Every single-letter deletion and adjacent swap, in every word of 5+ letters.
  it('survives one typo in any word of any company name', () => {
    const failures: string[] = [];
    for (const key of new Set(companies.map((c) => core(c.name)))) {
      const words = key.split(' ');
      const expected = companies.filter((c) => core(c.name) === key);
      words.forEach((word, w) => {
        if (word.length < 5) return;
        for (let i = 0; i < word.length; i++) {
          const variants = [
            word.slice(0, i) + word.slice(i + 1),
            word.slice(0, i) + (word[i + 1] ?? '') + word[i] + word.slice(i + 2),
          ];
          for (const v of variants) {
            const q = words.map((x, j) => (j === w ? v : x)).join(' ');
            const found = new Set(cins(q));
            if (!expected.every((c) => found.has(c.cin))) failures.push(q);
          }
        }
      });
    }
    expect([...new Set(failures)]).toEqual([]);
  }, 120_000);
});

describe('CIN search', () => {
  it.each(['Lotusfield', 'limited', 'uillon agro', 'Udayan'])('treats "%s" as a name, not a CIN', (q) => {
    expect(search(index, q).kind).not.toBe('cin');
  });

  const cin = 'U16488TG1997PTC100685';

  it.each([
    cin.toLowerCase(), 'U16488 TG 1997 PTC 100685', `CIN: ${cin}`,
    'U16488TG1997PTC1OO685', // letter O for zero
  ])('accepts "%s" as exact', (q) => {
    expect(run(q)).toMatchObject([{ matchType: 'cin-exact', company: { cin } }]);
  });

  it.each(['U16488TG', '100685', 'TG1997PTC100685', 'U16488TG1997PTC10068'])('finds partial "%s"', (q) => {
    expect(cins(q)).toContain(cin);
    expect(run(q)[0]!.matchType).toBe('cin-partial');
  });

  it.each([
    'U16488TG1997PTC100686', // wrong digit
    'U16488TG197PTC100685', // missing digit
    'U16488TG1997PTC1006855', // extra digit
    'U16488TG1979PTC100685', // swapped digits
  ])('suggests the right company for "%s"', (q) => {
    expect(run(q)).toMatchObject([{ matchType: 'cin-suggestion', company: { cin } }]);
  });

  it('keeps all CINs far enough apart for suggestions to be unambiguous', () => {
    let min = 99;
    companies.forEach((a, i) => {
      for (const b of companies.slice(i + 1)) min = Math.min(min, editDistance(a.cin, b.cin));
    });
    expect(min).toBeGreaterThanOrEqual(5);
  });

  it.each([
    'U16488TG19', '16488TG', // partial
    'U16488TG1998', 'U16498TG19', // partial with a wrong digit
    'U16488TG1997PTX100', '1997PTC100686', '16488TG1997PTC10068',
  ])('finds only the intended company for "%s"', (q) => {
    expect(cins(q)).toEqual([cin]);
  });

  it('lists every company that really contains a shared fragment', () => {
    const expected = companies.filter((c) => c.cin.includes('TG1997')).map((c) => c.cin);
    expect(new Set(cins('TG1997'))).toEqual(new Set(expected));
  });

  it('finds every company from any leading part of 6+ characters', () => {
    for (const c of companies) {
      for (let n = 6; n <= 21; n++) expect(cins(c.cin.slice(0, n))).toContain(c.cin);
    }
  }, 120_000);

  // One wrong character at every position, in half and full CINs.
  it('tolerates one wrong character without pulling in unrelated companies', () => {
    const missed: string[] = [];
    let most = 0;
    for (const c of companies) {
      for (const length of [11, 21]) {
        const part = c.cin.slice(0, length);
        for (let i = 0; i < length; i++) {
          const wrong = /\d/.test(part[i]!) ? String((Number(part[i]) + 3) % 10) : 'X';
          const q = part.slice(0, i) + wrong + part.slice(i + 1);
          const found = cins(q);
          if (!found.includes(c.cin)) missed.push(q);
          most = Math.max(most, found.length);
        }
      }
    }
    console.log('typo sweep: missed', missed.length, 'max results', most, missed.slice(0, 8));
    expect(missed).toEqual([]);
    expect(most).toBeLessThanOrEqual(3);
  }, 240_000);

  it('returns nothing for an unknown CIN', () => {
    expect(run('U99999MH2020PTC999999')).toEqual([]);
  });
});
