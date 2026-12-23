import { memo, useEffect, useId, useMemo, useRef, useState, type ReactNode } from 'react';
import { Link } from 'react-router';
import { ArrowRight } from 'lucide-react';
import type { PublicProduct } from '../../shared/types';
import { findPath } from '../../shared/finds';
import type { Placed, Setup, SetupSlot } from '../../shared/setups';
import { closeUp, drawing, drawingOfType, scene, sceneItem, type Drawing } from '../lib/roomArt';
import { cardTitle } from '../lib/discovery';
import type { OutboundSource } from '../lib/outbound';
import { ProductImage } from './ProductImage';

type Place = Placed<PublicProduct>;
const html = (markup: string) => ({ __html: markup });

/** A drawing of a kind of thing, never of the product itself. */
export function TypeDrawing({ type, name }: { type?: string | null; name?: Drawing }) {
  const markup = useMemo(() => drawing(name ?? drawingOfType(type ?? null)), [name, type]);
  return <svg viewBox="0 0 200 200" aria-hidden="true" dangerouslySetInnerHTML={html(markup)} />;
}

/**
 * A themed room. Places above `upTo` are lifted out; `dropped` names the place just swapped, which lands
 * from above; `around` crops the scene to one place.
 */
export const Scene = memo(function Scene({ setup, places, upTo = 3, dropped, around }: {
  setup: Setup; places: readonly Place[]; upTo?: number; dropped?: string | null; around?: SetupSlot;
}) {
  const id = `s${useId().replace(/\W/g, '')}`;
  const layers = useMemo(() => scene(setup, id), [setup, id]);
  const item = (slot: SetupSlot) => {
    const find = places.find(p => p.slot.key === slot.key)?.find ?? null;
    return (
      <g key={slot.key} className={`scene__item ${slot.step > upTo ? 'is-off' : ''}`}>
        <g key={find?.id} className={dropped === slot.key ? 'scene__drop' : undefined} dangerouslySetInnerHTML={html(sceneItem(setup, slot, find))} />
      </g>
    );
  };
  return (
    <svg className="scene__art" viewBox={around ? closeUp(around) : '0 0 1600 900'} preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      <g dangerouslySetInnerHTML={html(layers.back)} />
      {layers.behind.map(item)}
      <g className="scene__glow" dangerouslySetInnerHTML={html(layers.glow)} />
      <g dangerouslySetInnerHTML={html(layers.top)} />
      {layers.front.map(item)}
      <g dangerouslySetInnerHTML={html(layers.over)} />
    </svg>
  );
});

/**
 * Points on a room. Pointing, tapping or tabbing to one shows its find, which links to it.
 * `hot` is a place highlighted from outside (the list beside the picture).
 */
export function Points({ places, hot, onHot, from }: {
  places: readonly Place[]; hot?: string | null; onHot?: (key: string | null) => void; from?: OutboundSource;
}) {
  const [open, setOpen] = useState<string | null>(null);
  const root = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    // On phones the room scrolls sideways: bring the whole label into view.
    root.current?.querySelector('.is-open .point__label')?.scrollIntoView({ block: 'nearest', inline: 'nearest', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth' });
    const outside = (e: PointerEvent) => { if (!root.current?.contains(e.target as Node)) setOpen(null); };
    const escape = (e: KeyboardEvent) => { if (e.key === 'Escape') setOpen(null); };
    document.addEventListener('pointerdown', outside);
    document.addEventListener('keydown', escape);
    return () => { document.removeEventListener('pointerdown', outside); document.removeEventListener('keydown', escape); };
  }, [open]);
  return (
    <div ref={root} className="points">
      {places.map(({ slot, find }) => {
        if (!find) return null;
        const on = open === slot.key;
        return (
          <span key={slot.key} className={`point ${on ? 'is-open' : ''} ${hot === slot.key ? 'is-hot' : ''} ${slot.point[0] > 900 ? 'point--flip' : ''}`}
            style={{ left: `${slot.point[0] / 16}%`, top: `${slot.point[1] / 9}%` }}
            onPointerEnter={e => { if (e.pointerType === 'mouse') onHot?.(slot.key); }} onPointerLeave={() => onHot?.(null)}>
            <button type="button" aria-expanded={on} aria-label={`${slot.name}: ${cardTitle(find.title)}`} onClick={() => setOpen(on ? null : slot.key)} />
            <Link to={findPath(find)} state={{ from }} className="point__label">
              <span className="point__photo"><ProductImage src={find.imageUrl} title={find.title} compact lazy /></span>
              <span><small>{slot.name}</small>{cardTitle(find.title)}</span>
            </Link>
          </span>
        );
      })}
    </div>
  );
}

/** A setup as a picture with its name. Pointing at it turns its lights up. */
export function SetupPoster({ setup, places, find, eyebrow, className = '' }: { setup: Setup; places: readonly Place[]; find?: PublicProduct; eyebrow?: ReactNode; className?: string }) {
  return (
    <article className={`poster ${className}`} data-morph>
      <div className="room-picture"><Scene setup={setup} places={places} /></div>
      {eyebrow && <span className="card-eyebrow">{eyebrow}</span>}
      <h3 className="poster__title">
        <Link to={`/setups/${setup.id}${find ? `?find=${find.id.slice(0, 8)}` : ''}`}>{setup.title}</Link>
        <span className="round-arrow" aria-hidden="true"><ArrowRight size={18} /></span>
      </h3>
      <p className="poster__line">{setup.line}</p>
    </article>
  );
}
