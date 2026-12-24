import { useMemo, useState } from 'react';
import { Link, useParams, useSearchParams } from 'react-router';
import { ArrowRight, BookmarkCheck, BookmarkPlus, Share2 } from 'lucide-react';
import type { PublicProduct } from '../../shared/types';
import { findPath } from '../../shared/finds';
import { findsIn, setupPath, type PublicSetup } from '../../shared/setups';
import { ROOM_KEYS, isRoom, type Room } from '../../shared/shelves';
import { roomText } from '../../shared/siteText';
import { cardSummary, cardTitle } from '../lib/discovery';
import { usePageMeta } from '../lib/pageMeta';
import { shareLink } from '../lib/share';
import { useSiteText } from '../lib/siteText';
import { useStashLists } from '../lib/stash';
import { useCatalog } from '../lib/useCatalog';
import { useLayoutMorph } from '../lib/useLayoutMorph';
import { useSetups } from '../lib/useSetups';
import { CatalogStatus, PublicPage } from '../components/PublicPage';
import { SaveDisc } from '../components/ProductCard';
import { ProductImage } from '../components/ProductImage';
import { PointedPhoto, SetupTile } from '../components/Setup';
import { Swap } from '../components/Tabs';
import { Title } from '../components/Title';
import { useToast } from '../components/Toasts';
import { NotFound } from './NotFound';

/** The catalog and the setups together: both must be here before a setup can be drawn. */
function useSetupPage() {
  const catalog = useCatalog(), list = useSetups();
  const text = useSiteText();
  const error = catalog.error || list.error;
  const waiting = !catalog.products || list.loading;
  return {
    products: catalog.products ?? [], setups: list.setups, text,
    status: error || waiting ? <CatalogStatus products={null} error={error} retry={() => { catalog.retry(); list.retry(); }} empty="" /> : null,
  };
}

/** /setups: every published setup as a photo, filtered by room. */
export function SetupsPage() {
  const { products, setups, text, status } = useSetupPage();
  usePageMeta(`${text.setupsTitle} — Raccoon Hub`, text.setupsLine);
  const [params, setParams] = useSearchParams();
  const rooms = ROOM_KEYS.filter(r => setups.some(s => s.room === r));
  const asked = params.get('room');
  const room = isRoom(asked) && rooms.includes(asked) ? asked : null;
  const list = room ? setups.filter(s => s.room === room) : setups;
  const pick = (r: Room | null) => setParams(r ? { room: r } : {}, { replace: true, preventScrollReset: true });
  useLayoutMorph();
  return (
    <PublicPage>
      <header className="page-top">
        <h1><Title>{text.setupsTitle}</Title></h1>
        <p>{text.setupsLine}</p>
        {rooms.length > 1 && (
          <div className="chip-row chip-row--scroll" role="group" aria-label="Room">
            <button type="button" className="chip-btn" aria-pressed={!room} onClick={() => pick(null)}>All<small>{setups.length}</small></button>
            {rooms.map(r => <button key={r} type="button" className="chip-btn" aria-pressed={room === r} onClick={() => pick(r)}>{roomText(text, r).name}<small>{setups.filter(s => s.room === r).length}</small></button>)}
          </div>
        )}
      </header>
      {status ?? (list.length === 0 ? (
        <div className="nothing">
          <img src="/art/video-concept/raccoon-picks-box-720.webp" alt="" width={604} height={720} decoding="async" draggable={false} />
          <h2>Still arranging the furniture</h2><p>There are no setups yet. The finds are ready, though.</p><Link to="/browse" className="btn btn-primary">See all finds</Link>
        </div>
      ) : (
        <Swap id={room ?? 'all'} order={room ? rooms.indexOf(room) + 1 : 0} className={`photo-wall ${list.length % 2 ? 'photo-wall--odd' : ''}`}>
          {list.map(s => <SetupTile key={s.id} setup={s} products={products} />)}
        </Swap>
      ))}
    </PublicPage>
  );
}

