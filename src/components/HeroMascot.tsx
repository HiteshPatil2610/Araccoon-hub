import type { CSSProperties } from 'react';
import { HERO_ART } from '../../shared/heroArt';
import { HERO_CUES, useHeroEntrance } from './cine';


/** The mascot rises into place in full colour, in front of the growing disc. */
function HeroArt() {
  const ready = useHeroEntrance();
  const img = () => <img {...HERO_ART} alt="" decoding="async" loading="eager" fetchPriority="high" draggable={false} />;
  return <div className={`cd-hero__art ${ready === null ? '' : ready ? 'cd-hero__art--arrive' : 'cd-hero__art--waiting'}`} style={{
    '--mascot-delay': `${HERO_CUES.mascot}ms`, '--mascot-rise': `${HERO_CUES.mascotRise}ms`,
  } as CSSProperties}>
    <div className="cd-hero__figure">{img()}</div>
  </div>;
}

/** Hero mascot cut-out. */
export function HeroMascot({ className }: { className: string }) {
  return (
    <div className={`cd-cutout ${className}`} data-morph="type">
      <HeroArt />
    </div>
  );
}
