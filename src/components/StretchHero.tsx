import { useLayoutEffect, useRef } from 'react';
import { ArrowDown } from 'lucide-react';
import { HeroBlackout, HeroDisc, useHeroEntrance, usePrefersReducedMotion } from './cine';
import { HeroMascot } from './HeroMascot';
import { gazeAt, glyph, heights, offset, stops, WORD } from '../lib/heroLetters';
import './stretchHero.css';

// Sample only the artwork on layout changes. The pointer loop never reads pixels.
function measure(root: HTMLElement, image: HTMLImageElement, svg: SVGSVGElement) {
  const host = root.getBoundingClientRect();
  const box = svg.getBoundingClientRect();
  const rect = (selector: string) => root.querySelector(selector)!.getBoundingClientRect();
  const circle = rect('.cd-hero__disc');
  const mascot = image.getBoundingClientRect();
  const gap = Math.max(4, Math.round(Math.min(box.width * .008, host.height * .011)));
  const bottom = Math.min(rect('p').top, rect('button').top) - Math.max(20, host.height * .033);
  const sy = box.height / 370;
  const floor = Math.max(233, (bottom - box.top) / sy);
  const edge = new Float32Array(Math.ceil(host.width)).fill(bottom - box.top);
  const radius = circle.width / 2 + gap;
  for (let x = 0; x < edge.length; x++) {
    const dx = x - (circle.left - host.left + circle.width / 2);
    if (Math.abs(dx) < radius) {
      edge[x] = Math.min(edge[x]!, circle.top - box.top + circle.height / 2 - Math.sqrt(radius ** 2 - dx ** 2));
    }
  }
  const canvas = document.createElement('canvas');
  canvas.width = Math.ceil(mascot.width);
  canvas.height = Math.ceil(mascot.height);
  const ctx = canvas.getContext('2d');
  if (ctx && image.naturalWidth && canvas.width && canvas.height) {
    ctx.drawImage(image, 0, 0, mascot.width, mascot.height);
    const pixels = ctx.getImageData(0, 0, canvas.width, canvas.height).data;
    for (let col = 0; col < canvas.width; col++) {
      for (let y = 0; y < canvas.height; y++) {
        if (pixels[(y * canvas.width + col) * 4 + 3]! < 16) continue;
        for (let d = -gap; d <= gap; d++) {
          const x = Math.round(mascot.left - host.left) + col + d;
          if (x >= 0 && x < edge.length) edge[x] = Math.min(edge[x]!, mascot.top - box.top + y - Math.sqrt(gap ** 2 - d ** 2));
        }
        break;
      }
    }
  }
  // Match the stacked hero layout on both phones and tablets.
  const stacked = matchMedia('(max-aspect-ratio: 19/20)').matches;
  return { floor, left: box.left, width: box.width, limits: stops(edge, box.left - host.left, box.width / 1050, sy, floor, stacked) };
}