/** /setups/<slug>: the photo and, beside it, every find in it. */
export function SetupPage() {
  const { setup: slug } = useParams();
  const { products, setups, status } = useSetupPage();
  if (status) return <PublicPage>{status}</PublicPage>;
  const setup = setups.find(s => s.slug === slug);
  return setup ? <SetupView key={setup.id} setup={setup} setups={setups} products={products} /> : <NotFound />;
}

function SetupView({ setup, setups, products }: { setup: PublicSetup; setups: readonly PublicSetup[]; products: readonly PublicProduct[] }) {
  const text = useSiteText();
  const toast = useToast();
  const stash = useStashLists();
  usePageMeta(`${setup.title} — Raccoon Hub`, setup.line || setup.story || text.setupsLine);
  const items = useMemo(() => findsIn(setup, products), [setup, products]);
  const [hot, setHot] = useState<string | null>(null);
  const room = roomText(text, setup.room);
  const unsaved = items.map(i => i.find.id).filter(id => !stash.saved.has(id));
  // The next ones in the same room first, then the rest.
  const more = [...setups.filter(s => s !== setup && s.room === setup.room), ...setups.filter(s => s.room !== setup.room)].slice(0, 3);

  const saveAll = () => {
    const id = stash.create(setup.title, unsaved);
    if (!id) { toast('error', 'That’s 20 lists, the most this browser keeps. Delete one first.'); return; }
    toast('success', `Saved ${unsaved.length} ${unsaved.length === 1 ? 'find' : 'finds'} to “${setup.title}”.`, { label: 'Undo', run: () => stash.remove(id) });
  };

  return (
    <PublicPage>
      <nav aria-label="Breadcrumb" className="crumbs"><Link to="/setups">{text.setupsTitle.replace(/[.?!]$/, '')}</Link><span aria-hidden="true">/</span><Link to={`/rooms/${setup.room}`}>{room.name}</Link></nav>
      <article className="setup-page">
        <div className="setup-page__photo"><PointedPhoto setup={setup} items={items} hot={hot} onHot={setHot} /></div>
        <div className="setup-page__text">
          <h1><Title>{setup.title}</Title></h1>
          {setup.line && <p className="setup-page__line">{setup.line}</p>}
          {setup.story && <p className="setup-page__story">{setup.story}</p>}
          <h2>In this setup <small>{items.length}</small></h2>
          <ol className="setup-finds">
            {items.map(({ find, x, note }, i) => (
              <li key={find.id} className={hot === find.id ? 'is-hot' : undefined} onPointerEnter={() => setHot(find.id)} onPointerLeave={() => setHot(null)}>
                <span className="thumb"><ProductImage src={find.imageUrl} fit={find.imageFit} title={find.title} compact />{x !== null && setup.photoUrl && <b aria-hidden="true">{i + 1}</b>}</span>
                <span className="setup-finds__text"><Link to={findPath(find)}>{cardTitle(find.title)}</Link><small>{note || cardSummary(find)}</small></span>
                <SaveDisc product={find} />
              </li>
            ))}
          </ol>
          <div className="setup-page__acts">
            <button type="button" className="btn btn-primary" disabled={!unsaved.length} onClick={saveAll}>
              {unsaved.length ? <><BookmarkPlus size={18} aria-hidden="true" /> Save {unsaved.length === items.length ? `all ${items.length}` : `the other ${unsaved.length}`}</> : <><BookmarkCheck size={18} aria-hidden="true" /> All saved</>}
            </button>
            <button type="button" className="icon-btn" aria-label="Share this setup" title="Share this setup"
              onClick={() => void shareLink(`${window.location.origin}${setupPath(setup.slug)}`, setup.title, toast, 'Link copied. Paste it anywhere to share this setup.')}><Share2 size={18} aria-hidden="true" /></button>
          </div>
        </div>
      </article>
      {more.length > 0 && (
        <section className="home-section" aria-labelledby="more-title">
          <div className="section-head"><h2 id="more-title">More setups<span className="text-red">.</span></h2><Link to="/setups" className="text-link">All {setups.length} <ArrowRight size={16} aria-hidden="true" /></Link></div>
          <div className="photo-row">{more.map(s => <SetupTile key={s.id} setup={s} products={products} as="h3" />)}</div>
        </section>
      )}
    </PublicPage>
  );
}
