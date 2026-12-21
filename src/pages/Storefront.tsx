import { Pagination, usePagination } from '../components/Pagination';
import { type ReactNode, lazy, Suspense, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link, useLocation, useMatch, useNavigate, useSearchParams } from 'react-router';
import { displayProduct, indexCatalog } from '../lib/discovery';
import { ChevronDown, ArrowUpDown, Dices, RefreshCw, X } from 'lucide-react';
import { buildVocab, matchFinds, parseQuery, removeChip } from '../lib/querySearch';
import { buildDictionary } from '../lib/spellSuggest';
import { SearchPrompt } from '../components/SearchPrompt';
import { api } from '../lib/api';
import { initialData, takeInitialProducts } from '../lib/initialData';
import { useSiteText } from '../lib/siteText';
import { usePageMeta } from '../lib/pageMeta';
import { findOfTheDay, pickSurprise, siteDay } from '../lib/catalog';
import { useOutbound } from '../lib/outbound';
import { useLayoutMorph } from '../lib/useLayoutMorph';
import { StretchHero } from '../components/StretchHero';
import { Scout } from '../components/Scout';
import { Navbar, Footer, Announcement } from '../components/SiteChrome';
import { ProductCard } from '../components/ProductCard';
import { HeroEntrance } from '../components/cine';
import { type PublicProduct } from '../../shared/types';

import { TIERS, TIER_LABELS, isTier } from '../../shared/productFacts';
import { useToast } from '../components/Toasts';
import { findBySlug, findPath } from '../../shared/finds';
import { collectionPath } from '../../shared/collectionPath';
import type { CollectionSummary } from '../../shared/collections';
import { useHeroPhoneLayout } from '../lib/useHeroPhoneLayout';
import { useSettled } from '../lib/useSettled';

const FilterDialog = lazy(async () => ({ default: (await import('../components/Dialog')).Dialog }));
const ProductOverlays = lazy(async () => ({ default: (await import('../components/ProductOverlays')).ProductOverlays }));

const sorts = { curated: 'Recommended', recent: 'Recently added', title: 'Name A–Z' };
type Sort = keyof typeof sorts;

const withCopy = (list: PublicProduct[] | null) => list?.map(displayProduct) ?? null;

