import { useCallback, useEffect, useSyncExternalStore } from 'react';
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