function useWave(reduced: boolean, paused: boolean) {
  const snapshot = useRef<{ elapsed: number; current: number[]; gaze: number } | null>(null);
  const ref = useRef<HTMLElement>(null);
  useLayoutEffect(() => {
    const root = ref.current!;
    const svg = root.querySelector('svg.wordmark') as SVGSVGElement;
    const image = root.querySelector<HTMLImageElement>('.cd-hero__figure > img')!;
    const paths = svg.querySelectorAll('path');
    let frame = 0, last = 0, elapsed = snapshot.current?.elapsed ?? 0;
    let cursor: number | null = null;
    let releaseTimer = 0;
    function resume() {
      clearTimeout(releaseTimer);
      if (cursor === null) return;
      // Resume the automatic wave from the last touched letter.
      const phase = Math.acos((.5 - cursor) / .485);
      elapsed = phase * 3.6 / Math.PI - 1.8;
      cursor = null;
      schedule();
    }
    function release() {
      clearTimeout(releaseTimer);
      releaseTimer = window.setTimeout(resume, 650);
    }
    let visible = true, dirty = true;
    let layout: ReturnType<typeof measure>;
    let current = snapshot.current?.current ?? Array<number>(12).fill(233);
    // The OO eyes look right at rest (the logo's pose) and follow the wave or the pointer.
    let gaze = snapshot.current?.gaze ?? 1;
    function schedule() {
      if (visible && !frame) frame = requestAnimationFrame(tick);
    }
    function tick(now: number) {
      frame = 0;
      // The idle sweep needs fewer path updates than a direct swipe.
      if (!dirty && cursor === null && now - last < 1000 / 36) { schedule(); return; }
      const dt = Math.min(.06, (now - last) / 1000);
      last = now;
      if (dirty) layout = measure(root, image, svg);
      if (!paused && !reduced) elapsed += dt;
      const x = reduced ? -1 : cursor ?? .5 - .485 * Math.cos((elapsed + 1.8) * Math.PI / 3.6);
      const target = heights(x, layout.floor, layout.limits);
      // Keep the exact painted pose across pause/resume. Still clamp after a resize.
      const alpha = reduced || (dirty && !snapshot.current) ? 1 : paused ? 0 : 1 - Math.exp(-10.7 * dt);
      current = current.map((v, i) => Math.min(layout.limits[i]!, v + (target[i]! - v) * alpha));
      const look = reduced ? 1 : gazeAt(x);
      gaze += (look - gaze) * alpha;
      dirty = false;
      paths.forEach((path, i) => {
        const d = glyph(WORD[i]!, current[i]!, current[i + 4], gaze);
        if (d && path.getAttribute('d') !== d) path.setAttribute('d', d);
      });
      if (!reduced && !paused && (cursor === null || Math.abs(look - gaze) > .005 || current.some((v, i) => Math.abs(v - target[i]!) > .02))) schedule();
    }
    function point(event: PointerEvent) {
      if (reduced || paused) return;
      clearTimeout(releaseTimer);
      const box = dirty ? svg.getBoundingClientRect() : layout;
      cursor = Math.max(.05, Math.min(.95, (event.clientX - box.left) / Math.max(1, box.width)));
      schedule();
    }
    function resize() { dirty = true; schedule(); }
    const observer = new ResizeObserver(resize);
    for (const el of [root, svg, image, root.querySelector('p')!, root.querySelector('button')!]) observer.observe(el);
    const view = new IntersectionObserver(entries => {
      visible = entries[entries.length - 1]!.isIntersecting;
      if (visible) schedule();
      else {
        cancelAnimationFrame(frame);
        frame = 0;
        resume();
      }
    }, { rootMargin: '-96px 0px 0px' });
    view.observe(root);
    image.addEventListener('load', resize);
    root.addEventListener('pointermove', point);
    root.addEventListener('pointerdown', point);
    root.addEventListener('pointerleave', release);
    root.addEventListener('pointercancel', release);
    root.addEventListener('pointerup', release);
    schedule();
    return () => {
      visible = false;
      resume();
      snapshot.current = reduced ? null : { elapsed, current, gaze };
      cancelAnimationFrame(frame);
      observer.disconnect();
      view.disconnect();
      image.removeEventListener('load', resize);
      root.removeEventListener('pointermove', point);
      root.removeEventListener('pointerdown', point);
      root.removeEventListener('pointerleave', release);
      root.removeEventListener('pointercancel', release);
      root.removeEventListener('pointerup', release);
      clearTimeout(releaseTimer);
    };
  }, [reduced, paused]);
  return ref;
}

export function StretchHero({ description, onBrowse, paused }: { paused: boolean; description: string; onBrowse: () => void }) {
  const ready = useHeroEntrance();
  const reduced = usePrefersReducedMotion();
  const ref = useWave(reduced, paused);
  return (
    <section ref={ref} id="top" data-static={paused || reduced || undefined} className="stretch-hero" data-nav-tone="dark" aria-labelledby="hero-title"
      data-entry={ready === null || reduced ? 'done' : ready ? 'playing' : 'waiting'}>
      <HeroBlackout />
      <div className="stretch-portrait">
        <HeroDisc />
        <HeroMascot className="stretch-mascot" />
      </div>
      <h1 id="hero-title">
        <span className="sr-only">Raccoon Hub: desk gear, everyday tech, and useful home finds.</span>
        <svg className="wordmark" viewBox="0 0 1050 370" preserveAspectRatio="none" aria-hidden="true">
          {Array.from(WORD, (c, i) => <path key={i} transform={`translate(${offset(i)} 0)`} fillRule="evenodd" d={glyph(c, 233)} />)}
        </svg>
      </h1>
      <p>{description}</p>
      <button type="button" className="cd-hero__action" onClick={onBrowse}>
        Browse the finds <span><ArrowDown aria-hidden="true" /></span>
      </button>
    </section>
  );
}
