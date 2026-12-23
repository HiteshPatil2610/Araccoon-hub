import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router';
import { ArrowRight, Check, RotateCcw, X } from 'lucide-react';
import type { PublicProduct } from '../../shared/types';
import { findPath } from '../../shared/finds';
import { ROOMS, SHELVES, factsOf, isRoom, isShelf } from '../../shared/shelves';
import { fillSetup, readySetups, setupsWith } from '../../shared/setups';
import { FINDER_META } from '../../shared/sitePages';
import { ANY, answerLabel, applyAnswers, nextQuestion, parseAnswers, type Answer, type Question } from '../lib/finder';
import { cardTitle } from '../lib/discovery';
import { usePageMeta } from '../lib/pageMeta';
import type { OutboundSource } from '../lib/outbound';
import { shelfList } from '../lib/shelfList';
import { useSiteText } from '../lib/siteText';
import { useCatalog } from '../lib/useCatalog';
import { CatalogStatus, PublicPage } from '../components/PublicPage';
import { ProductCard } from '../components/ProductCard';
import { ProductImage } from '../components/ProductImage';
import { FindSave } from '../components/ListPicker';
import { Scene, SetupPoster, TypeDrawing } from '../components/Rooms';
import { Swap } from '../components/Tabs';

const FROM_FINDER: OutboundSource = { source: 'finder', medium: 'finder_result' };
/** The crate draws this many finds; the number above it always counts them all. */
const CRATE = 42;
const count = (n: number) => `${n} ${n === 1 ? 'find' : 'finds'}`;

/** /finder: up to four questions. Answers live in the address, so Back undoes one and a result can be shared. */
export function FinderPage() {
  usePageMeta(FINDER_META.title, FINDER_META.description);
  const { products, error, retry } = useCatalog();
  const text = useSiteText();
  return (
    <PublicPage>
      {products?.length ? <Finder products={products} /> : <CatalogStatus products={products} error={error} retry={retry} empty={text.emptyCatalog} />}
    </PublicPage>
  );
}

function Finder({ products }: { products: readonly PublicProduct[] }) {
  const [params, setParams] = useSearchParams();
  const answers = useMemo(() => parseAnswers(params, products), [params, products]);
  const pool = useMemo(() => applyAnswers(products, answers), [products, answers]);
  const question = useMemo(() => nextQuestion(products, answers), [products, answers]);
  const [pointed, setPointed] = useState<string | null>(null);
  const go = (next: readonly Answer[]) => { setPointed(null); setParams(new URLSearchParams(next.map(a => [a.key, a.value]))); };

  // Each step replaces the last, so move focus to it: the reader hears the new question or the result.
  const panel = useRef<HTMLDivElement>(null);
  const first = useRef(true);
  const id = answers.map(a => `${a.key}=${a.value}`).join('&') || 'start';
  useEffect(() => {
    if (first.current) { first.current = false; return; }
    panel.current?.focus({ preventScroll: true });
  }, [id]);

  const trail = answers.length > 0 && (
    <div className="chip-row trail" role="group" aria-label="Your answers">
      {answers.map((a, i) => <button key={a.key} type="button" className="chip-btn" aria-label={`Change answer: ${answerLabel(a)}`} onClick={() => go(answers.slice(0, i))}>{answerLabel(a)}<X size={14} aria-hidden="true" /></button>)}
      <button type="button" className="text-link" onClick={() => go([])}><RotateCcw size={16} aria-hidden="true" /> Start again</button>
    </div>
  );

  if (!question) {
    return <div ref={panel} tabIndex={-1} className="finder-panel">{trail}<Swap id={id} order={answers.length}><Result products={products} answers={answers} pool={pool} /></Swap></div>;
  }
  const hint = pointed ? new Set(applyAnswers(pool, [{ key: question.key, value: pointed }]).map(p => p.id)) : null;
  return (
    <div className="finder">
      <div ref={panel} tabIndex={-1} className="finder-panel">
        {trail || <p className="card-eyebrow trail">A few taps, one good find</p>}
        <Swap id={id} order={answers.length}>
          <h1>{question.title}</h1>
          <div className="options" onPointerLeave={() => setPointed(null)}>
            {question.options.map(o => (
              <button key={o.value} type="button" className="option" onClick={() => go([...answers, { key: question.key, value: o.value }])}
                onPointerEnter={e => { if (e.pointerType === 'mouse') setPointed(o.value); }} onFocus={() => setPointed(o.value)} onBlur={() => setPointed(null)}>
                <OptionPicture question={question} value={o.value} products={products} />
                <span><strong>{o.label}</strong>{o.line && <small>{o.line}</small>}</span>
                <b aria-label={count(o.count)}>{o.count}</b>
              </button>
            ))}
            <button type="button" className="option option--any" onClick={() => go([...answers, { key: question.key, value: ANY }])}>
              <span><strong>{question.any}</strong><small>Keep all {pool.length} in the box</small></span>
            </button>
          </div>
        </Swap>
      </div>
      <aside className="crate" aria-hidden="true">
        <div className="crate__head"><p><strong>{hint ? hint.size : pool.length}</strong>{(hint ? hint.size : pool.length) === 1 ? 'find' : 'finds'} {hint ? 'if you pick this' : 'left in the box'}</p>
          <img src="/art/video-concept/raccoon-picks-box-720.webp" alt="" width={604} height={720} decoding="async" draggable={false} /></div>
        <ul>{products.slice(0, CRATE).map(p => (
          <li key={p.id} className={!pool.includes(p) ? 'is-out' : hint && !hint.has(p.id) ? 'is-dim' : undefined}><ProductImage src={p.imageUrl} title={p.title} compact lazy /></li>
        ))}</ul>
      </aside>
    </div>
  );
}

