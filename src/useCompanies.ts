import { useCallback, useEffect, useState } from 'react';
import { loadCompanies } from './data/loadCompanies';
import { buildIndex, type SearchIndex } from './search/search';

type State = { status: 'loading' } | { status: 'error'; error: string } | { status: 'ready'; index: SearchIndex };

export function useCompanies() {
  const [state, setState] = useState<State>({ status: 'loading' });
  const load = useCallback(() => {
    setState({ status: 'loading' });
    loadCompanies(`${import.meta.env.BASE_URL}companies.csv`)
      .then((companies) => setState({ status: 'ready', index: buildIndex(companies) }))
      .catch((e: unknown) => setState({ status: 'error', error: e instanceof Error ? e.message : String(e) }));
  }, []);
  useEffect(load, [load]);
  return { state, retry: load };
}
