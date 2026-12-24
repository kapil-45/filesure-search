import Papa from 'papaparse';
import type { Company } from './types';

const COLUMNS = [
  'company_number', 'name', 'old_name', 'state',
  'incorporated', 'status', 'paid_up_capital_inr',
] as const;

type Row = Record<(typeof COLUMNS)[number], string>;

/** Parses the CSV text. Throws on bad input instead of silently dropping companies. */
export function parseCompanies(csv: string): Company[] {
  const { data, errors, meta } = Papa.parse<Row>(csv, { header: true, skipEmptyLines: 'greedy' });

  const missing = COLUMNS.filter((c) => !meta.fields?.includes(c));
  if (missing.length) throw new Error(`CSV is missing columns: ${missing.join(', ')}`);
  const [first] = errors;
  if (first) throw new Error(`CSV parse error at data row ${(first.row ?? 0) + 1}: ${first.message}`);

  const seen = new Set<string>();
  return data.map((row, i) => {
    const fail = (why: string): never => {
      throw new Error(`Invalid data row ${i + 1}: ${why}`);
    };
    const cin = row.company_number.trim().toUpperCase();
    const name = row.name.trim();
    const capital = row.paid_up_capital_inr.trim();

    if (!cin) fail('company_number is empty');
    if (!name) fail('name is empty');
    if (seen.has(cin)) fail(`duplicate company_number ${cin}`);
    if (!/^\d+$/.test(capital)) fail(`paid_up_capital_inr is not a number: "${capital}"`);
    seen.add(cin);

    return {
      cin,
      name,
      oldName: row.old_name.trim() || null,
      state: row.state.trim(),
      incorporated: row.incorporated.trim(),
      status: row.status.trim(),
      paidUpCapitalInr: Number(capital),
    };
  });
}
