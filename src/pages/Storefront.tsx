import { lazy, Suspense, useCallback, useEffect, useMemo, useRef, useState, type CSSProperties } from 'react';
import { Link, Navigate, useNavigate, useSearchParams } from 'react-router';
import { ArrowRight } from 'lucide-react';
import type { PublicProduct } from '../../shared/types';
import type { CollectionSummary } from '../../shared/collections';
import { collectionPath } from '../../shared/collectionPath';
import { findPath } from '../../shared/finds';
import { TIERS, TIER_LABELS, type Tier } from '../../shared/productFacts';
import { AISLES, ROOMS, SHELVES, factsOf, typePlural, type Aisle, type Shelf } from '../../shared/shelves';
import { SETUP_FOR_SHELF, fillSetup, readyRooms, readySetups, type Setup } from '../../shared/setups';
import { api } from '../lib/api';
import { cardSummary, cardTitle } from '../lib/discovery';
import { initialData } from '../lib/initialData';
import { matchFinds } from '../lib/querySearch';
import { usePageMeta } from '../lib/pageMeta';
import { useSiteText } from '../lib/siteText';
import { useCatalog } from '../lib/useCatalog';
import { useFindSearch, useSurprise } from '../lib/useFindSearch';
import { useHeroPhoneLayout } from '../lib/useHeroPhoneLayout';
import { useLayoutMorph } from '../lib/useLayoutMorph';
import { inAisle, sampler, shelfList, typesOn, type ShelfFinds } from '../lib/shelfList';
import { Announcement, Footer, Navbar } from '../components/SiteChrome';
import { CatalogStatus } from '../components/PublicPage';
import { HeroEntrance } from '../components/cine';
import { ProductCard } from '../components/ProductCard';
import { ProductImage } from '../components/ProductImage';
import { Scout } from '../components/Scout';
import { SearchPrompt } from '../components/SearchPrompt';
import { StretchHero } from '../components/StretchHero';
import { Swap, TabList } from '../components/Tabs';

// The drawn rooms and the articles sit below the first screen, so they load on their own.
const RoomStage = lazy(async () => ({ default: (await import('../components/RoomStage')).RoomStage }));
const SetupPoster = lazy(async () => ({ default: (await import('../components/Rooms')).SetupPoster }));
const HomeJournal = lazy(async () => ({ default: (await import('../components/HomeJournal')).HomeJournal }));

const count = (n: number) => `${n} ${n === 1 ? 'find' : 'finds'}`;

/** The home page. Links from before Browse had its own page (/?q=…, /?category=…) still land on the right finds. */
export function Storefront() {
  const [params] = useSearchParams();
  if (['q', 'category', 'tier', 'sort'].some(key => params.has(key))) return <Navigate to={`/browse?${params}`} replace />;
  return <Home />;
}

function Home() {
  const phone = useHeroPhoneLayout();
  const [stretched, setStretched] = useState(false);
  const text = useSiteText();
  usePageMeta(text.seoTitle, text.seoDescription);
  const navigate = useNavigate();
  const { products, error, retry } = useCatalog();
  const [search, setSearch] = useState('');
  const { rows, vocab, dictionary, query, examples } = useFindSearch(products, search);
  const matched = useMemo(() => (search.trim() ? matchFinds(rows, query, vocab) : { rows, unpriced: 0 }), [rows, query, vocab, search]);
  const results = useMemo(() => matched.rows.map(r => r.product), [matched]);
  const shelves = useMemo(() => shelfList(products ?? []), [products]);
  const ready = useMemo(() => readySetups(products ?? []), [products]);
  const surprise = useSurprise(results.length ? results : products ?? []);
  useLayoutMorph();

  const toFinds = () => {
    const h = document.getElementById('catalog-heading');
    h?.focus({ preventScroll: true });
    h?.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth', block: 'start' });
  };
  const toResults = () => navigate(`/browse${search.trim() ? `?q=${encodeURIComponent(search.trim())}` : ''}`);

  return (
    <HeroEntrance>
      <div className="cd-storefront relative min-h-screen flex flex-col">
        <Navbar wordmarkStretched={stretched} onToggleWordmark={phone ? undefined : () => setStretched(value => !value)} />
        <main className="relative flex-1" id="main" tabIndex={-1}>
          <StretchHero stretched={phone || stretched} description={text.heroBlurb} onBrowse={toFinds} />

          <section id="finds" className="home-section home-section--first" data-morph-root aria-labelledby="catalog-heading">
            <div className="section-head">
              <h2 id="catalog-heading" tabIndex={-1}>What are you after<span className="text-red">?</span></h2>
              {!!products?.length && <Link to="/browse" className="text-link">All {count(products.length)} <ArrowRight size={16} aria-hidden="true" /></Link>}
            </div>
            <SearchPrompt value={search} onChange={setSearch} dictionary={dictionary} examples={examples} onSubmit={toResults} />
            <CatalogStatus products={products} error={error} retry={retry} empty={text.emptyCatalog} />
            {shelves.length > 0 && <Shelves shelves={shelves} ready={ready} products={products!} />}
          </section>

          {ready.length > 0 && <Suspense fallback={<div className="stage stage--loading" aria-hidden="true" />}><RoomStage products={products!} ready={ready} /></Suspense>}
          {(products?.length ?? 0) > 4 && <AskBand ready={ready} />}
          {products && <Levels products={products} />}
          <Collections />
          <Suspense fallback={null}><HomeJournal /></Suspense>
        </main>
        <Footer />
        <Announcement />
        <Scout search={search} onSearch={setSearch} results={results} categories={shelves.slice(0, 5).map(s => SHELVES[s.key].name)}
          onCategory={name => {
            const shelf = shelves.find(s => SHELVES[s.key].name === name);
            if (shelf) navigate(`/browse?shelf=${shelf.key}`); else setSearch('');
          }}
          onShow={toResults} onSurprise={surprise} corrections={query.corrections} alternatives={[]} unpriced={matched.unpriced}
          loading={!products} error={!!error} onRetry={retry} filtered={Boolean(search.trim())} />
      </div>
    </HeroEntrance>
  );
}

