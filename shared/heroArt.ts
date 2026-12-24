// The home page's largest first-screen image. The preload in the page head and the <img> must name the same files and sizes.
const BASE = '/art/video-concept/raccoon-hero-crossed-arms';
export const HERO_ART = { src: `${BASE}.webp`, srcSet: `${BASE}-800.webp 800w, ${BASE}.webp 1200w`, sizes: '(max-width: 767px) 260px, 45vw' };
