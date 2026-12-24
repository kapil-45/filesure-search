import { parseCompanies } from './parseCompanies';
import type { Company } from './types';

export async function loadCompanies(url = '/companies.csv'): Promise<Company[]> {
  const response = await fetch(url);
  if (!response.ok) throw new Error(`Could not load company data (HTTP ${response.status})`);
  return parseCompanies(await response.text());
}