/** Shelf tiles that double as tabs: pick one and its finds appear below, next to a room that uses them. */
function Shelves({ shelves, ready, products }: { shelves: readonly ShelfFinds[]; ready: readonly Setup[]; products: readonly PublicProduct[] }) {
  const aisles = (['desk', 'home'] as const).filter(a => inAisle(shelves, a).length);
  // A short list needs no aisles: four tiles or fewer fit on one row as they are.
  const split = shelves.length > 4 && aisles.length > 1;
  const [aisle, setAisle] = useState<Aisle>(aisles[0]!);
  const [picked, setPicked] = useState<Shelf | null>(null);
  const shown = split ? inAisle(shelves, aisle) : shelves;
  const shelf = shown.find(s => s.key === picked) ?? shown[0]!;
  const setup = ready.find(s => s.id === SETUP_FOR_SHELF[shelf.key]);
  return (
    <>
      {split && (
        <TabList label="Aisle" items={aisles} value={aisle} onChange={a => { setAisle(a); setPicked(null); }} controls="shelf-tiles" className="segmented segmented--aisles"
          style={{ '--at': aisles.indexOf(aisle), '--of': aisles.length } as CSSProperties}>
          {a => AISLES[a]}
        </TabList>
      )}
      <Swap id={split ? aisle : 'all'} order={aisles.indexOf(aisle)} panelId="shelf-tiles">
        <TabList label="Shelves" items={shown.map(s => s.key)} value={shelf.key} onChange={setPicked} controls="shelf-finds" className="shelf-tiles"
          style={{ '--tiles': Math.min(shown.length, 5) } as CSSProperties}>
          {key => {
            const { finds } = shelves.find(s => s.key === key)!;
            return <><strong>{SHELVES[key].name}</strong><small>{count(finds.length)}</small><span className="shelf-tiles__photo"><ProductImage src={finds.find(f => f.imageUrl)?.imageUrl ?? ''} title={SHELVES[key].name} compact lazy /></span></>;
          }}
        </TabList>
      </Swap>
      <Swap id={shelf.key} order={shelves.indexOf(shelf)} panelId="shelf-finds" role="tabpanel" aria-label={SHELVES[shelf.key].name}>
        <div className="shelf-line"><p>{SHELVES[shelf.key].line}</p><Link to={`/browse?shelf=${shelf.key}`} className="text-link">Open shelf <ArrowRight size={16} aria-hidden="true" /></Link></div>
        <div className="find-grid find-grid--row">
          {sampler(shelf.finds, setup ? 3 : 4).map(p => <ProductCard key={p.id} product={p} />)}
          {setup && <Suspense fallback={<div className="poster" />}><SetupPoster setup={setup} places={fillSetup(setup, products)} eyebrow="In a room" className="poster--card" /></Suspense>}
        </div>
      </Swap>
    </>
  );
}

