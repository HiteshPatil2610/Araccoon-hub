import { useEffect, useLayoutEffect, useMemo, useRef, useState, type CSSProperties } from 'react';
import { Link, useParams, useSearchParams } from 'react-router';
import { ArrowLeft, ArrowRight, BookmarkCheck, BookmarkPlus, Moon, Sun } from 'lucide-react';
import type { PublicProduct } from '../../shared/types';
import { findPath } from '../../shared/finds';
import { TIER_LABELS } from '../../shared/productFacts';
import { ROOMS, factsOf, isRoom, type Room } from '../../shared/shelves';
import { STEPS, fillSetup, readyRooms, readySetups, setupById, type Setup } from '../../shared/setups';
import { SETUPS_META } from '../../shared/sitePages';
import { cardTitle } from '../lib/discovery';
import { usePageMeta } from '../lib/pageMeta';
import { useSetupChoices } from '../lib/setupChoices';
import { useSiteText } from '../lib/siteText';
import { useStashLists } from '../lib/stash';
import { useCatalog } from '../lib/useCatalog';
import { useLayoutMorph } from '../lib/useLayoutMorph';
import { CatalogStatus, PublicPage } from '../components/PublicPage';
import { SaveDisc } from '../components/ProductCard';
import { ProductImage } from '../components/ProductImage';
import { Scene, SetupPoster } from '../components/Rooms';
import { Swap } from '../components/Tabs';
import { useToast } from '../components/Toasts';
import { NotFound } from './NotFound';

/** /setups: every themed setup that has enough finds, filtered by room. */
export function SetupsPage() {
  usePageMeta(SETUPS_META.title, SETUPS_META.description);
  const { products, error, retry } = useCatalog();
  const text = useSiteText();
  const [params, setParams] = useSearchParams();
  const { chosen } = useSetupChoices();
  const ready = useMemo(() => readySetups(products ?? []), [products]);
  const rooms = useMemo(() => readyRooms(ready), [ready]);
  const asked = params.get('room');
  const room = isRoom(asked) && rooms.includes(asked) ? asked : null;
  const list = room ? ready.filter(s => s.room === room) : ready;
  // The table reads side by side only within one room; "All" shows the room with the most to compare.
  const compared = room ? list : ready.filter(s => s.room === rooms.find(r => ready.filter(x => x.room === r).length > 1));
  const pick = (r: Room | null) => setParams(r ? { room: r } : {}, { replace: true, preventScrollReset: true });
  useLayoutMorph();
  return (
    <PublicPage>
      <header className="browse-top browse-top--stack">
        <h1>Themed setups<span className="text-red">.</span></h1>
        <p>Each one is built around a single mood. Open one to see where everything goes and swap what you like.</p>
        {rooms.length > 1 && (
          <div className="chip-row chip-row--scroll" role="group" aria-label="Room">
            <button type="button" className="chip-btn" aria-pressed={!room} onClick={() => pick(null)}>All<small>{ready.length}</small></button>
            {rooms.map(r => <button key={r} type="button" className="chip-btn" aria-pressed={room === r} onClick={() => pick(r)}>{ROOMS[r].name}<small>{ready.filter(s => s.room === r).length}</small></button>)}
          </div>
        )}
      </header>
      <CatalogStatus products={products} error={error} retry={retry} empty={text.emptyCatalog} />
      {!!products?.length && !ready.length && <div className="nothing"><h2>Still digging</h2><p>There are not enough finds to furnish a room yet.</p><Link to="/browse" className="btn btn-primary">See all finds</Link></div>}
      {products && ready.length > 0 && (
        <>
          <Swap id={room ?? 'all'} order={room ? rooms.indexOf(room) + 1 : 0} className={`poster-wall poster-wall--${Math.min(list.length, 5)}`}>
            {list.map(s => <SetupPoster key={s.id} setup={s} places={fillSetup(s, products, chosen(s.id))} />)}
          </Swap>
          {compared.length > 1 && <SetupTable setups={compared} products={products} />}
        </>
      )}
    </PublicPage>
  );
}

function SetupTable({ setups, products }: { setups: readonly Setup[]; products: readonly PublicProduct[] }) {
  const { chosen } = useSetupChoices();
  const filled = setups.map(s => fillSetup(s, products, chosen(s.id)));
  const names = [...new Set(filled.flatMap(places => places.filter(p => p.find).map(p => p.slot.name)))];
  return (
    <section className="home-section" aria-labelledby="table-title">
      <div className="section-head"><h2 id="table-title">What goes in each<span className="text-red">.</span></h2></div>
      <div className="level-table level-table--setups" role="region" aria-label="What goes in each setup" tabIndex={0}>
        <table>
          <thead><tr><td />{setups.map(s => <th key={s.id} scope="col"><Link to={`/setups/${s.id}`} className="level-table__name">{s.title}</Link></th>)}</tr></thead>
          <tbody>{names.map(name => (
            <tr key={name}><th scope="row">{name}</th>{filled.map((places, i) => {
              const find = places.find(p => p.slot.name === name)?.find;
              return <td key={setups[i]!.id}>{find ? <Link to={findPath(find)}>{cardTitle(find.title)}</Link> : <span className="text-muted-fg" aria-label="Not used">–</span>}</td>;
            })}</tr>
          ))}</tbody>
        </table>
      </div>
    </section>
  );
}

