import { lazy, Suspense, useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { Link, useSearchParams } from 'react-router';
import { ArrowRight, ChevronDown, Dices, LayoutGrid, List, SlidersHorizontal, X } from 'lucide-react';
import type { PublicProduct } from '../../shared/types';
import { TIERS, TIER_LABELS, isTier } from '../../shared/productFacts';
import { ROOMS, ROOM_KEYS, SHELVES, TAGS, isRoom, isShelf, isTag, roomsOf, shelfOf, tagsOf, typePlural, type Shelf } from '../../shared/shelves';
import { SETUP_FOR_SHELF, fillSetup, readySetups, type Setup } from '../../shared/setups';
import { BROWSE_META } from '../../shared/sitePages';
import { findOfTheDay, siteDay } from '../lib/catalog';
import { matchFinds, parseQuery, removeChip } from '../lib/querySearch';
import { usePageMeta } from '../lib/pageMeta';
import { useSiteText } from '../lib/siteText';
import { useCatalog } from '../lib/useCatalog';
import { useFindSearch, useSurprise } from '../lib/useFindSearch';
import { useLayoutMorph } from '../lib/useLayoutMorph';
import { useSettled } from '../lib/useSettled';
import { sampler, shelfList, typesOn } from '../lib/shelfList';
import { CatalogStatus, PublicPage } from '../components/PublicPage';
import { ProductCard } from '../components/ProductCard';
import { SetupPoster, Scene, TypeDrawing } from '../components/Rooms';
import { SearchPrompt } from '../components/SearchPrompt';
import { Scout } from '../components/Scout';

const FilterDialog = lazy(async () => ({ default: (await import('../components/Dialog')).Dialog }));

const SORTS = { curated: 'Our order', recent: 'Recently added', title: 'Name A–Z' };
type Sort = keyof typeof SORTS;
const FILTERS = ['room', 'type', 'tier', 'tag'] as const;
type Filter = typeof FILTERS[number];
const STEP = 24;
/** Below this the catalog is quicker to scan as one grid than as a row per shelf. */
const GROUP_FROM = 12;

const finds = (n: number) => `${n} ${n === 1 ? 'find' : 'finds'}`;
const values = (params: URLSearchParams, key: Filter) => (params.get(key) ?? '').split(',').filter(Boolean);

export function BrowsePage() {
  const { products, error, retry } = useCatalog();
  const text = useSiteText();
  const [params, setParams] = useSearchParams();
  const [search, setSearch] = useState(params.get('q') ?? '');
  const shelfParam = params.get('shelf');
  const shelf = isShelf(shelfParam) ? shelfParam : null;
  // Kept so links from before the shelves still work; there is no control for it any more.
  const category = params.get('category');
  const order = params.get('sort');
  const sort: Sort = order === 'recent' || order === 'title' ? order : 'curated';
  const chosen = useMemo(() => ({
    room: values(params, 'room').filter(isRoom) as string[], type: values(params, 'type'),
    tier: values(params, 'tier').filter(isTier) as string[], tag: values(params, 'tag').filter(isTag) as string[],
  }), [params]);
  const [view, setView] = useState<'grid' | 'list'>('grid');
  const [limit, setLimit] = useState(STEP);
  const bar = useRef<HTMLDivElement>(null);
  const top = useRef<HTMLDivElement>(null);
  useLayoutMorph();

  // The search is kept in the address (?q=) once typing pauses, so reloading, sharing or coming back keeps it.
  const settledSearch = useSettled(search.trim(), 500);
  const urlSearch = params.get('q') ?? '';
  useEffect(() => {
    if (urlSearch === settledSearch) return;
    setParams(old => { const next = new URLSearchParams(old); if (settledSearch) next.set('q', settledSearch); else next.delete('q'); return next; }, { replace: true, preventScrollReset: true });
  }, [settledSearch]); // the field leads; the address follows
  useEffect(() => { if (urlSearch !== settledSearch) setSearch(urlSearch); }, [urlSearch]); // unless a link or Back changed the address

  const { rows, vocab, dictionary, query, examples } = useFindSearch(products, search);
  const facts = useMemo(() => new Map(rows.map(({ product, groups }) => [product.id, { shelf: shelfOf(product), rooms: roomsOf(product) as readonly string[], tags: tagsOf(product) as string[], groups }])), [rows]);
  const has = useCallback((p: PublicProduct, key: Filter, value: string) => {
    const f = facts.get(p.id)!;
    return key === 'room' ? f.rooms.includes(value) : key === 'type' ? p.productType === value : key === 'tier' ? p.tier === value : f.tags.includes(value);
  }, [facts]);
  const passes = useCallback((p: PublicProduct, skip?: Filter) => {
    const f = facts.get(p.id)!;
    return (!shelf || f.shelf === shelf) && (!category || category === 'All' || f.groups.includes(category) || p.category.toLowerCase() === category.toLowerCase())
      && FILTERS.every(k => k === skip || !chosen[k].length || chosen[k].some(v => has(p, k, v)));
  }, [facts, shelf, category, chosen, has]);

  const day = useMemo(() => siteDay(), []);
  const daily = useMemo(() => findOfTheDay(products ?? [], day), [products, day]);
  const picked = FILTERS.reduce((n, k) => n + chosen[k].length, 0);
  const filtered = Boolean(search.trim() || picked || category);
  const matched = useMemo(() => (search.trim() ? matchFinds(rows, query, vocab) : { rows, unpriced: 0 }), [rows, query, vocab, search]);
  const { visible, unpriced } = useMemo(() => {
    const list = matched.rows.map(r => r.product).filter(p => passes(p));
    if (sort === 'recent') list.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
    else if (sort === 'title') list.sort((a, b) => a.title.localeCompare(b.title));
    else if (!filtered && !shelf && daily) {
      const i = list.indexOf(daily);
      if (i > 0) list.unshift(...list.splice(i, 1));
    }
    return { visible: list, unpriced: matched.unpriced };
  }, [matched, passes, sort, filtered, shelf, daily]);
  // When a sentence matches nothing, say what dropping each understood part would show.
  const loosen = useMemo(() => {
    if (visible.length || query.chips.length < 2) return [];
    return query.chips.map(chip => {
      const next = removeChip(search, chip);
      return { chip, text: next, count: matchFinds(rows, parseQuery(next, vocab), vocab).rows.filter(r => passes(r.product)).length };
    }).filter(option => option.count > 0);
  }, [visible.length, query, search, rows, vocab, passes]);

  const shelves = useMemo(() => shelfList(products ?? []), [products]);
  const ready = useMemo(() => readySetups(products ?? []), [products]);
  const surprise = useSurprise(visible.length ? visible : products ?? []);
  const announced = useSettled(error ? 'Catalog unavailable' : products ? finds(visible.length) : '', 600);
  const filterKey = `${shelf}|${params.get('room')}|${params.get('type')}|${params.get('tier')}|${params.get('tag')}|${settledSearch}|${sort}`;
  useEffect(() => { setLimit(STEP); }, [filterKey]);

  const place = chosen.room.length === 1 && !shelf && isRoom(chosen.room[0]) ? ROOMS[chosen.room[0]] : null;
  const type = chosen.type.length === 1 ? chosen.type[0]! : null;
  const title = type ? typePlural(type) : shelf ? SHELVES[shelf].name : place ? place.name : category && category !== 'All' ? category : 'All finds';
  const line = type ? '' : shelf ? SHELVES[shelf].line : place ? place.line : '';
  usePageMeta(title === 'All finds' ? BROWSE_META.title : `${title} — Raccoon Hub`, BROWSE_META.description);

  /** Changing shelf or filter far down the list brings the first result back under the bar. */
  const toTop = () => requestAnimationFrame(() => {
    const y = (bar.current?.getBoundingClientRect().bottom ?? 0) + 8, at = top.current?.getBoundingClientRect().top ?? y;
    if (at < y - 4) window.scrollBy({ top: at - y, behavior: 'instant' });
  });
  const update = (change: (next: URLSearchParams) => void) => { setParams(old => { const next = new URLSearchParams(old); change(next); return next; }, { replace: true, preventScrollReset: true }); toTop(); };
  const openShelf = (key: Shelf | null) => update(next => {
    for (const k of [...FILTERS, 'category']) next.delete(k);
    if (key) next.set('shelf', key); else next.delete('shelf');
  });
  const toggle = (key: Filter, value: string) => update(next => {
    const list = chosen[key].includes(value) ? chosen[key].filter(v => v !== value) : [...chosen[key], value];
    if (list.length) next.set(key, list.join(',')); else next.delete(key);
  });
  const clear = (everything = false) => {
    setSearch('');
    update(next => { for (const k of [...FILTERS, 'category', 'q', ...(everything ? ['shelf'] : [])]) next.delete(k); });
  };

  // "All" offers rooms and levels; an open shelf offers its own kinds, levels and what they are good for.
  const onShelf = shelves.find(s => s.key === shelf)?.finds ?? products ?? [];
  const groups: { key: Filter; label: string; options: [string, string][] }[] = [
    { key: 'room' as const, label: 'Room', options: shelf ? chosen.room.map(r => [r, isRoom(r) ? ROOMS[r].name : r] as [string, string]) : ROOM_KEYS.map(r => [r, ROOMS[r].name] as [string, string]) },
    { key: 'type' as const, label: 'Kind', options: (shelf ? typesOn(onShelf) : chosen.type).map(t => [t, typePlural(t)] as [string, string]) },
    { key: 'tier' as const, label: 'Level', options: TIERS.map(t => [t, t === 'value' ? 'Value' : TIER_LABELS[t]] as [string, string]) },
    { key: 'tag' as const, label: 'Good for', options: (shelf ? TAGS : chosen.tag).map(t => [t, t] as [string, string]) },
  ].map(g => ({ ...g, options: g.options.filter(([v]) => chosen[g.key].includes(v) || onShelf.some(p => has(p, g.key, v))) }))
    // One lone option narrows nothing.
    .filter(g => g.options.length > 1 || chosen[g.key].length);
  const chips = groups.map(g => (
    <div key={g.key} className="filter-set" role="group" aria-label={g.label}>
      <span className="card-eyebrow">{g.label}</span>
      {g.options.map(([value, label]) => {
        const on = chosen[g.key].includes(value);
        const n = matched.rows.filter(r => passes(r.product, g.key) && has(r.product, g.key, value)).length;
        return (
          <button key={value} type="button" className={`chip-btn ${g.key === 'type' ? 'chip-btn--drawn' : ''}`} aria-pressed={on} disabled={!n && !on} onClick={() => toggle(g.key, value)}>
            {g.key === 'type' && <span className="chip-btn__art"><TypeDrawing type={value} /></span>}{label}<small>{n}</small>
          </button>
        );
      })}
    </div>
  ));

  const grouped = !shelf && !search.trim() && !category && sort === 'curated' && visible.length >= GROUP_FROM;
  const capped = grouped && !filtered;
  const card = (p: PublicProduct) => <ProductCard key={p.id} product={p} daily={!filtered && !shelf && daily?.id === p.id} />;
  const setupFor = (key: Shelf) => ready.find(s => s.id === SETUP_FOR_SHELF[key]);

  return (
    <PublicPage>
      <header className="browse-top">
        <h1>{title}<span className="text-red">.</span><small aria-hidden="true">[{products ? String(visible.length).padStart(2, '0') : '…'}]</small></h1>
        {line && <p>{line}</p>}
        <span className="sr-only" aria-live="polite">{announced}</span>
        {visible.length > 1 && <button type="button" className="text-link" onClick={surprise}><Dices className="text-red" size={20} aria-hidden="true" /> Surprise me</button>}
      </header>
      <SearchPrompt value={search} onChange={setSearch} dictionary={dictionary} examples={examples} onSubmit={() => {
        if (matchMedia('(pointer: coarse)').matches) (document.activeElement as HTMLElement | null)?.blur();
        bar.current?.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth', block: 'start' });
      }} />

      {!!products?.length && (
        <>
          <div ref={bar} className="shelf-bar">
            <ShelfTabs shelf={shelf} total={products.length} shelves={shelves.map(s => ({ key: s.key, count: s.finds.length }))} onOpen={openShelf} />
            <div className="shelf-bar__tools">
              <Filters count={visible.length} picked={picked} onClear={() => clear()}>{chips}</Filters>
              <label className="browse-sort browse-sort--always">
                {SORTS[sort]} <ChevronDown size={15} aria-hidden="true" />
                <select aria-label="Sort" value={sort} onChange={e => update(next => { if (e.target.value === 'curated') next.delete('sort'); else next.set('sort', e.target.value); })}>
                  {Object.entries(SORTS).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
                </select>
              </label>
              <div className="view-switch" role="group" aria-label="Layout">
                <button type="button" aria-pressed={view === 'grid'} aria-label="Grid" onClick={() => setView('grid')}><LayoutGrid size={18} /></button>
                <button type="button" aria-pressed={view === 'list'} aria-label="List" onClick={() => setView('list')}><List size={18} /></button>
              </div>
            </div>
          </div>
          <div className="filter-row">
            {chips}
            {(picked > 0 || category) && <button type="button" className="text-link" onClick={() => clear()}>Clear</button>}
          </div>
          <SearchReading query={query} search={search} setSearch={setSearch} unpriced={visible.length ? unpriced : 0} />
        </>
      )}
      <div ref={top} />
      <CatalogStatus products={products} error={error} retry={retry} empty={text.emptyCatalog} />

      {!!products?.length && (
        <section id="finds" data-morph-root aria-label={title} className={view === 'list' ? 'is-list' : undefined}>
          {!visible.length ? (
            <div className="nothing">
              <img src="/art/video-concept/raccoon-picks-box-720.webp" alt="" width={604} height={720} decoding="async" draggable={false} />
              <h2>{query.chips.length ? 'Nothing dug up for all of that' : search.trim() ? `No finds for “${search.trim()}”` : 'Nothing in this box'}</h2>
              {loosen.length > 0 ? <>
                <p>Drop one part of your search:</p>
                <ul className="chip-row justify-center">
                  {loosen.map(({ chip, text: next, count }) => <li key={chip.id}><button type="button" className="chip-btn" onClick={() => setSearch(next)}>Without {chip.label.toLowerCase()}: {finds(count)}</button></li>)}
                </ul>
              </> : <p>Try another search, or remove a filter.</p>}
              {unpriced > 0 && <p>{unpriced} matching {unpriced === 1 ? 'find has' : 'finds have'} no price yet, so {unpriced === 1 ? 'it is' : 'they are'} left out of price searches.</p>}
              <button type="button" className="btn btn-primary" onClick={() => clear(true)}>Show all finds</button>
            </div>
          ) : grouped ? (
            shelfList(visible).map(({ key, finds: list }) => {
              const setup = capped && list.length < 4 ? setupFor(key) : undefined;
              return (
                <section key={key} className="shelf-group" aria-labelledby={`shelf-${key}`}>
                  <div className="section-head">
                    <div><h2 id={`shelf-${key}`}>{SHELVES[key].name}</h2><p>{SHELVES[key].line}</p></div>
                    {capped && <button type="button" className="text-link" onClick={() => openShelf(key)}>{list.length > 4 ? `All ${list.length}` : 'Open shelf'} <ArrowRight size={16} aria-hidden="true" /></button>}
                  </div>
                  <div className="find-grid">
                    {(capped ? sampler(list, 4) : list).map(card)}
                    {setup && <SetupPoster setup={setup} places={fillSetup(setup, products)} eyebrow="In a room" className="poster--card" />}
                  </div>
                </section>
              );
            })
          ) : (
            <>
              <div className="find-grid shelf-group">{visible.slice(0, limit).map(card)}</div>
              {visible.length > STEP && (
                <div className="show-more">
                  <span>Showing {Math.min(limit, visible.length)} of {visible.length}</span>
                  <span className="show-more__track" aria-hidden="true"><i style={{ transform: `scaleX(${Math.min(1, limit / visible.length)})` }} /></span>
                  {limit < visible.length && <button type="button" className="btn" onClick={() => {
                    const next = limit;
                    setLimit(limit + STEP);
                    requestAnimationFrame(() => document.querySelectorAll<HTMLElement>('#finds .product-card__link')[next]?.focus({ preventScroll: true }));
                  }}>Show more</button>}
                </div>
              )}
            </>
          )}
          {shelf && !filtered && setupFor(shelf) && <SetupPromo setup={setupFor(shelf)!} products={products} />}
        </section>
      )}
      <Scout search={search} onSearch={setSearch} results={visible} categories={shelves.slice(0, 5).map(s => SHELVES[s.key].name)}
        onCategory={name => { const s = shelves.find(x => SHELVES[x.key].name === name); if (s) { setSearch(''); openShelf(s.key); } else clear(true); }}
        onShow={() => bar.current?.scrollIntoView({ block: 'start' })} onSurprise={surprise}
        corrections={query.corrections} alternatives={loosen} unpriced={unpriced}
        loading={!products} error={!!error} onRetry={retry} filtered={filtered || Boolean(shelf)} />
    </PublicPage>
  );
}

/** Every shelf on one line that stays on screen, desk aisle first. */
function ShelfTabs({ shelf, shelves, total, onOpen }: { shelf: Shelf | null; shelves: { key: Shelf; count: number }[]; total: number; onOpen: (key: Shelf | null) => void }) {
  const row = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = row.current, on = el?.querySelector<HTMLElement>('[aria-pressed="true"]');
    if (el && on && el.scrollWidth > el.clientWidth) el.scrollTo({ left: on.offsetLeft - el.offsetLeft - 60, behavior: 'instant' });
  }, [shelf]);
  const split = shelves.findIndex(s => SHELVES[s.key].aisle === 'home');
  return (
    <div ref={row} className="shelf-bar__tabs" role="group" aria-label="Shelves">
      <button type="button" aria-pressed={!shelf} onClick={() => onOpen(null)}>All<small>{total}</small></button>
      {shelves.map((s, i) => (
        <button key={s.key} type="button" aria-pressed={shelf === s.key} className={i === split && i > 0 ? 'is-first-home' : undefined} onClick={() => onOpen(s.key)}>{SHELVES[s.key].name}<small>{s.count}</small></button>
      ))}
    </div>
  );
}

