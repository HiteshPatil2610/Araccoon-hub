import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { Link } from 'react-router';
import type { PublicProduct } from '../../shared/types';
import { findPath } from '../../shared/finds';
import { findsIn, setupPath, type PlacedFind, type PublicSetup } from '../../shared/setups';
import { smallerCopies } from '../lib/imageSizes';
import { cardTitle } from '../lib/discovery';
import { ProductImage } from './ProductImage';

type Placed = PlacedFind<PublicProduct>;

/** Real product photos side by side: stands in for a room photo the owner has not added yet. */
export function FindBoard({ finds, lazy = true }: { finds: readonly PublicProduct[]; lazy?: boolean }) {
  const shown = finds.filter(f => f.imageUrl).slice(0, finds.length > 4 ? 5 : 4);
  return <span className={`find-board find-board--${shown.length}`} aria-hidden="true">{shown.map(f => <span key={f.id}><ProductImage src={f.imageUrl} fit={f.imageFit} title={f.title} compact lazy={lazy} sizes="(max-width: 767px) 50vw, 25vw" /></span>)}</span>;
}

/** A setup's photo, filling its frame. A missing or broken photo shows the finds instead. */
export function SetupPhoto({ setup, finds, lazy = true, sizes = '(max-width: 767px) 94vw, (max-width: 1800px) 50vw, 800px' }: { setup: Pick<PublicSetup, 'photoUrl' | 'photoAlt'>; finds: readonly PublicProduct[]; lazy?: boolean; sizes?: string }) {
  const [failed, setFailed] = useState('');
  const [original, setOriginal] = useState('');
  const srcSet = setup.photoUrl && setup.photoUrl !== original ? smallerCopies(setup.photoUrl) : undefined;
  if (!setup.photoUrl || failed === setup.photoUrl) return <FindBoard finds={finds} lazy={lazy} />;
  return <img className="fills-frame" srcSet={srcSet} sizes={sizes} src={setup.photoUrl} alt={setup.photoAlt} loading={lazy ? 'lazy' : 'eager'} decoding="async" referrerPolicy="no-referrer" onError={() => srcSet ? setOriginal(setup.photoUrl!) : setFailed(setup.photoUrl!)} />;
}

const count = (n: number) => `${n} ${n === 1 ? 'find' : 'finds'}`;

/** A setup as a photo with its name under it. The whole tile is one link. */
export function SetupTile({ setup, products, className = '', as: Heading = 'h2', eyebrow }: { setup: PublicSetup; products: readonly PublicProduct[]; className?: string; as?: 'h2' | 'h3'; eyebrow?: ReactNode }) {
  const finds = useMemo(() => findsIn(setup, products).map(i => i.find), [setup, products]);
  return (
    <article className={`photo-tile ${className}`} data-morph>
      <div className="photo-tile__frame"><SetupPhoto setup={{ ...setup, photoAlt: '' }} finds={finds} /></div>
      {eyebrow && <p className="card-eyebrow">{eyebrow}</p>}
      <Heading><Link to={setupPath(setup.slug)}>{setup.title}</Link></Heading>
      <p>{setup.line && `${setup.line} `}<small>{count(finds.length)}</small></p>
    </article>
  );
}

/**
 * The owner's photo at its own shape with a point on each find they marked, so points always sit where they were
 * put. Pointing, tapping or tabbing to one shows its find. `hot` is a find highlighted from the list beside it.
 */
export function PointedPhoto({ setup, items, hot, onHot, onSelect, lazy = false }: { setup: PublicSetup; items: readonly Placed[]; hot?: string | null; onHot?: (id: string | null) => void; onSelect?: (id: string | null) => void; lazy?: boolean }) {
  const [open, setOpen] = useState<string | null>(null);
  const [failed, setFailed] = useState(false);
  const [original, setOriginal] = useState('');
  const srcSet = setup.photoUrl && setup.photoUrl !== original ? smallerCopies(setup.photoUrl) : undefined;
  const root = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const close = () => { setOpen(null); onSelect?.(null); };
    const outside = (e: PointerEvent) => { if (!root.current?.contains(e.target as Node)) close(); };
    const escape = (e: KeyboardEvent) => { if (e.key === 'Escape') close(); };
    document.addEventListener('pointerdown', outside);
    document.addEventListener('keydown', escape);
    return () => { document.removeEventListener('pointerdown', outside); document.removeEventListener('keydown', escape); };
  }, [open, onSelect]);
  if (!setup.photoUrl || failed) return <div className="pointed pointed--board"><FindBoard finds={items.map(i => i.find)} lazy={lazy} /></div>;
  return (
    <div ref={root} className="pointed">
      <img loading={lazy ? 'lazy' : 'eager'} srcSet={srcSet} sizes="(max-width: 767px) 100vw, (max-width: 1800px) 60vw, 1000px" src={setup.photoUrl} alt={setup.photoAlt || setup.title} decoding="async" referrerPolicy="no-referrer" onError={() => srcSet ? setOriginal(setup.photoUrl!) : setFailed(true)} />
      {items.map(({ find, x, y }, i) => {
        if (x === null || y === null) return null;
        const on = open === find.id;
        return (
          <span key={find.id} data-low={y > 50 || undefined} className={`point ${on ? 'is-open' : ''} ${hot === find.id && !open ? 'is-hot' : ''} ${x > 50 ? 'point--flip' : ''}`} style={{ left: `${x}%`, top: `${y}%` }}
            onPointerEnter={e => { if (e.pointerType === 'mouse') onHot?.(find.id); }} onPointerLeave={() => onHot?.(null)}>
            <button type="button" aria-expanded={on} aria-label={`${i + 1}: ${cardTitle(find.title)}`} onClick={() => { const next = on ? null : find.id; setOpen(next); onSelect?.(next); }}><span>{i + 1}</span></button>
            <Link to={findPath(find)} className="point__label" tabIndex={on ? 0 : -1}>
              <span className="point__photo"><ProductImage src={find.imageUrl} fit={find.imageFit} title={find.title} compact /></span>
              <span>{cardTitle(find.title)}</span>
            </Link>
          </span>
        );
      })}
    </div>
  );
}
