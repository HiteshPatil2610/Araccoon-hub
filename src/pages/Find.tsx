import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useLocation, useParams } from 'react-router';
import { ArrowRight, ArrowUpRight, Dices, ExternalLink, Plus, Share2 } from 'lucide-react';
import type { PublicProduct } from '../../shared/types';
import { findBySlug, findPath } from '../../shared/finds';
import { descriptionParts } from '../../shared/productCopy';
import { TIERS, TIER_LABELS, specKey } from '../../shared/productFacts';
import { factsOf, shelfOf, sizeOf, typePlural } from '../../shared/shelves';
import { findsIn, setupsWith } from '../../shared/setups';
import { shelfText } from '../../shared/siteText';
import { relatedFinds } from '../lib/catalog';
import { compareRows } from '../lib/compare';
import { cardTitle } from '../lib/discovery';
import { useNoIndex, usePageMeta } from '../lib/pageMeta';
import { useOutbound, type OutboundSource } from '../lib/outbound';
import { shareLink } from '../lib/share';
import { useSiteText } from '../lib/siteText';
import { useCatalog } from '../lib/useCatalog';
import { useSetups } from '../lib/useSetups';
import { useSurprise } from '../lib/useFindSearch';
import { FindSkeleton } from '../components/Skeletons';
import { CatalogStatus, PublicPage } from '../components/PublicPage';
import { ProductCard, storeLabel } from '../components/ProductCard';
import { ProductImage } from '../components/ProductImage';
import { FindSave } from '../components/ListPicker';
import { SetupTile } from '../components/Setup';
import { SizeDrawing } from '../components/SizeDrawing';
import { useToast } from '../components/Toasts';

/** /find/<slug>: a find's own page. The buy button and four facts come first; everything else has a link in one row. */
export function FindPage() {
  const { slug } = useParams();
  const { products, error, retry } = useCatalog();
  const find = useMemo(() => (products ? findBySlug(products, slug) : null), [products, slug]);
  if (find) return <FindView key={find.id} find={find} products={products!} />;
  return <PublicPage>{products ? <Gone /> : !error ? <FindSkeleton /> : <CatalogStatus products={products} error={error} retry={retry} empty="" />}</PublicPage>;
}

function Gone() {
  usePageMeta('Find not available — Raccoon Hub');
  useNoIndex();
  return (
    <div className="nothing">
      <img src="/art/video-concept/raccoon-picks-box-720.webp" alt="" width={604} height={720} decoding="async" draggable={false} />
      <h1>That find is gone</h1>
      <p>It is no longer on Raccoon Hub, but the box has others.</p>
      <Link to="/browse" className="btn btn-primary">See all finds</Link>
    </div>
  );
}

const QUESTIONS = [
  ['Where do I buy it?', 'On Amazon. The red button opens the listing in a new tab, and Amazon handles the order.'],
  ['Why is there no price here?', 'Prices and availability change, so we only point to the page that has the right ones.'],
  ['How do I keep it for later?', 'Press Save. Your lists stay in this browser and need no account.'],
] as const;