/** Phones and small tablets: the same filters in a sheet. */
function Filters({ children, count, picked, onClear }: { children: ReactNode; count: number; picked: number; onClear: () => void }) {
  // Keep the lazy dialog mounted after its first use so the sheet can exit and restore focus.
  const [open, setOpen] = useState<boolean | null>(null);
  return (
    <>
      <button type="button" className="chip-btn filters-btn" aria-haspopup="dialog" onClick={() => setOpen(true)}><SlidersHorizontal size={16} aria-hidden="true" /> Filters{picked > 0 && <small>{picked}</small>}</button>
      {/* Out of the sticky bar, whose layer would keep the sheet underneath the header. */}
      {open !== null && createPortal(
        <Suspense fallback={null}>
          <FilterDialog title="Filters" animated open={open} onClose={() => setOpen(false)}>
            <div className="filter-sheet">{children}</div>
            <div className="filter-sheet__foot">
              <button type="button" className="btn" disabled={!picked} onClick={onClear}>Clear</button>
              <button type="button" className="btn btn-primary" onClick={() => setOpen(false)}>Show {finds(count)}</button>
            </div>
          </FilterDialog>
        </Suspense>, document.body)}
    </>
  );
}

/** How the search sentence was read: each understood part can be removed. */
function SearchReading({ query, search, setSearch, unpriced }: { query: ReturnType<typeof parseQuery>; search: string; setSearch: (q: string) => void; unpriced: number }) {
  if (!search.trim()) return null;
  return (
    <div className="reading">
      <ul className="chip-row" aria-label="What your search asked for">
        {query.chips.map(chip => (
          <li key={chip.id}><button type="button" className="chip-btn search-chip" aria-label={`Remove from search: ${chip.label}`} onClick={() => setSearch(removeChip(search, chip))}>{chip.label}<X size={14} aria-hidden="true" /></button></li>
        ))}
        {query.words.length > 0 && <li className="self-center text-muted-fg">{query.chips.length > 0 && '+ '}“{query.words.join(' ')}”</li>}
        <li><button type="button" className="text-link" onClick={() => setSearch('')}>Clear search</button></li>
      </ul>
      {query.corrections.length > 0 && <p>Read {query.corrections.map((c, i) => <span key={i}>{i > 0 && ', '}“{c.from}” as <b>{c.to}</b></span>)}.</p>}
      {(query.priceMax !== null || query.priceMin !== null) && (
        <p>Only price bands fully within your budget are included. Check Amazon for today’s price.
          {unpriced > 0 && ` ${unpriced} ${unpriced === 1 ? 'find has' : 'finds have'} no price yet and ${unpriced === 1 ? 'is' : 'are'} not shown.`}</p>
      )}
    </div>
  );
}

function SetupPromo({ setup, products }: { setup: Setup; products: readonly PublicProduct[] }) {
  return (
    <aside className="promo" aria-label="Themed setup">
      <div className="room-picture"><Scene setup={setup} places={fillSetup(setup, products)} /></div>
      <div>
        <p className="card-eyebrow">Themed setup</p>
        <h2>{setup.title}</h2>
        <p>{setup.line}</p>
        <Link to={`/setups/${setup.id}`} className="btn btn-sun">See the room</Link>
      </div>
    </aside>
  );
}
