import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from 'react';
import type { PublicProduct } from '../../shared/types';
import { api } from './api';
import { displayProduct } from './discovery';
import { takeInitialCatalog } from './initialData';

// One copy of the published catalog for every page, so moving between Home, Browse, a room and a find never
// waits for finds that were already loaded. The Worker embeds it in the first page; the API refreshes it.

interface CatalogState { products: PublicProduct[] | null; error: string }

const STALE_MS = 60_000;
let state: CatalogState | null = null;
let loadedAt = 0;
let loading: Promise<void> | null = null;
const listeners = new Set<() => void>();

function read(): CatalogState {
  if (!state) {
    const embedded = takeInitialCatalog();
    if (embedded) loadedAt = Date.now();
    state = { products: embedded?.map(displayProduct) ?? null, error: '' };
  }
  return state;
}

function set(next: CatalogState) {
  state = next;
  listeners.forEach(notify => notify());
}

function load(): Promise<void> {
  return loading ??= api.products()
    .then(list => { loadedAt = Date.now(); set({ products: list.map(displayProduct), error: '' }); })
    // A failed refresh keeps the finds already on screen.
    .catch(e => { if (!read().products) set({ products: null, error: e instanceof Error ? e.message : 'Could not load products.' }); })
    .finally(() => { loading = null; });
}

const subscribe = (notify: () => void) => {
  listeners.add(notify);
  return () => { listeners.delete(notify); };
};

/** The published finds with display copy. `enabled: false` only reads what another page already loaded. */
export function useCatalog({ enabled = true } = {}) {
  const { products, error } = useSyncExternalStore(subscribe, read, read);
  useEffect(() => {
    if (enabled && (!read().products || Date.now() - loadedAt > STALE_MS)) void load();
  }, [enabled]);
  const retry = useCallback(() => { set({ ...read(), error: '' }); void load(); }, []);
  return { products, error, retry };
}

/** A partial grid must never satisfy a global search, a saved list or a shared link. */
export function useBrowseCatalog(paged: boolean) {
  const full = useCatalog({ enabled: !paged || Boolean(read().products) });
  const [grid, setGrid] = useState<PublicProduct[] | null>(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const page = useRef(1);
  const pending = useRef(false);
  const [more, setMore] = useState(true);
  const next = useCallback(async () => {
    if (pending.current) return;
    pending.current = true;
    setBusy(true);
    setError('');
    try {
      const batch = await api.browsePage(page.current);
      const incoming = batch.rows.map(displayProduct);
      setGrid(old => {
        const unique = new Map((old ?? []).map(p => [p.id, p]));
        for (const p of incoming) unique.set(p.id, p);
        return [...unique.values()];
      });
      if (page.current === 1 && !batch.more && !read().products) {
        loadedAt = Date.now();
        set({ products: incoming, error: '' });
      }
      page.current++;
      setMore(batch.more);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not load products.');
    } finally {
      pending.current = false;
      setBusy(false);
    }
  }, []);
  const remote = paged && !full.products;
  useEffect(() => { if (remote && !grid) void next(); }, [remote, grid, next]);
  return remote ? { products: grid, error, retry: next, remote, more, busy, next }
    : { ...full, remote, more: false, busy: false, next };
}