export function Storefront() {
  const phone = useHeroPhoneLayout();
  const [stretched, setStretched] = useState(false);
  const [params, setParams] = useSearchParams();
  const category = params.get('category') ?? 'All';
  const tierParam = params.get('tier');
  const tier = isTier(tierParam) ? tierParam : null;
  const [search, setSearch] = useState(params.get('q') ?? '');
  const order = params.get('sort');
  const sort: Sort = order === 'recent' || order === 'title' ? order : 'curated';
  // The visitor's saved lists (this browser only). Ids of finds that are no longer published simply match nothing.
  const text = useSiteText();
  // The Worker embeds the catalog in the page, so the first render needs no fetch.
  const [products, setProducts] = useState<PublicProduct[] | null>(() => withCopy(takeInitialProducts()));
  const [error, setError] = useState('');
  // Collections are an extra: if they cannot be loaded the catalog simply shows without them.
  const [collections, setCollections] = useState<CollectionSummary[] | null>(() => initialData().collections ?? null);
  useEffect(() => {
    if (collections) return;
    let live = true;
    api.collections().then(list => { if (live) setCollections(list); }).catch(() => { if (live) setCollections([]); });
    return () => { live = false; };
  }, [collections]);
  // Quick view lives in the address (/find/<slug>), so an open find can be shared, reloaded and closed with Back.
  const findSlugParam = useMatch('/find/:slug')?.params.slug;
  const location = useLocation();
  const navigate = useNavigate();
  const toast = useToast();
  const quick = useMemo(() => (findSlugParam && products ? findBySlug(products, findSlugParam) : null), [findSlugParam, products]);
  usePageMeta(quick ? `${quick.title} — Raccoon Hub` : text.seoTitle, quick ? quick.pickNote || text.seoDescription : text.seoDescription);
  const setQuick = useCallback((p: PublicProduct) => {
    navigate({ pathname: findPath(p), search: location.search }, { state: { inApp: true }, preventScrollReset: true });
  }, [navigate, location.search]);
  const closeQuick = useCallback(() => {
    // Opened from this page: Back returns to where the visitor was. Arrived by link: the storefront replaces it.
    if ((location.state as { inApp?: boolean } | null)?.inApp) navigate(-1);
    else navigate({ pathname: '/', search: location.search }, { replace: true, preventScrollReset: true });
  }, [navigate, location.state, location.search]);
  const missingFind = useRef<string | null>(null); // say it once per address, even if the effect re-runs
  useEffect(() => {
    if (!findSlugParam || !products || quick) return;
    if (missingFind.current !== findSlugParam) toast('error', 'That find is no longer available.');
    missingFind.current = findSlugParam;
    navigate({ pathname: '/', search: location.search }, { replace: true, preventScrollReset: true });
  }, [findSlugParam, products, quick, toast, navigate, location.search]);
  // The search is kept in the address (?q=) once typing pauses, so reloading, sharing or coming back keeps it.
  // Not while Quick View is open: its address carries navigation state that replacing the search would drop.
  const settledSearch = useSettled(search.trim(), 500);
  useEffect(() => {
    if (findSlugParam || (params.get('q') ?? '') === settledSearch) return;
    const next = new URLSearchParams(params);
    if (settledSearch) next.set('q', settledSearch); else next.delete('q');
    setParams(next, { replace: true, preventScrollReset: true });
  }, [settledSearch, findSlugParam, params, setParams]);
  const outbound = useOutbound();
  useLayoutMorph(); // glide between layouts when the window changes size

  // Browsing does not depend on analytics availability.
  const load = useCallback(async () => {
    setError('');
    try {
      setProducts(withCopy(await api.products()));
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not load products.');
    }
  }, []);
  const embedded = useRef(products !== null);
  useEffect(() => { if (!embedded.current) void load(); }, [load]);

  const setFilter = (key: 'sort' | 'category' | 'tier', value: string | null) => {
    const next = new URLSearchParams(params);
    if (value) next.set(key, value); else next.delete(key);
    setParams(next, { replace: true, preventScrollReset: true });
  };
  const setCategory = (c: string) => setFilter('category', c === 'All' ? null : c);
  const setTier = (t: string | null) => setFilter('tier', t);
  const setSort = (s: Sort) => setFilter('sort', s === 'curated' ? null : s);
  // One update for both, so the second does not overwrite the first with stale parameters.
  const resetFilters = (group = 'All') => {
    setSearch('');
    const next = new URLSearchParams(params);
    if (group === 'All') next.delete('category'); else next.set('category', group);
    next.delete('q');
    next.delete('tier');
    setParams(next, { replace: true, preventScrollReset: true });
  };

  // On phones the category pills are one sideways-scrolling row: keep the chosen one in view (e.g. picked in the hero or footer).
  const categoryRow = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const row = categoryRow.current;
    const pill = row?.querySelector<HTMLElement>('[aria-pressed="true"]');
    if (!row || !pill || row.scrollWidth <= row.clientWidth) return;
    const left = pill.getBoundingClientRect().left - row.getBoundingClientRect().left + row.scrollLeft, right = left + pill.offsetWidth;
    if (left < row.scrollLeft || right > row.scrollLeft + row.clientWidth - 40) row.scrollTo({ left: Math.max(0, left - 16), behavior: 'instant' });
  }, [category, products]);

  const toCatalog = () => {
    const h = document.getElementById('catalog-heading');
    h?.focus({ preventScroll: true });
    h?.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth', block: 'start' });
  };

  const day = useMemo(() => siteDay(), []);
  const daily = useMemo(() => findOfTheDay(products ?? [], day), [products, day]);
  const catalog = useMemo(() => indexCatalog(products ?? []), [products]);
  const categories = useMemo(() => {
    const active = new Set(catalog.flatMap(row => row.groups));
    return ['Tech', 'Desk', 'Home', 'Fun'].filter(group => active.has(group));
  }, [catalog]);
  const featured = useMemo(() => collections?.filter(c => c.productCount > 0).slice(0, 3), [collections]);
  const filtered = Boolean(search.trim() || tier || category !== 'All');
  // Searches are read as sentences ("mouse under 2k, good brand"); see src/lib/querySearch.ts.
  const vocab = useMemo(() => buildVocab(products ?? []), [products]);
  const query = useMemo(() => parseQuery(search, vocab), [search, vocab]);
  const shelf = useMemo(() => catalog.filter(({ product, groups }) =>
    (category === 'All' || groups.includes(category) || product.category.toLowerCase() === category.toLowerCase()) &&
    (!tier || product.tier === tier)), [catalog, category, tier]);
  const { visible, unpriced } = useMemo(() => {
    const matched = search.trim() ? matchFinds(shelf, query, vocab) : { rows: shelf, unpriced: 0 };
    const list = matched.rows.map(row => row.product);
    if (sort === 'recent') list.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
    else if (sort === 'title') list.sort((a, b) => a.title.localeCompare(b.title));
    else if (!filtered && daily) {
      const index = list.indexOf(daily);
      if (index > 0) list.unshift(...list.splice(index, 1));
    }
    return { visible: list, unpriced: matched.unpriced };
  }, [shelf, query, vocab, search, sort, daily, filtered]);
  const dictionary = useMemo(() => buildDictionary(vocab, products ?? []), [vocab, products]);
  // Example searches built from the product types the catalog has, kept only when they find something.
  const examples = useMemo(() => {
    const counts = new Map<string, number>();
    for (const p of products ?? []) if (p.productType) counts.set(p.productType.toLowerCase(), (counts.get(p.productType.toLowerCase()) ?? 0) + 1);
    const types = [...counts.keys()].sort((a, b) => counts.get(b)! - counts.get(a)!);
    const templates = [(t: string) => `${t} under 2k, good brand`, (t: string) => `cheap ${t}`, (t: string) => `premium ${t}`, (t: string) => `${t} under 5k`, (t: string) => `best value ${t}`];
    const candidates = types.flatMap((t, i) => templates.map((make, j) => ({ text: make(t), order: j * 10 + i })))
      .sort((a, b) => a.order - b.order).map(c => c.text);
    const out: string[] = [];
    for (const text of candidates) {
      if (out.length >= 4) break;
      if (matchFinds(catalog, parseQuery(text, vocab), vocab).rows.length) out.push(text);
    }
    return out;
  }, [products, catalog, vocab]);
  const showResults = useCallback(() => {
    if (matchMedia('(pointer: coarse)').matches) (document.activeElement as HTMLElement | null)?.blur();
    document.getElementById('catalog-results')?.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'start' });
  }, []);
  // When a sentence matches nothing, say what dropping each understood part would show.
  const loosen = useMemo(() => {
    if (visible.length || query.chips.length < 2) return [];
    return query.chips.map(chip => {
      const text = removeChip(search, chip);
      return { chip, text, count: matchFinds(shelf, parseQuery(text, vocab), vocab).rows.length };
    }).filter(option => option.count > 0);
  }, [visible.length, query, search, shelf, vocab]);
  const results = usePagination(visible, 24, JSON.stringify([category, tier, search, sort]));
  // Keep the dialog mounted after its first use so exit animations and focus restoration finish.
  const [opened, setOpened] = useState(false);
  useEffect(() => { if (quick) setOpened(true); }, [quick]);
  // The tier controls only appear once the owner has given at least one find a tier.
  const hasTiers = useMemo(() => (products ?? []).some(p => p.tier), [products]);
  // Screen readers hear the result count once typing pauses, not after every key.
  const announcedCount = useSettled(error ? 'Catalog unavailable' : products ? `${visible.length} ${visible.length === 1 ? 'find' : 'finds'}` : '', 600);

  // "Surprise me": a random find from what the filters show (or the whole catalog when they show nothing).
  const surprised = useRef(new Set<string>());
  const inSurprise = Boolean((location.state as { surprise?: boolean } | null)?.surprise);
  const surprise = useCallback(() => {
    const pick = pickSurprise(visible.length ? visible : products ?? [], surprised.current, quick?.id ?? null);
    if (!pick) return;
    // "Another one" swaps the open find in place, so Back still returns to the catalog in one step.
    navigate({ pathname: findPath(pick), search: location.search }, { state: { inApp: true, surprise: true }, replace: quick !== null, preventScrollReset: true });
  }, [visible, products, quick, navigate, location.search]);
  const canSurprise = visible.length > (quick ? 1 : 0);
  // Previous / next follow what the catalog shows; a find opened from outside it (a link, a surprise) steps through the whole catalog.
  const browse = useMemo(() => (quick && visible.some(p => p.id === quick.id) ? visible : products ?? []), [quick, visible, products]);
  // Swaps the open find in place, keeping how it was opened, so Back and close still leave Quick View in one step.
  const showFind = useCallback((p: PublicProduct) => {
    const inApp = Boolean((location.state as { inApp?: boolean } | null)?.inApp);
    navigate({ pathname: findPath(p), search: location.search }, { state: { inApp }, replace: true, preventScrollReset: true });
  }, [navigate, location.state, location.search]);

  const categoryPills = ['All', ...categories].map(c => (
    <button type="button" key={c} aria-pressed={category === c} onClick={() => setCategory(c)} className="browse-pill">{c}</button>
  ));
  return (
    <HeroEntrance>
    <div className="cd-storefront relative min-h-screen flex flex-col">
      <Navbar wordmarkStretched={stretched} onToggleWordmark={phone ? undefined : () => setStretched(value => !value)} />

      <main className="relative flex-1" id="main" tabIndex={-1}>
        <StretchHero stretched={phone || stretched} description={text.heroBlurb} onBrowse={toCatalog} />

        <section id="finds" data-nav-tone="light" data-morph-root className="cd-catalog relative max-w-[var(--page-max)] mx-auto px-[var(--page-gutter)] pt-10 pb-20 scroll-mt-20">
          <div className="browse-head">
            <h2 id="catalog-heading" tabIndex={-1}>Explore finds<span className="text-red">.</span>
              <small aria-hidden="true">[{products ? String(visible.length).padStart(2, '0') : '…'}]</small>
            </h2>
            <span className="sr-only" aria-live="polite">{announcedCount}</span>
            <div className="browse-tools">
              <SortControls sort={sort} setSort={setSort} tier={tier} setTier={setTier} hasTiers={hasTiers}
                count={visible.length} categoryPills={categoryPills} />
            </div>
          </div>
          <SearchPrompt value={search} onChange={setSearch} dictionary={dictionary} examples={examples} onSubmit={showResults} />
          <div className="flex items-center justify-between gap-2 my-4">
            <div ref={categoryRow} className="category-row min-w-0 flex flex-wrap gap-2" role="group" aria-label="Filter by category">
              {categoryPills}
              {(hasTiers || tier) && <label className="browse-sort">
                {tier ? TIER_LABELS[tier] : 'Any tier'} <ChevronDown size={15} />
                <select aria-label="Filter by tier" value={tier ?? ''} onChange={e => setTier(e.target.value || null)}>
                  {tierOptions}
                </select>
              </label>}
            </div>
            {!!visible.length && <button type="button" className="flex shrink-0 items-center justify-center min-h-11 min-w-11 gap-2 text-sm font-semibold" aria-label="Surprise me" onClick={surprise}>
              <Dices className="text-red" size={21} /><span className="hidden sm:inline">Surprise me</span>
            </button>}
          </div>
          {(search || category !== 'All' || tier) && (
            <div className="flex flex-wrap items-center gap-3 pb-5 text-sm">
              <p className="text-muted-fg break-words min-w-0">Filters: {category}{tier && ` · ${TIER_LABELS[tier]}`}{search && !query.chips.length && ` · “${search}”`}</p>
              {query.chips.length > 0 && (
                <ul className="flex flex-wrap gap-2" aria-label="What your search asked for">
                  {query.chips.map(chip => (
                    <li key={chip.id}>
                      <button type="button" className="browse-pill search-chip" aria-label={`Remove from search: ${chip.label}`} onClick={() => setSearch(removeChip(search, chip))}>
                        {chip.label}<X size={14} aria-hidden="true" />
                      </button>
                    </li>
                  ))}
                  {query.words.length > 0 && <li className="self-center text-muted-fg">+ “{query.words.join(' ')}”</li>}
                </ul>
              )}
              <button type="button" className="btn btn-ghost !text-lg !px-2" onClick={() => resetFilters()}>Clear filters</button>
              {query.corrections.length > 0 && (
                <p className="basis-full text-muted-fg">
                  Read {query.corrections.map((c, i) => <span key={i}>{i > 0 && ', '}“{c.from}” as <b className="text-foreground">{c.to}</b></span>)}.
                </p>
              )}
              {(query.priceMax !== null || query.priceMin !== null) && products && (
                <p className="basis-full text-muted-fg">
                  Only price bands fully within your budget are included. Check Amazon for today’s price.
                  {visible.length > 0 && unpriced > 0 && ` ${unpriced} ${unpriced === 1 ? 'find has' : 'finds have'} no price yet and ${unpriced === 1 ? 'is' : 'are'} not shown.`}
                </p>
              )}
            </div>
          )}

          <div id="catalog-results" className="scroll-mt-28" />
          {error ? (
            <div role="alert" className="panel p-8 max-w-md mx-auto text-center my-8">
              <h3 className="text-4xl">Catalog unavailable</h3>
              <p className="text-sm text-muted-fg mt-3 mb-6">We couldn’t load the finds. {error}</p>
              <button type="button" className="btn btn-primary" onClick={load}><RefreshCw className="w-4 h-4" /> Try again</button>
            </div>
          ) : !products ? (
            <div className="find-grid" aria-busy="true" aria-label="Loading products">
              {Array.from({ length: 8 }, (_, i) => <div key={i} className="panel h-64 sm:h-96 !bg-muted" />)}
            </div>
          ) : visible.length === 0 ? (
            <div className="relative overflow-hidden panel p-12 max-w-xl mx-auto text-center my-8">
              {products.length > 0 && <img src="/art/video-concept/raccoon-picks-box-720.webp" alt="" width={604} height={720} loading="lazy" decoding="async" draggable={false} className="relative mx-auto h-36 w-auto mb-4 select-none" />}
              <h3 className="relative text-4xl break-words">{products.length ? (query.chips.length ? 'Nothing dug up for all of that' : search.trim() ? 'No finds for “' + search.trim() + '”' : 'No matching finds') : text.emptyCatalog}</h3>
              {!!products.length && <>
                {loosen.length > 0 ? <>
                  <p className="text-sm text-muted-fg mt-4">Drop one part of your search:</p>
                  <ul className="relative flex flex-wrap justify-center gap-2 mt-3">
                    {loosen.map(({ chip, text: next, count }) => (
                      <li key={chip.id}><button type="button" className="browse-pill" onClick={() => setSearch(next)}>
                        Without {chip.label.toLowerCase()}: {count} {count === 1 ? 'find' : 'finds'}
                      </button></li>
                    ))}
                  </ul>
                </> : <p className="text-sm text-muted-fg mt-4">Try another search or clear your filters.</p>}
                {unpriced > 0 && <p className="text-sm text-muted-fg mt-3">{unpriced} matching {unpriced === 1 ? 'find has' : 'finds have'} no price yet, so {unpriced === 1 ? 'it is' : 'they are'} left out of price searches.</p>}
                <button type="button" className="btn btn-primary mt-6" onClick={() => resetFilters()}>Show all finds</button>
              </>}
            </div>
          ) : (
            <div className="find-grid">
              {results.items.map(p => (
                <ProductCard key={p.id} product={p} daily={!filtered && daily?.id === p.id} onQuickView={setQuick} />
              ))}
              {!filtered && results.page === 1 && featured?.map(col => (
                <Link key={col.id} to={collectionPath(col.slug)} className="browse-feature">
                  <span>Collection / {col.productCount}</span><strong>{col.title}</strong>
                  <img src="/art/video-concept/raccoon-closing-heart-720.webp" alt="" loading="lazy" />
                </Link>
              ))}
              {!filtered && results.page === 1 && featured?.length === 0 && categories.includes('Desk') && (
                <button type="button" className="browse-feature" onClick={() => { setCategory('Desk'); toCatalog(); }}>
                  <span>Explore desk gear</span><strong>Build your desk setup</strong>
                  <img src="/art/video-concept/raccoon-closing-heart-720.webp" alt="" loading="lazy" />
                </button>
              )}
            </div>
          )}
          {!error && <Pagination page={results.page} pages={results.pages} onChange={page => {
            results.go(page);
            toCatalog();
          }} />}
        </section>

      </main>

      <Footer categories={categories} onBrowse={group => { resetFilters(group); toCatalog(); }} />
      <Announcement />
      <Scout search={search} onSearch={setSearch} results={visible} categories={categories}
        onCategory={resetFilters} onShow={showResults} onSurprise={surprise}
        corrections={query.corrections} alternatives={loosen} unpriced={unpriced}
        loading={!products} error={!!error} onRetry={load} filtered={filtered} />

      {(quick || opened || outbound.state) && (
        <Suspense fallback={null}>
          <ProductOverlays quick={quick} onCloseQuick={closeQuick} outbound={outbound} surprise={inSurprise} onSurprise={canSurprise ? surprise : undefined} browse={browse} pool={products ?? []} onShow={showFind} />
        </Suspense>
      )}
    </div>
    </HeroEntrance>
  );
}

