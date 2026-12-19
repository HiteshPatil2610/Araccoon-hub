import type { CSSProperties } from 'react';
import { HERO_CUES, useHeroEntrance } from './cine';

const HERO_ART = '/art/video-concept/raccoon-hero-crossed-arms.webp';

/** Night reveal: the mascot appears in place as a silhouette against the growing disc and fills with colour.
    The opening "eyes in the dark" beat now belongs to the wordmark's OO (StretchHero). */
function HeroArt({ src }: { src: string }) {
  const ready = useHeroEntrance();
  const img = () => <img src={src} alt="" decoding="async" loading="eager" fetchPriority="high" draggable={false} />;
  return <div className={`cd-hero__art ${ready !== false ? 'cd-hero__art--shown' : ''}`} style={{
    '--mascot-delay': `${HERO_CUES.mascot}ms`, '--colour-delay': `${HERO_CUES.colour}ms`, '--colour-fill': `${HERO_CUES.colourFill}ms`,
  } as CSSProperties}>
    <div className="cd-hero__figure">{img()}</div>
  </div>;
}

/** Hero mascot cut-out. */
export function HeroMascot({ className }: { className: string }) {
  return (
    <div className={`cd-cutout ${className}`} data-morph="type">
      <HeroArt src={HERO_ART} />
    </div>
  );
}
