import { lazy, Suspense, useCallback, useEffect, useMemo, useRef, useState, Fragment, type CSSProperties, type ReactNode } from 'react';
import { Link, Navigate, useNavigate, useSearchParams } from 'react-router';
import { ArrowRight } from 'lucide-react';
import type { PublicProduct } from '../../shared/types';
import type { CollectionSummary } from '../../shared/collections';
import { collectionPath } from '../../shared/collectionPath';
import { findPath } from '../../shared/finds';
import { TIERS, TIER_LABELS, type Tier } from '../../shared/productFacts';
import { factsOf, typePlural, type Shelf } from '../../shared/shelves';
import { parseHomeLayout, type HomeSection } from '../../shared/homeLayout';
import { shelfText } from '../../shared/siteText';
import { api } from '../lib/api';
import { cardSummary, cardTitle } from '../lib/discovery';
import { initialData } from '../lib/initialData';
import { useSettled } from '../lib/useSettled';
import { matchFinds, parseQuery } from '../lib/querySearch';
import { sectionFor } from '../lib/searchSection';
import { usePageMeta } from '../lib/pageMeta';
import { useSiteText } from '../lib/siteText';
import { useCatalog } from '../lib/useCatalog';
import { useSetups } from '../lib/useSetups';
import { useFindSearch, useSurprise } from '../lib/useFindSearch';
import { useHeroPhoneLayout } from '../lib/useHeroPhoneLayout';
import { useLayoutMorph } from '../lib/useLayoutMorph';
import { sampler, shelfList, typesOn, type ShelfFinds } from '../lib/shelfList';
import { Announcement, Footer } from '../components/SiteChrome';
import { Navbar } from '../components/Navbar';
import { CatalogStatus } from '../components/PublicPage';
import { HeroEntrance } from '../components/cine';
import { ProductCard } from '../components/ProductCard';
import { ProductImage } from '../components/ProductImage';
import { Scout } from '../components/Scout';
import { SearchPrompt } from '../components/SearchPrompt';
import { StretchHero } from '../components/StretchHero';
import { HomeSetups } from '../components/HomeSetups';
import { Swap, TabList } from '../components/Tabs';
import { Title } from '../components/Title';

// The articles carry their full text, so they load on their own.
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
  const term = useSettled(search, 180);
  const { rows, vocab, dictionary, query, examples } = useFindSearch(products, term);
  const matched = useMemo(() => (term.trim() ? matchFinds(rows, query, vocab) : { rows, unpriced: 0 }), [rows, query, vocab, term]);
  const results = useMemo(() => matched.rows.map(r => r.product), [matched]);
  const shelves = useMemo(() => shelfList(products ?? []), [products]);
  const { setups } = useSetups();
  const layout = useMemo(() => parseHomeLayout(text.homeSections), [text.homeSections]);
  const surprise = useSurprise(results.length ? results : products ?? []);
  useLayoutMorph();

  const toFinds = () => {
    const h = document.getElementById('catalog-heading');
    h?.focus({ preventScroll: true });
    h?.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth', block: 'start' });
  };
  // Naming a kind of thing ("mice") opens its shelf; anything longer is a search.
  const toResults = () => navigate(sectionFor(parseQuery(search, vocab), products ?? []) ?? `/browse${search.trim() ? `?q=${encodeURIComponent(search.trim())}` : ''}`);

  const sections: Record<HomeSection, ReactNode> = {
    finds: (
      <section id="finds" className="home-section" data-morph-root aria-labelledby="catalog-heading">
        <div className="section-head">
          <h2 id="catalog-heading" tabIndex={-1}><Title>{text.homeFindsTitle}</Title></h2>
          {!!products?.length && <Link to="/browse" className="text-link">All {count(products.length)} <ArrowRight size={16} aria-hidden="true" /></Link>}
        </div>
        <SearchPrompt loading={!products && !error} value={search} onChange={setSearch} dictionary={dictionary} examples={examples} onSubmit={toResults} />
        <CatalogStatus products={products} error={error} retry={retry} empty={text.emptyCatalog} />
        {shelves.length > 0 && <Shelves shelves={shelves} />}
      </section>
    ),
    setups: products && <HomeSetups setups={setups} products={products} />,
    collections: <Collections />,
    levels: products && <Levels products={products} />,
    ask: (products?.length ?? 0) > 4 && <AskBand />,
    journal: <Suspense fallback={null}><HomeJournal /></Suspense>,
  };

  return (
    <HeroEntrance>
      <div className="cd-storefront relative min-h-screen flex flex-col">
        <Navbar wordmarkStretched={stretched} onToggleWordmark={phone ? undefined : () => setStretched(value => !value)} />
        <main className="relative flex-1" id="main" tabIndex={-1}>
          <StretchHero stretched={phone || stretched} description={text.heroBlurb} onBrowse={toFinds} />

          {layout.map(({ key, on }) => on && <Fragment key={key}>{sections[key]}</Fragment>)}
        </main>
        <Footer />
        <Announcement />
        <Scout search={search} onSearch={setSearch} results={results} categories={shelves.map(s => ({ name: shelfText(text, s.key).name, count: s.finds.length }))}
          onCategory={name => {
            const shelf = shelves.find(s => shelfText(text, s.key).name === name);
            if (shelf) navigate(`/browse?shelf=${shelf.key}`); else setSearch('');
          }}
          onShow={toResults} onSurprise={surprise} corrections={query.corrections} alternatives={[]} unpriced={matched.unpriced}
          loading={!products} error={!!error} onRetry={retry} filtered={Boolean(search.trim())} />
      </div>
    </HeroEntrance>
  );
}