const tierOptions = <>
  <option value="">Any tier</option>
  {TIERS.map(t => <option key={t} value={t}>{TIER_LABELS[t]}</option>)}
</>;
const sortOptions = Object.entries(sorts).map(([value, label]) => <option key={value} value={value}>{label}</option>);

function SortControls({ sort, setSort, tier, setTier, hasTiers, categoryPills, count }: {
  sort: Sort; setSort: (value: Sort) => void; tier: string | null; setTier: (value: string | null) => void;
  hasTiers: boolean; categoryPills: ReactNode; count: number;
}) {
  // Keep the lazy dialog mounted after its first use so the sheet can exit and restore focus.
  const [filtersOpen, setFiltersOpen] = useState<boolean | null>(null);
  return <>
    <label className="browse-sort">
      <ArrowUpDown size={16} aria-hidden="true" />{sort === 'title' ? 'A–Z' : sort === 'recent' ? 'Newest' : 'Sort'}
      <select aria-label="Sort" value={sort} onChange={e => setSort(e.target.value as Sort)}>
        {sortOptions}
      </select>
    </label>
    <button className="browse-pill sm:hidden flex items-center gap-2" onClick={() => setFiltersOpen(true)} aria-haspopup="dialog">
      <ArrowUpDown size={16} /> Filters
    </button>
    {filtersOpen !== null && <Suspense fallback={null}>
      <FilterDialog title="Filter and sort" animated open={filtersOpen} onClose={() => setFiltersOpen(false)}>
        <label className="field-label">Sort by
          <select className="field mt-2" value={sort} onChange={e => setSort(e.target.value as Sort)}>
            {sortOptions}
          </select>
        </label>
        <fieldset className="my-5">
          <legend className="field-label">Category</legend>
          <div className="flex flex-wrap gap-2">
            {categoryPills}
          </div>
        </fieldset>
        {(hasTiers || tier) && <label className="field-label">Tier
          <select className="field" value={tier ?? ''} onChange={e => setTier(e.target.value || null)}>
            {tierOptions}
          </select>
        </label>}
        <button className="btn btn-primary btn-bar mt-4" onClick={() => setFiltersOpen(false)}>Show {count} {count === 1 ? 'find' : 'finds'}</button>
      </FilterDialog>
    </Suspense>}
  </>;
}
