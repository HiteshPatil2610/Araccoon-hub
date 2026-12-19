import { useEffect } from 'react';
import { usePrefersReducedMotion } from '../components/cine';

/**
 * Smooths layout jumps when the viewport changes size (breakpoints, maximise/restore, rotating a phone).
 *
 * Elements marked `data-morph` are measured relative to their nearest `[data-morph-root]` (a section), using
 * offset geometry so entrance/scroll transforms never skew the numbers. After every resize the new layout is
 * compared with the last one; anything that jumped is played from its old box to its new one (FLIP).
 *   data-morph="move"  — position only (body copy and controls: scaling would distort the type)
 *   data-morph="type"  — position plus uniform scale from the height change (display type, cut-outs in full-width boxes)
 *   data-morph         — position and box size (discs, cards)
 * Small per-frame changes from a slow drag are left alone, so fluid sizes still track the window directly.
 */
interface Box { x: number; y: number; w: number; h: number }

const JUMP_PX = 14;
const JUMP_SCALE = 0.06;
const DURATION = 380;
const EASE = 'cubic-bezier(.2,.8,.2,1)';

function box(el: HTMLElement, root: HTMLElement): Box | null {
  if (!el.offsetParent && getComputedStyle(el).position !== 'fixed') return null; // display: none (or detached)
  let x = 0, y = 0;
  let n: HTMLElement | null = el;
  while (n && n !== root) {
    x += n.offsetLeft;
    y += n.offsetTop;
    const p = n.offsetParent as HTMLElement | null;
    if (!p || !root.contains(p) && p !== root) break;
    n = p;
  }
  return { x, y, w: el.offsetWidth, h: el.offsetHeight };
}

export function useLayoutMorph() {
  const reduced = usePrefersReducedMotion();
  useEffect(() => {
    if (reduced || typeof window === 'undefined' || typeof Element.prototype.animate !== 'function') return;
    const catalog = document.getElementById('finds');
    let last = new Map<HTMLElement, Box>();
    const running = new Map<HTMLElement, Animation>();
    let frame = 0;

    const measure = () => {
      const next = new Map<HTMLElement, Box>();
      for (const el of document.querySelectorAll<HTMLElement>('[data-morph]')) {
        const root = el.closest<HTMLElement>('[data-morph-root]');
        if (!root) continue;
        const b = box(el, root);
        if (b && b.w > 0 && b.h > 0) next.set(el, b);
      }
      return next;
    };

    function play(el: HTMLElement, frames: Keyframe[], duration: number, delay = 0) {
      running.get(el)?.cancel();
      const animation = el.animate(frames, { duration, delay, easing: EASE, fill: 'backwards' });
      running.set(el, animation);
      animation.onfinish = animation.oncancel = () => {
        if (running.get(el) === animation) running.delete(el);
      };
    }

    // Read all geometry together. Only animate products in view and never send
    // cards flying across a long page when the sort order reverses.
    function update(gridChange: boolean) {
      const next = measure();
      const bounds = gridChange && catalog?.getBoundingClientRect();
      // Last holds layout destinations. During a reversal the visitor still sees
      // the previous transform, so sample that offset before replacing the motion.
      const painted = new Map<HTMLElement, { transform: DOMMatrixReadOnly; opacity: number }>();
      for (const el of running.keys()) {
        if (!next.has(el) || !catalog?.contains(el)) continue;
        const style = getComputedStyle(el);
        if (style.transform !== 'none') {
          painted.set(el, { transform: new DOMMatrixReadOnly(style.transform), opacity: Number(style.opacity) });
        }
      }
      for (const [el, animation] of running) if (!next.has(el)) animation.cancel();
      let stagger = 0;
      for (const [el, now] of next) {
        const was = last.get(el);
        if (gridChange) {
          if (!bounds || !catalog?.contains(el)) continue;
          const top = bounds.top + now.y;
          if (top >= window.innerHeight || top + now.h <= 0) continue;
          if (!was) {
            play(el, [{ opacity: .35, transform: 'translateY(10px)' }, { opacity: 1, transform: 'none' }],
              240, Math.min(stagger++ * 24, 96));
            continue;
          }
        }
        if (!was) continue;
        const interrupted = painted.get(el);
        const dx = (interrupted?.transform.e ?? 0) + (was.x + was.w / 2) - (now.x + now.w / 2);
        const dy = (interrupted?.transform.f ?? 0) + (was.y + was.h / 2) - (now.y + now.h / 2);
        const mode = el.dataset.morph;
        const sy = gridChange || mode === 'move' ? 1 : was.h / now.h;
        const sx = gridChange || mode === 'move' ? 1 : mode === 'type' ? sy : was.w / now.w;
        const jumped = Math.abs(dx) > JUMP_PX || Math.abs(dy) > JUMP_PX || Math.abs(sx - 1) > JUMP_SCALE || Math.abs(sy - 1) > JUMP_SCALE;
        if (!jumped && !interrupted) continue;
        const distance = Math.hypot(dx, dy);
        const fraction = gridChange ? Math.min(1, 64 / distance) : 1;
        const from = 'translate(' + dx * fraction + 'px,' + dy * fraction + 'px) scale(' + sx + ',' + sy + ')';
        play(el, [{ transform: from, opacity: interrupted?.opacity ?? (fraction < 1 ? .55 : 1) }, { transform: 'none', opacity: 1 }],
          gridChange ? Math.min(260, 160 + distance * 1.6) : DURATION);
      }
      last = next;
    }

    const onResize = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => update(false));
    };
    last = measure();
    // A short, one-time handoff from the hero. Leave content visible if the
    // observer never fires, and skip the entrance for deep links and Back.
    const firstRow = catalog?.querySelector('.find-grid');
    const entrance = new IntersectionObserver(([entry], self) => {
      if (!entry?.isIntersecting) return;
      self.disconnect();
      if (entry.boundingClientRect.top < 0 || document.activeElement?.closest('.find-grid')) return;
      let index = 0;
      for (const card of entry.target.querySelectorAll<HTMLElement>('.product-card')) {
        if (index === 6) break;
        play(card, [{ opacity: .5, transform: 'translateY(14px)' }, { opacity: 1, transform: 'none' }], 320, index++ * 28);
      }
    });
    if (firstRow && firstRow.getBoundingClientRect().top >= innerHeight) entrance.observe(firstRow);
    // Ignore toast timers, bookmark updates, dialog contents and search text.
    const observer = new MutationObserver(records => {
      if (records.some(r => r.target instanceof Element && r.target.matches('#finds, .find-grid'))) update(true);
    });
    if (catalog) observer.observe(catalog, { childList: true, subtree: true });
    window.addEventListener('resize', onResize);
    return () => {
      cancelAnimationFrame(frame);
      entrance.disconnect();
      observer.disconnect();
      window.removeEventListener('resize', onResize);
      running.forEach(a => a.cancel());
    };
  }, [reduced]);
}