/** Visual category tabs use an existing product thumbnail and keep arrow-key navigation. */
function Shelves({ shelves }: { shelves: readonly ShelfFinds[] }) {
  const text = useSiteText();
  const [picked, setPicked] = useState<Shelf | null>(null);
  const shelf = shelves.find(s => s.key === picked) ?? shelves[0]!;
  const { name, line } = shelfText(text, shelf.key);
  return (
    <>
      <TabList label="Shelves" items={shelves.map(s => s.key)} value={shelf.key} onChange={setPicked} controls="shelf-finds" className="shelf-tabs" tabClass="shelf-tab">
        {key => {
          const { finds } = shelves.find(s => s.key === key)!;
          const cover = finds.find(p => p.imageUrl);
          return <>
            {cover && <span className="thumb"><ProductImage src={cover.imageUrl} fit={cover.imageFit} title={cover.title} compact sizes="56px" /></span>}
            <span>{shelfText(text, key).name}<small>{finds.length} {finds.length === 1 ? 'find' : 'finds'}</small></span>
          </>;
        }}
      </TabList>
      <Swap id={shelf.key} order={shelves.indexOf(shelf)} panelId="shelf-finds" role="tabpanel" aria-label={name}>
        <div className="shelf-line"><p>{line}</p><Link to={`/browse?shelf=${shelf.key}`} className="text-link">See all {shelf.finds.length} in {name} <ArrowRight size={16} aria-hidden="true" /></Link></div>
        <div className="find-grid find-grid--row">{sampler(shelf.finds, 4).map(p => <ProductCard key={p.id} product={p} />)}</div>
      </Swap>
    </>
  );
}

function AskBand() {
  const text = useSiteText();
  return (
    <section className="home-section" aria-labelledby="ask-title">
      <div className="ask-band">
        <div>
          <h2 id="ask-title">{text.homeAskTitle}</h2>
          <p>{text.homeAskLine}</p>
          <Link to="/finder" className="chip-btn">Help me choose <ArrowRight size={16} aria-hidden="true" /></Link>
        </div>
        <img srcSet="/art/video-concept/raccoon-story-card-presenter-720.webp 720w, /art/video-concept/raccoon-story-card-presenter.webp 1200w" sizes="(max-width: 767px) 94vw, 33vw" src="/art/video-concept/raccoon-story-card-presenter.webp" alt="" width={1200} height={800} loading="lazy" decoding="async" draggable={false} />
      </div>
    </section>
  );
}

/** One kind of thing at each tier, swapped in place. Shown once the owner has two tiers of the same kind. */
function Levels({ products }: { products: readonly PublicProduct[] }) {
  const text = useSiteText();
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
      <Swap id={find.id} order={order} className="levels__photo"><Link to={findPath(find)} tabIndex={-1} aria-hidden="true"><ProductImage src={find.imageUrl} fit={find.imageFit} title={find.title} lazy sizes="(max-width: 767px) 94vw, (max-width: 1800px) 50vw, 860px" /></Link></Swap>
      <div>
        <h2 id="levels-title"><Title>{text.homeLevelsTitle}</Title></h2>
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
  const text = useSiteText();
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
      <div className="section-head"><h2 id="collections-title"><Title>{text.homeCollectionsTitle}</Title></h2></div>
      <div className="collection-row">
        {shown.map(c => (
          <Link key={c.id} to={collectionPath(c.slug)} className="collection-tile">
            <span className="thumb"><ProductImage src={c.coverImageUrl ?? ''} fit={c.coverImageFit} title={c.title} compact lazy /></span>
            <span><small>Collection · {count(c.productCount)}</small><strong>{c.title}</strong></span>
            <ArrowRight size={20} aria-hidden="true" />
          </Link>
        ))}
      </div>
    </section>
  );
}