/** A room for rooms, a find's own photo for shelves, a drawing for kinds. */
function OptionPicture({ question, value, products }: { question: Question; value: string; products: readonly PublicProduct[] }) {
  if (question.key === 'type') return <span className="thumb thumb--drawn"><TypeDrawing type={value} /></span>;
  if (question.key === 'shelf' && isShelf(value)) {
    return <span className="thumb"><ProductImage src={shelfList(products).find(s => s.key === value)?.finds.find(f => f.imageUrl)?.imageUrl ?? ''} title={SHELVES[value].name} compact /></span>;
  }
  if (question.key === 'room') {
    const setup = readySetups(products).find(s => s.room === value);
    return setup ? <span className="room-picture"><Scene setup={setup} places={fillSetup(setup, products)} /></span> : null;
  }
  return null;
}

function Result({ products, answers, pool }: { products: readonly PublicProduct[]; answers: readonly Answer[]; pool: readonly PublicProduct[] }) {
  const top = pool[0]!;
  const rest = pool.slice(1);
  // Nothing else fits: widen by dropping the last answers until something of the same kind turns up.
  const close = rest.length ? [] : products.filter(p => p !== top && p.productType !== null && p.productType === top.productType);
  const also = (rest.length ? rest : close).slice(0, 2);
  const room = answers.find(a => a.key === 'room')?.value;
  const setups = setupsWith(readySetups(products), top);
  const setup = setups.find(s => s.room === room) ?? setups[0];
  const slot = setup?.slots.find(s => s.types.includes(top.productType ?? ''));
  const why = [
    ...answers.filter(a => a.value !== ANY && a.key !== 'shelf').map(a => (a.key === 'room' && isRoom(a.value) ? `Suits ${ROOMS[a.value].of}` : a.key === 'tier' ? `${answerLabel(a)} level` : answerLabel(a))),
    ...factsOf(top).filter(f => f.value.length <= 44).map(f => `${f.name}: ${f.value}`),
  ].slice(0, 4);
  const browse = new URLSearchParams(answers.filter(a => a.value !== ANY).map(a => [a.key, a.value]));
  return (
    <>
      <div className="result">
        <div className="find-top__photo"><ProductImage src={top.imageUrl} title={top.title} /></div>
        <div>
          <p className="card-eyebrow">We dug. You found {pool.length > 1 ? pool.length : 'it'}</p>
          <h1>{cardTitle(top.title)}</h1>
          {top.pickNote && <p className="find-top__lead">{top.pickNote}</p>}
          <ul className="because">{why.map(w => <li key={w}><Check size={18} aria-hidden="true" />{w}</li>)}</ul>
          <div className="find-top__acts"><Link to={findPath(top)} state={{ from: FROM_FINDER }} className="btn btn-primary btn-buy">View details <ArrowRight size={18} aria-hidden="true" /></Link><FindSave product={top} /></div>
        </div>
      </div>
      {(also.length > 0 || setup) && (
        <div className="after-result">
          {also.length > 0 && (
            <section aria-labelledby="also-title">
              <div className="section-head"><h2 id="also-title">{rest.length ? 'Also fits' : 'Close to it'}</h2>
                {rest.length > 2 && <Link to={`/browse?${browse}`} className="text-link">See all {pool.length} <ArrowRight size={16} aria-hidden="true" /></Link>}</div>
              <div className="find-grid find-grid--two">{also.map(p => <ProductCard key={p.id} product={p} from={FROM_FINDER} />)}</div>
            </section>
          )}
          {setup && slot && (
            <section aria-labelledby="result-room"><div className="section-head"><h2 id="result-room">See it in a room</h2></div>
              <SetupPoster setup={setup} find={top} places={fillSetup(setup, products, { [slot.key]: top.id })} /></section>
          )}
        </div>
      )}
    </>
  );
}