function FindView({ find, products }: { find: PublicProduct; products: readonly PublicProduct[] }) {
  const text = useSiteText();
  const toast = useToast();
  const location = useLocation();
  const { from, surprise: surprised } = (location.state ?? {}) as { from?: OutboundSource; surprise?: boolean };
  const outbound = useOutbound();
  const another = useSurprise(products, find.id);
  const { setups: allSetups } = useSetups();

  const shelf = shelfOf(find);
  const { rows, lead, prose } = useMemo(() => {
    const parts = descriptionParts(find.description);
    const named = new Set(find.specs.map(s => specKey(s.name)));
    const sentences = parts.filter(p => !p.label).map(p => p.value);
    return {
      rows: [...find.specs, ...parts.flatMap(p => (p.label && !named.has(specKey(p.label)) ? [{ name: p.label, value: p.value }] : []))],
      // Only the find's own words: with no opening sentence there is no lead, rather than an invented one.
      lead: sentences[0] && sentences[0].length <= 220 ? sentences[0] : '',
      prose: sentences[0] && sentences[0].length <= 220 ? sentences.slice(1) : sentences,
    };
  }, [find]);
  const quick = factsOf(find).filter(f => f.value.length <= 44).slice(0, 4);
  const levels = useMemo(() => {
    if (!find.tier || !find.specs.length) return [];
    const list = TIERS.flatMap(tier => (tier === find.tier ? find : products.find(p => p.productType === find.productType && p.tier === tier && p.specs.length)) ?? []);
    return list.length > 1 ? list : [];
  }, [find, products]);
  const size = sizeOf(find);
  const setups = useMemo(() => setupsWith(allSetups, find.id), [allSetups, find]);
  const next = useMemo(() => {
    const partners = setups[0] ? findsIn(setups[0], products).map(i => i.find).filter(f => f.id !== find.id && f.productType !== find.productType) : [];
    return partners.length >= 2 ? { title: 'Goes with it', finds: partners.slice(0, 4) } : { title: 'More finds', finds: relatedFinds(products, find).finds };
  }, [setups, products, find]);

  usePageMeta(`${find.title} — Raccoon Hub`, find.pickNote || text.seoDescription);

  const parts: { id: string; title: string; show: boolean }[] = [
    { id: 'details', title: 'Details', show: rows.length > quick.length || prose.length > 0 },
    { id: 'levels', title: 'Compare levels', show: levels.length > 0 },
    { id: 'size', title: 'Size', show: size !== null },
    { id: 'in-a-setup', title: 'See it in a setup', show: setups.length > 0 },
    { id: 'questions', title: 'Questions', show: true },
    { id: 'next', title: next.title, show: next.finds.length > 0 },
  ];
  const shown = parts.filter(p => p.show);
  const has = (id: string) => shown.some(p => p.id === id);

  // The buy bar appears once the main button has scrolled away.
  const acts = useRef<HTMLDivElement>(null);
  const [away, setAway] = useState(false);
  useEffect(() => {
    if (!acts.current) return;
    const io = new IntersectionObserver(([e]) => setAway(!e!.isIntersecting && e!.boundingClientRect.top < 200));
    io.observe(acts.current);
    return () => io.disconnect();
  }, []);
  const current = useCurrentSection(shown.map(p => p.id).join(' '));

  const opening = outbound.state?.status === 'opening';
  const buy = (
    <button type="button" className="btn btn-primary btn-buy" disabled={opening} onClick={() => void outbound.open(find, from)}>
      View on {storeLabel(find.store)} <ArrowUpRight size={18} aria-hidden="true" />
    </button>
  );

  return (
    <PublicPage>
      <nav aria-label="Breadcrumb" className="crumbs">
        <Link to="/browse">All finds</Link><span aria-hidden="true">/</span>
        <Link to={`/browse?shelf=${shelf}`}>{shelfText(text, shelf).name}</Link>
        {find.productType && typePlural(find.productType) !== shelfText(text, shelf).name && <><span aria-hidden="true">/</span><Link to={`/browse?shelf=${shelf}&type=${encodeURIComponent(find.productType)}`}>{typePlural(find.productType)}</Link></>}
      </nav>
      {surprised && (
        <div className="surprise-note" role="status">
          <img src="/art/video-concept/raccoon-picks-box-720.webp" alt="" width={604} height={720} decoding="async" draggable={false} />
          <span>The raccoon dug this one out for you.</span>
          <button type="button" className="chip-btn" onClick={another}><Dices size={16} aria-hidden="true" /> Another one</button>
        </div>
      )}

      <article className="find-top">
        <div className="find-top__photo"><ProductImage lazy={false} src={find.imageUrl} fit={find.imageFit} title={find.title} sizes="(max-width: 767px) 94vw, (max-width: 1800px) 50vw, 860px" />{find.badge && <span className="product-card__badge">{find.badge}</span>}</div>
        <div className="find-top__text">
          <p className="card-eyebrow">{[find.brand, find.productType, find.tier && TIER_LABELS[find.tier]].filter(Boolean).join(' · ') || shelfText(text, shelf).name}</p>
          <h1>{cardTitle(find.title)}</h1>
          {lead && <p className="find-top__lead">{lead}</p>}
          {find.pickNote && (
            <figure className="pick-note"><figcaption className="card-eyebrow text-red">Why we picked it</figcaption><blockquote>{find.pickNote}</blockquote></figure>
          )}
          {quick.length > 0 && <dl className="fact-grid fact-grid--big">{quick.map(f => <div key={f.name}><dt>{f.name}</dt><dd>{f.value}</dd></div>)}</dl>}
          <div ref={acts} className="find-top__acts">
            {buy}
            <FindSave product={find} />
            <button type="button" className="icon-btn" aria-label="Share this find" title="Share this find"
              onClick={() => void shareLink(`${window.location.origin}${findPath(find)}`, find.title, toast, 'Link copied. Paste it anywhere to share this find.')}><Share2 size={18} aria-hidden="true" /></button>
          </div>
          <div role="status" className="find-top__fine">
            {!outbound.state ? 'Prices and availability are shown on Amazon and may change. Opens in a new tab.'
              : outbound.state.status === 'blocked' && outbound.state.url
                ? <a className="btn" href={outbound.state.url} target="_blank" rel="noopener noreferrer">Popup blocked. Open Amazon <ExternalLink size={16} /></a>
                : opening ? 'Opening Amazon…' : 'Opened in a new tab.'}
          </div>
        </div>
      </article>

      <nav className="section-links" aria-label="On this page"><div>
        {shown.map(p => <a key={p.id} href={`#${p.id}`} aria-current={current === p.id || undefined}
          onClick={e => { e.preventDefault(); document.getElementById(p.id)?.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth' }); }}>{p.title}</a>)}
      </div></nav>

      {has('details') && (
        <Section id="details" title="Details">
          {cardTitle(find.title) !== find.title && <p className="find-full-title">{find.title}</p>}
          {rows.length > 0 && <dl className="spec-sheet">{rows.map((r, i) => <div key={i}><dt>{r.name}</dt><dd>{r.value}</dd></div>)}</dl>}
          {prose.map((p, i) => <p key={i} className="find-prose">{p}</p>)}
        </Section>
      )}
      {has('levels') && (
        <Section id="levels" title="Compare levels">
          <div className="level-table" role="region" aria-label="Comparison table" tabIndex={0}>
            <table>
              <thead><tr><td />{levels.map(p => (
                <th key={p.id} scope="col" className={p === find ? 'is-here' : undefined}>
                  {p === find ? <span className="level-table__photo"><ProductImage src={p.imageUrl} fit={p.imageFit} title={p.title} compact lazy sizes="260px" /></span> : <Link to={findPath(p)} state={{ from }} className="level-table__photo" tabIndex={-1} aria-hidden="true"><ProductImage src={p.imageUrl} fit={p.imageFit} title={p.title} compact lazy sizes="260px" /></Link>}
                  <span className="card-eyebrow">{TIER_LABELS[p.tier!]}{p === find && ' · This one'}</span>
                  {p === find ? <span className="level-table__name">{cardTitle(p.title)}</span> : <Link to={findPath(p)} state={{ from }} className="level-table__name">{cardTitle(p.title)}</Link>}
                </th>
              ))}</tr></thead>
              <tbody>{compareRows(levels).filter(r => r.key !== 'tier').map(r => (
                <tr key={r.key} className={r.differs ? undefined : 'is-same'}><th scope="row">{r.name}</th>{r.values.map((v, i) => <td key={levels[i]!.id}>{v ?? <span aria-label="Not listed">–</span>}</td>)}</tr>
              ))}</tbody>
            </table>
          </div>
          <p className="fine-print">Rows that are the same at every level are greyed out.</p>
        </Section>
      )}
      {has('size') && size && (
        <Section id="size" title="Size">
          <div className="size-row">
            <SizeDrawing find={find} size={size} title={cardTitle(find.title)} />
            <div><p className="size-row__lead">{size.width} cm wide and {size.height} cm {size.flat ? 'long' : 'tall'}.</p>
              <p className="text-muted-fg">Hold a sheet of A4 where it will go. If the sheet looks right, you already know the scale. The outline is its full width and height.</p></div>
          </div>
        </Section>
      )}
      {has('in-a-setup') && (
        <Section id="in-a-setup" title="See it in a setup">
          <div className="photo-wall">{setups.slice(0, 2).map(s => <SetupTile key={s.id} setup={s} products={products} as="h3" />)}</div>
        </Section>
      )}
      <Section id="questions" title="Questions">
        <div className="answers">{QUESTIONS.map(([q, a], i) => (
          <details key={q} className="answer"><summary><span aria-hidden="true">{String(i + 1).padStart(2, '0')}</span>{q}<Plus size={20} aria-hidden="true" /></summary><p>{a}</p></details>
        ))}</div>
      </Section>
      {has('next') && (
        <Section id="next" title={next.title} action={<Link to={`/browse?shelf=${shelf}`} className="text-link">More on this shelf <ArrowRight size={16} aria-hidden="true" /></Link>}>
          <div className="find-grid find-grid--row">{next.finds.map(p => <ProductCard key={p.id} product={p} />)}</div>
        </Section>
      )}
      <p className="mt-10 text-xs text-muted-fg">As an Amazon Associate, Raccoon Hub earns from qualifying purchases.</p>

      <div className={`buy-bar ${away ? 'is-on' : ''}`} inert={!away}>
        <span className="thumb"><ProductImage src={find.imageUrl} fit={find.imageFit} title={find.title} compact /></span>
        <strong>{cardTitle(find.title)}</strong>
        {buy}
      </div>
    </PublicPage>
  );
}

function Section({ id, title, action, children }: { id: string; title: string; action?: React.ReactNode; children: React.ReactNode }) {
  return (
    <section id={id} className="find-section" aria-labelledby={`${id}-title`}>
      <div className="section-head"><h2 id={`${id}-title`}>{title}<span className="text-red">.</span></h2>{action}</div>
      {children}
    </section>
  );
}

/** The section under the sticky link row, for the red underline. */
function useCurrentSection(ids: string) {
  const [current, setCurrent] = useState('');
  useEffect(() => {
    let frame = 0;
    const list = ids.split(' ');
    const update = () => {
      frame = 0;
      let on = '';
      for (const id of list) if ((document.getElementById(id)?.getBoundingClientRect().top ?? Infinity) < 260) on = id;
      if (window.scrollY + window.innerHeight >= document.documentElement.scrollHeight - 4) on = list.at(-1)!;
      setCurrent(on);
    };
    const schedule = () => { frame ||= requestAnimationFrame(update); };
    window.addEventListener('scroll', schedule, { passive: true });
    return () => { window.removeEventListener('scroll', schedule); cancelAnimationFrame(frame); };
  }, [ids]);
  return current;
}
