import { useCallback, useMemo } from 'react';
import { useLocation, useNavigate } from 'react-router';
import type { PublicProduct } from '../../shared/types';
import { findPath } from '../../shared/finds';
import { pickSurprise } from './catalog';
import { indexCatalog } from './discovery';
import { buildVocab, matchFinds, parseQuery } from './querySearch';
import { buildDictionary } from './spellSuggest';
import type { OutboundSource } from './outbound';

const NONE: PublicProduct[] = [];

/** Everything the search prompt and the pet need, for any page that offers search. Searches are read as sentences (querySearch.ts). */
export function useFindSearch(products: PublicProduct[] | null, search: string) {
  const finds = products ?? NONE;
  const rows = useMemo(() => indexCatalog(finds), [finds]);
  const vocab = useMemo(() => buildVocab(finds), [finds]);
  const dictionary = useMemo(() => buildDictionary(vocab, finds), [vocab, finds]);
  const query = useMemo(() => parseQuery(search, vocab), [search, vocab]);
  // Example searches built from the kinds the catalog has, kept only when they find something.
  const examples = useMemo(() => {
    const counts = new Map<string, number>();
    for (const p of finds) if (p.productType) counts.set(p.productType.toLowerCase(), (counts.get(p.productType.toLowerCase()) ?? 0) + 1);
    const types = [...counts.keys()].sort((a, b) => counts.get(b)! - counts.get(a)!);
    const templates = [(t: string) => `${t} under 2k, good brand`, (t: string) => `cheap ${t}`, (t: string) => `premium ${t}`, (t: string) => `${t} under 5k`, (t: string) => `best value ${t}`];
    const candidates = types.flatMap((t, i) => templates.map((make, j) => ({ text: make(t), order: j * 10 + i })))
      .sort((a, b) => a.order - b.order).map(c => c.text);
    const out: string[] = [];
    for (const text of candidates) {
      if (out.length >= 4) break;
      if (matchFinds(rows, parseQuery(text, vocab), vocab).rows.length) out.push(text);
    }
    return out;
  }, [finds, rows, vocab]);
  return { rows, vocab, dictionary, query, examples };
}

// Kept for the whole visit, so "Another one" does not repeat a find until every other one had its turn.
const surprised = new Set<string>();

/** Opens a random find's page. `replace` swaps the open one, so Back still leaves in one step. */
export function useSurprise(pool: readonly PublicProduct[], current: string | null = null) {
  const navigate = useNavigate();
  const { state } = useLocation();
  return useCallback(() => {
    const pick = pickSurprise(pool, surprised, current);
    if (pick) navigate(findPath(pick), { state: { ...(state as { from?: OutboundSource } | null), surprise: true }, replace: current !== null });
  }, [pool, current, navigate, state]);
}