function AskBand({ ready }: { ready: readonly Setup[] }) {
  const rooms = readyRooms(ready);
  return (
    <section className="home-section" aria-labelledby="ask-title">
      <div className="ask-band">
        <div>
          <h2 id="ask-title">Not sure? Dig.</h2>
          <p>{rooms.length > 1 ? 'Tell us where it is going and we will empty the box with you.' : 'Answer a few questions and we will empty the box with you.'}</p>
          <nav aria-label="Start choosing" className="chip-row">
            {rooms.length > 1 ? rooms.map(room => <Link key={room} to={`/finder?room=${room}`} className="chip-btn">{ROOMS[room].name}</Link>)
              : <Link to="/finder" className="chip-btn">Help me choose <ArrowRight size={16} aria-hidden="true" /></Link>}
          </nav>
        </div>
        <img src="/art/video-concept/raccoon-story-card-presenter.webp" alt="" width={1200} height={800} loading="lazy" decoding="async" draggable={false} />
      </div>
    </section>
  );
}

/** One kind of thing at each tier, swapped in place. Shown once the owner has two tiers of the same kind. */
function Levels({ products }: { products: readonly PublicProduct[] }) {
  const kinds = useMemo(() => typesOn(products).flatMap(type => {
    const byTier = TIERS.flatMap(tier => products.find(p => p.productType === type && p.tier === tier) ?? []);
    return byTier.length > 1 ? [{ type, finds: byTier }] : [];
  }).slice(0, 5), [products]);
  const [type, setType] = useState('');
  const [tier, setTier] = useState<Tier>('value');
  if (!kinds.length) return null;
  const kind = kinds.find(k => k.type === type) ?? kinds[0]!;
  const find = kind.finds.find(f => f.tier === tier) ?? kind.finds[0]!;
  const tiers = kind.finds.map(f => f.tier!);
  const at = tiers.indexOf(find.tier!);
  const order = kinds.indexOf(kind) * 10 + at;
  return (
    <section className="home-section levels" aria-labelledby="levels-title">
      <Swap id={find.id} order={order} className="levels__photo"><ProductImage src={find.imageUrl} title={find.title} lazy /></Swap>
      <div>
        <h2 id="levels-title">One thing, {tiers.length === 3 ? 'three' : 'two'} levels</h2>
        <TabList label="Kind" items={kinds.map(k => k.type)} value={kind.type} onChange={setType} controls="level-find" className="chip-row chip-row--scroll" tabClass="chip-btn">{t => typePlural(t)}</TabList>
        <TabList label="Level" items={tiers} value={find.tier!} onChange={setTier} controls="level-find" className="segmented" style={{ '--at': at, '--of': tiers.length } as CSSProperties}>{t => TIER_LABELS[t]}</TabList>
        <Swap id={find.id} order={order} panelId="level-find" role="tabpanel" aria-label={TIER_LABELS[find.tier!]}>
          <h3 className="levels__title">{cardTitle(find.title)}</h3>
          <p className="text-muted-fg">{find.pickNote ?? cardSummary(find)}</p>
          <dl className="fact-grid">{factsOf(find).slice(0, 4).map(f => <div key={f.name}><dt>{f.name}</dt><dd>{f.value}</dd></div>)}</dl>
          <Link to={findPath(find)} className="btn btn-sun">View details</Link>
        </Swap>
      </div>
    </section>
  );
}

/** The owner's published collections. An extra: with none, or when they cannot be loaded, nothing is shown. */
function Collections() {
  const [collections, setCollections] = useState<CollectionSummary[] | null>(() => initialData().collections ?? null);
  const live = useRef(true);
  const load = useCallback(() => { api.collections().then(list => { if (live.current) setCollections(list); }).catch(() => { /* the page works without them */ }); }, []);
  useEffect(() => {
    live.current = true;
    if (!collections) load();
    return () => { live.current = false; };
  }, [collections, load]);
  const shown = collections?.filter(c => c.productCount > 0).slice(0, 3) ?? [];
  if (!shown.length) return null;
  return (
    <section className="home-section" aria-labelledby="collections-title">
      <div className="section-head"><h2 id="collections-title">Collections<span className="text-red">.</span></h2></div>
      <div className="collection-row">
        {shown.map(c => (
          <Link key={c.id} to={collectionPath(c.slug)} className="collection-tile">
            <span className="thumb"><ProductImage src={c.coverImageUrl ?? ''} title={c.title} compact lazy /></span>
            <span><small>{count(c.productCount)}</small><strong>{c.title}</strong></span>
            <ArrowRight size={20} aria-hidden="true" />
          </Link>
        ))}
      </div>
    </section>
  );
}
