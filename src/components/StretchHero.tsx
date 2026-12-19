import { useLayoutEffect, useRef, type CSSProperties } from 'react';
import { ArrowDown } from 'lucide-react';
import { HERO_CUES, HeroBlackout, HeroDisc, useHeroEntrance, usePrefersReducedMotion } from './cine';
import { HeroMascot } from './HeroMascot';
import { gazeToward, glyph, INTRO_EXPRESSIONS, heights, INTRO_END, introFrame, introStretchHeights, offset, stops, WORD } from '../lib/heroLetters';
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
  return { floor, limits: stops(edge, box.left - host.left, box.width / 1050, sy, floor, stacked) };
}

type Entry = 'waiting' | 'playing' | 'done';
type Gaze = { gx: number; gy: number };
const EYES = [4, 5];
const REST: Gaze = { gx: 1, gy: 0 };

function useWordmark(reduced: boolean, stretched: boolean, entry: Entry) {
  const ref = useRef<HTMLElement>(null);
  const state = useRef({ reduced, stretched, entry });
  const kick = useRef(() => {});
  useLayoutEffect(() => {
    state.current = { reduced, stretched, entry };
    kick.current();
  }, [reduced, stretched, entry]);

  useLayoutEffect(() => {
    const root = ref.current!;
    const svg = root.querySelector('svg.wordmark') as SVGSVGElement;
    const image = root.querySelector<HTMLImageElement>('.cd-hero__figure > img')!;
    const paths = svg.querySelectorAll<SVGPathElement>(':scope > path');
    const expressions = svg.querySelectorAll<SVGGElement>('.intro-expression');
    const expressionPaths = [...expressions].map(group => Array.from(group.querySelectorAll('path')));
    const show = (path: SVGPathElement, opacity: number) => {
      if (opacity === 1) path.removeAttribute('opacity');
      else if (path.getAttribute('opacity') !== String(opacity)) path.setAttribute('opacity', String(opacity));
    };
    let frame = 0, last = 0;
    let visible = true, dirty = true;
    let layout: ReturnType<typeof measure>;
    const current = Array<number>(12).fill(233);
    let eyes = [REST, REST];
    let pointer: { x: number; y: number } | null = null;
    let pointerRect: DOMRect | null = null;
    let intro = state.current.entry !== 'done' && !state.current.reduced;
    let introStart: number | null = null;
    let introBox: DOMRect | null = null;
    let stretchWasActive: boolean | undefined;

    function schedule() {
      if (visible && !frame) frame = requestAnimationFrame(tick);
    }
    kick.current = schedule;
    function drawIntro(t: number) {
      const box = introBox ??= svg.getBoundingClientRect();
      introFrame(t, box.width / 1050, box.height / 370).forEach(({ d, x, y, opacity, inkOpacity, expressions: poses, scaleX = 1, scaleY = 1 }, i) => {
        const path = paths[i]!;
        const squash = scaleX !== 1 || scaleY !== 1 ? ` scale(${scaleX.toFixed(4)} ${scaleY.toFixed(4)})` : '';
        const transform = `translate(${x} ${y})${squash}`;
        if (path.getAttribute('d') !== d) path.setAttribute('d', d);
        if (path.getAttribute('transform') !== transform) path.setAttribute('transform', transform);
        show(path, inkOpacity ?? opacity);
        poses?.forEach(({ opacity: alpha, transform: pose }, cue) => {
          const extra = expressionPaths[i - 4]![cue]!;
          show(extra, alpha);
          if (alpha > 0) {
            const transform = extra.hasAttribute('data-mirror') ? pose + ' translate(100 0) scale(-1 1)' : pose;
            if (extra.getAttribute('transform') !== transform) extra.setAttribute('transform', transform);
          }
        });
      });
    }
    function refreshLayout() {
      layout = measure(root, image, svg);
      if (pointer) pointerRect = svg.getBoundingClientRect();
      dirty = false;
    }
    function tick(now: number) {
      frame = 0;
      const { reduced, stretched, entry } = state.current;
      if (intro) {
        if (entry === 'playing' && introStart === null) introStart = now;
        const t = introStart === null ? 0 : now - introStart;
        if (!reduced && entry !== 'done') {
          if (t < INTRO_END) {
            drawIntro(t);
            if (introStart !== null) schedule();
            return;
          }
          expressions.forEach(group => { if (!group.hasAttribute('display')) group.setAttribute('display', 'none'); });
          if (stretched && t < INTRO_END + HERO_CUES.phoneSettle) {
            if (dirty) refreshLayout();
            const settling = introStretchHeights(t, layout.limits);
            paths.forEach((path, i) => {
              const d = glyph(WORD[i]!, settling[i]!, settling[i + 4]);
              const transform = `translate(${offset(i)} 0)`;
              if (d && path.getAttribute('d') !== d) path.setAttribute('d', d);
              if (path.getAttribute('transform') !== transform) path.setAttribute('transform', transform);
              path.removeAttribute('opacity');
              current[i] = settling[i]!;
            });
            current[10] = settling[10]!;
            current[11] = settling[11]!;
            schedule();
            return;
          }
        }
        intro = false;
        expressions.forEach(group => group.setAttribute('display', 'none'));
        paths.forEach((path, i) => {
          path.setAttribute('transform', `translate(${offset(i)} 0)`);
          path.removeAttribute('opacity');
        });
      }
      const fixed = stretched || reduced;
      const needsLayout = dirty;
      if (needsLayout) refreshLayout();

      const dt = last ? Math.min(.05, Math.max(.008, (now - last) / 1000)) : 1 / 60;
      last = now;
      const eased = 1 - Math.exp(-12 * dt);
      const alpha = reduced ? 1 : eased;
      const blend = (value: number, goal: number, step: number, tolerance: number) =>
        Math.abs(value - goal) <= tolerance ? goal : value + (goal - value) * step;
      let moving = false;
      let redrawLetters = needsLayout || stretchWasActive !== fixed;
      // Phones and Stretch mode paint the fixed silhouette once per layout/mode change.
      // Pointer events thereafter process only the two eyes, not ten stretching glyphs.
      if (!fixed || redrawLetters) {
        const x = pointer && pointerRect ? (pointer.x - pointerRect.left) / Math.max(1, pointerRect.width) : -1;
        const target = fixed ? layout.limits : heights(x, layout.floor, layout.limits);
        target.forEach((goal, i) => {
          const previous = current[i]!;
          const next = Math.min(layout.limits[i]!, blend(previous, goal, fixed || needsLayout ? 1 : alpha, .1));
          moving ||= next !== goal;
          redrawLetters ||= Math.abs(next - previous) > 0;
          current[i] = next;
        });
      }
      stretchWasActive = fixed;
      const draw = (i: number, gaze = REST) => {
        const d = glyph(WORD[i]!, current[i]!, current[i + 4], gaze.gx, gaze.gy);
        if (d && paths[i]!.getAttribute('d') !== d) paths[i]!.setAttribute('d', d);
      };
      if (redrawLetters) paths.forEach((_, i) => { if (!EYES.includes(i)) draw(i); });
      EYES.forEach((i, k) => {
        const previous = eyes[k]!;
        let target = REST;
        if (pointer && pointerRect) {
          const sx = Math.max(1, pointerRect.width) / 1050;
          const sy = Math.max(1, pointerRect.height) / 370;
          target = gazeToward(i, (pointer.x - pointerRect.left) / sx, (pointer.y - pointerRect.top) / sy, sx, sy);
        }
        const next = { gx: blend(previous.gx, target.gx, alpha, .005), gy: blend(previous.gy, target.gy, alpha, .005) };
        moving ||= next.gx !== target.gx || next.gy !== target.gy;
        if (redrawLetters || next.gx !== previous.gx || next.gy !== previous.gy) draw(i, next);
        eyes[k] = next;
      });
      if (moving) schedule();
      else last = 0;
    }
    function point(event: PointerEvent) {
      if (intro || !visible) return;
      pointer = { x: event.clientX, y: event.clientY };
      pointerRect = svg.getBoundingClientRect();
      schedule();
    }
    function release(event?: PointerEvent) {
      if (event?.type === 'pointerup' && event.pointerType === 'mouse') return;
      pointer = null;
      pointerRect = null;
      schedule();
    }
    function resize() { dirty = true; introBox = null; schedule(); }
    const observer = new ResizeObserver(resize);
    for (const el of [root, svg, image, root.querySelector('p')!, root.querySelector('button')!]) observer.observe(el);
    const view = new IntersectionObserver(entries => {
      visible = entries[entries.length - 1]!.isIntersecting;
      if (visible) schedule();
      else {
        cancelAnimationFrame(frame);
        frame = last = 0;
        release();
      }
    }, { rootMargin: '-96px 0px 0px' });
    view.observe(root);
    image.addEventListener('load', resize);
    root.addEventListener('pointermove', point);
    root.addEventListener('pointerdown', point);
    root.addEventListener('pointerleave', release);
    root.addEventListener('pointercancel', release);
    root.addEventListener('pointerup', release);
    // Paint the first entrance frame before the browser does, so the full wordmark never flashes.
    if (intro) drawIntro(0);
    else tick(performance.now());
    return () => {
      kick.current = () => {};
      cancelAnimationFrame(frame);
      observer.disconnect();
      view.disconnect();
      image.removeEventListener('load', resize);
      root.removeEventListener('pointermove', point);
      root.removeEventListener('pointerdown', point);
      root.removeEventListener('pointerleave', release);
      root.removeEventListener('pointercancel', release);
      root.removeEventListener('pointerup', release);
    };
  }, []);
  return ref;
}