/** /setups/<id>: one room, built in three steps, with every place swappable. */
export function SetupPage() {
  const { setup: id } = useParams();
  const setup = setupById(id);
  const { products, error, retry } = useCatalog();
  const text = useSiteText();
  if (!setup) return <NotFound />;
  if (!products?.length) return <PublicPage><SetupMeta setup={setup} /><CatalogStatus products={products} error={error} retry={retry} empty={text.emptyCatalog} /></PublicPage>;
  return <PublicPage><SetupMeta setup={setup} /><SetupView key={setup.id} setup={setup} products={products} /></PublicPage>;
}

function SetupMeta({ setup }: { setup: Setup }) {
  usePageMeta(`${setup.title} — Raccoon Hub`, setup.line);
  return null;
}

const STEP_LINES = ['Enough to make the room work.', 'Comfort and order, once the basics are in.', 'The finishing touches.'];

function SetupView({ setup, products }: { setup: Setup; products: readonly PublicProduct[] }) {
  const [params] = useSearchParams();
  const { chosen, choose } = useSetupChoices();
  const stash = useStashLists();
  const toast = useToast();
  const ready = useMemo(() => readySetups(products), [products]);
  const places = fillSetup(setup, products, chosen(setup.id));
  const filled = places.filter(p => p.find);
  // A link from a find's page opens on that find, already in its place.
  const asked = params.get('find');
  const arriving = asked ? places.find(p => p.options.some(f => f.id.startsWith(asked))) : undefined;
  const [step, setStep] = useState(3);
  const [at, setAt] = useState(arriving?.slot.key ?? filled[0]?.slot.key ?? '');
  const [dropped, setDropped] = useState<string | null>(null);
  const [lit, setLit] = useState(true);
  useLayoutEffect(() => {
    const find = arriving?.options.find(f => f.id.startsWith(asked!));
    if (arriving && find && arriving.find?.id !== find.id) choose(setup.id, arriving.slot.key, find.id);
  }, []); // once, for the address this page opened with

  const current = filled.find(p => p.slot.key === at) ?? filled[0];
  const missing = places.filter(p => !p.find);
  const upTo = (n: number) => filled.filter(p => p.slot.step <= n).length;
  const inView = filled.filter(p => p.slot.step <= step).map(p => p.find!.id);
  const unsaved = inView.filter(f => !stash.saved.has(f));

  // On phones the scene is wider than the screen: bring the chosen place to the middle.
  const scroller = useRef<HTMLDivElement>(null);
  const first = useRef(true);
  const x = current?.slot.point[0] ?? 800;
  useEffect(() => {
    const el = scroller.current;
    const behavior = first.current || matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth';
    first.current = false;
    if (el && el.scrollWidth > el.clientWidth) el.scrollTo({ left: el.scrollWidth * x / 1600 - el.clientWidth / 2, behavior });
  }, [x]);

  const saveAll = () => {
    const id = stash.create(setup.title, unsaved);
    if (!id) { toast('error', 'That’s 20 lists, the most this browser keeps. Delete one first.'); return; }
    toast('success', `Saved ${unsaved.length} finds to “${setup.title}”.`, { label: 'Undo', run: () => stash.remove(id) });
  };
  const swapTo = (find: PublicProduct) => { if (current && find.id !== current.find!.id) { choose(setup.id, current.slot.key, find.id); setDropped(current.slot.key); } };

  const mates = ready.filter(s => s.room === setup.room);
  const others = readyRooms(ready).filter(r => r !== setup.room).map(r => ready.find(s => s.room === r)!).slice(0, 3);
  const more = others.length ? others : mates.filter(s => s !== setup).slice(0, 3);
  const Light = lit ? Sun : Moon;

  return (
    <>
      <nav className="chip-row chip-row--scroll" aria-label="Setups">
        <Link to="/setups" className="text-link"><ArrowLeft size={16} aria-hidden="true" /> All setups</Link>
        {mates.length > 1 && mates.map(s => <Link key={s.id} to={`/setups/${s.id}`} replace className="chip-btn" aria-current={s === setup ? 'page' : undefined}>{s.title}</Link>)}
      </nav>
      <header className="browse-top browse-top--setup">
        <div><h1>{setup.title}<span className="text-red">.</span></h1><p>{setup.line}</p></div>
        {filled.length > 0 && (
          <div className="setup-tools">
            <div className="segmented" role="group" aria-label="How much of the setup to show" style={{ '--at': step - 1, '--of': 3 } as CSSProperties}>
              {STEPS.map((name, i) => <button key={name} type="button" aria-pressed={step === i + 1} onClick={() => {
                setDropped(null); setStep(i + 1);
                if (current && current.slot.step > i + 1) setAt(filled[0]!.slot.key);
              }}>{name}<small>{upTo(i + 1)}</small></button>)}
            </div>
            <button type="button" className="chip-btn" aria-pressed={lit} onClick={() => setLit(!lit)}><Light size={16} aria-hidden="true" /> {setup.daylight ? 'Daylight' : 'Lights'}</button>
            <button type="button" className="btn btn-sun" disabled={!unsaved.length} onClick={saveAll}>
              {unsaved.length ? <><BookmarkPlus size={18} aria-hidden="true" /> Save {unsaved.length === inView.length ? 'all ' : ''}{unsaved.length}</> : <><BookmarkCheck size={18} aria-hidden="true" /> All saved</>}
            </button>
          </div>
        )}
      </header>

      {!current ? (
        <div className="nothing"><h2>Still digging for this room</h2><p>None of our finds fits here yet.</p><Link to="/browse" className="btn btn-primary">See all finds</Link></div>
      ) : (
        <>
          <div className={`studio ${lit ? 'is-lit' : ''}`}>
            <div ref={scroller} className="studio__scene">
              <div className="room-picture">
                <Scene setup={setup} places={places} upTo={step} dropped={dropped} />
                {filled.map((p, i) => (
                  <button key={p.slot.key} type="button" className={`spot ${p.slot.step > step ? 'is-off' : ''}`} aria-pressed={p === current} aria-label={`${p.slot.name}: ${cardTitle(p.find!.title)}`}
                    style={{ left: `${p.slot.point[0] / 16}%`, top: `${p.slot.point[1] / 9}%` }} onClick={() => setAt(p.slot.key)}><span>{i + 1}</span></button>
                ))}
              </div>
            </div>
            <div className="studio__detail" aria-live="polite">
              <Swap id={`${current.slot.key}-${current.find!.id}`} order={filled.indexOf(current) * 100 + current.options.indexOf(current.find!)} className="studio__card">
                <div className="studio__photo"><ProductImage src={current.find!.imageUrl} title={current.find!.title} /></div>
                <div>
                  <p className="card-eyebrow">{current.slot.name}{current.find!.tier && ` · ${TIER_LABELS[current.find!.tier]}`}</p>
                  <h2>{cardTitle(current.find!.title)}</h2>
                  <p>{current.slot.why}</p>
                  <dl className="mini-facts">{factsOf(current.find!).filter(f => f.value.length <= 40).slice(0, current.options.length > 1 ? 2 : 4).map(f => <div key={f.name}><dt>{f.name}</dt><dd>{f.value}</dd></div>)}</dl>
                </div>
              </Swap>
              {current.options.length > 1 && (
                <div className="swap-it" role="group" aria-label={`Swap the ${current.slot.name.toLowerCase()}`}>
                  <span className="card-eyebrow">Swap it</span>
                  <div>{current.options.slice(0, 6).map(f => (
                    <button key={f.id} type="button" className="thumb" aria-pressed={f.id === current.find!.id} aria-label={cardTitle(f.title)} title={cardTitle(f.title)} onClick={() => swapTo(f)}><ProductImage src={f.imageUrl} title={f.title} compact /></button>
                  ))}</div>
                </div>
              )}
              <div className="studio__go"><Link to={findPath(current.find!)} className="btn btn-primary">View details</Link><SaveDisc product={current.find!} /></div>
            </div>
          </div>
          {missing.length > 0 && <p className="still-digging">Still digging for: {missing.map(p => p.slot.name.toLowerCase()).join(', ')}.</p>}

          <section className="home-section" aria-labelledby="steps-title">
            <div className="section-head"><div><h2 id="steps-title">Build it in three steps<span className="text-red">.</span></h2><p>Stop after any step and the room still works.</p></div></div>
            <ol className="steps">
              {STEPS.map((name, i) => {
                const items = filled.filter(p => p.slot.step === i + 1);
                return items.length > 0 && (
                  <li key={name}>
                    <h3>{i + 1}. {name}</h3><p>{STEP_LINES[i]}</p>
                    <ul>{items.map(({ slot, find }) => (
                      <li key={slot.key} className="line-item">
                        <span className="thumb"><ProductImage src={find!.imageUrl} title={find!.title} compact lazy /></span>
                        <span className="line-item__text"><small>{slot.name}</small><Link to={findPath(find!)}>{cardTitle(find!.title)}</Link></span>
                        <SaveDisc product={find!} />
                      </li>
                    ))}</ul>
                  </li>
                );
              })}
            </ol>
          </section>
        </>
      )}
      <section className="home-section" aria-labelledby="why-title">
        <div className="section-head"><h2 id="why-title">Why it works<span className="text-red">.</span></h2></div>
        <div className="rules">{setup.rules.map(([title, line]) => <div key={title}><h3>{title}</h3><p>{line}</p></div>)}</div>
      </section>
      {more.length > 0 && (
        <section className="home-section" aria-labelledby="more-title">
          <div className="section-head"><h2 id="more-title">{others.length ? 'Other rooms' : 'More setups'}<span className="text-red">.</span></h2><Link to="/setups" className="text-link">All setups <ArrowRight size={16} aria-hidden="true" /></Link></div>
          <div className="poster-row">{more.map(s => <SetupPoster key={s.id} setup={s} places={fillSetup(s, products, chosen(s.id))} />)}</div>
        </section>
      )}
    </>
  );
}