export function StretchHero({ description, onBrowse, stretched }: { stretched: boolean; description: string; onBrowse: () => void }) {
  const ready = useHeroEntrance();
  const reduced = usePrefersReducedMotion();
  const entry: Entry = ready === null || reduced ? 'done' : ready ? 'playing' : 'waiting';
  const ref = useWordmark(reduced, stretched, entry);
  return (
    <section ref={ref} id="top" data-static={stretched || reduced || undefined} className="stretch-hero" data-nav-tone="dark" aria-labelledby="hero-title"
      data-entry={entry} style={{ '--lights-delay': `${HERO_CUES.lights}ms`, '--lights-fade': `${HERO_CUES.lightsFade}ms`, '--cta-delay': `${HERO_CUES.cta}ms` } as CSSProperties}>
      <HeroBlackout />
      <div className="stretch-portrait">
        <HeroDisc />
        <HeroMascot className="stretch-mascot" />
      </div>
      <h1 id="hero-title">
        <span className="sr-only">Raccoon Hub: desk gear, everyday tech, and useful home finds.</span>
        <svg className="wordmark" viewBox="0 0 1050 370" preserveAspectRatio="none" aria-hidden="true">
          {Array.from(WORD, (c, i) => <path key={i} transform={`translate(${offset(i)} 0)`} fillRule="evenodd" d={glyph(c, 233)} />)}
          {EYES.map((eye, k) => (
            <g key={'intro-' + eye} className="intro-expression" pointerEvents="none">
              {INTRO_EXPRESSIONS.map(({name, sides, stroke}) => {
                const shape = sides[k]!;
                return <g key={name}><path opacity="0" data-eye-pose={name} d={shape.d} fillRule="evenodd"
                  style={stroke ? { fill: 'none', stroke: '#fffdf8', strokeWidth: 17, strokeLinecap: 'round', strokeLinejoin: 'round' } : undefined}
                  data-mirror={shape.mirror ? '' : undefined} /></g>;
              })}
            </g>
          ))}
        </svg>
      </h1>
      <p>{description}</p>
      <button type="button" className="cd-hero__action" onClick={onBrowse}>
        Browse the finds <span><ArrowDown aria-hidden="true" /></span>
      </button>
    </section>
  );
}
