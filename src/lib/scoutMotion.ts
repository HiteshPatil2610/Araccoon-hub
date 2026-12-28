import { actionDuration, QUIET_MS, actionProgress, clamp, idleCycle, idleFor, savedPosition, defaultPet, type PetLook, type Position } from './scout';
import { drawScout } from './scoutArt';

const storageKey = 'araccoon_scout_position';

interface Drag {
  id: number; x: number; y: number; dx: number; dy: number;
  moved: boolean; start: number; time: number; lastX: number; pull: number;
}

function initialPosition() {
  const narrow = innerWidth < 768;
  try { return savedPosition(localStorage.getItem(storageKey), narrow); }
  catch { return savedPosition(null, narrow); }
}

function viewport() {
  const v = window.visualViewport;
  return { width: v?.width ?? innerWidth, height: v?.height ?? innerHeight, left: v?.offsetLeft ?? 0, top: v?.offsetTop ?? 0 };
}

function walkTo(from: Position, width: number, height: number, start: number) {
  const dir = from[0] > .5 ? -1 : 1;
  const dx = clamp(from[0] + dir * (225 + Math.random() * 180) / width, .035, .965) - from[0];
  const span = Math.abs(dx * width);
  const y = from[1] + (from[1] > .68 ? -1 : 1) * (65 + Math.random() * 115) / height;
  const dy = clamp(clamp(y, Math.min(.65, 140 / height), .96) - from[1], -span * .42 / height, span * .42 / height);
  return { from, start, dx, dy, span, slope: dy * height / Math.max(1, span), duration: clamp(Math.hypot(span, dy * height) * 12, 2100, 4900) };
}

// Movement updates only the canvas and fixed elements, never the product grid.
export function mountScout(pet: HTMLButtonElement, panel: HTMLElement, hint: HTMLElement, toggle: () => void) {
  const ctx = pet.querySelector('canvas')!.getContext('2d');
  if (!ctx) return;
  const events = new AbortController();
  const { signal } = events;
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  let look: PetLook = defaultPet;
  let position = initialPosition();
  let drag: Drag | null = null;
  let route: ReturnType<typeof walkTo> | null = null;
  let leg = 0, lastActive = performance.now(), resting = false, landing = -Infinity, helloAt = -Infinity, until = -Infinity;
  const gazeX = 1, gazeY = 0;
  let ignoreClick = false, paused = false;
  let actionAt = -Infinity;
  let timer = 0, frame = 0;

  // Give the homepage controls room without changing the visitor's saved pet position.
  const home = pet.closest('.cd-storefront')?.querySelector('main');
  let checkFrame = 0;
  function checkControls() {
    if (!home || checkFrame || drag) return;
    checkFrame = requestAnimationFrame(() => {
      checkFrame = 0;
      const box = pet.getBoundingClientRect();
      const controls = home.querySelectorAll('.lead-setup .point, .lead-setup .save-disc, .shelf-tab, .shelf-line a, .home-section .product-card__save');
      const overlaps = Array.from(controls).some(control => {
        const r = control.getBoundingClientRect();
        return r.left < box.right && r.right > box.left && r.top < box.bottom && r.bottom > box.top;
      });
      pet.classList.toggle('is-over-control', overlaps);
    });
  }

  function place() {
    const { width, height, left, top } = viewport();
    const size = pet.offsetWidth;
    const x = position[0] * Math.max(0, width - size), y = position[1] * Math.max(0, height - size);
    function at(el: HTMLElement, a: number, b: number) {
      el.style.left = Math.round(left + a) + 'px';
      el.style.top = Math.round(top + b) + 'px';
    }
    at(pet, x, y);
    checkControls();
    if (!hint.hidden) at(hint, clamp(x + (size - hint.offsetWidth) / 2, 6, width - hint.offsetWidth - 6), y > hint.offsetHeight ? y - hint.offsetHeight : y + size);
    if (panel.hidden) return;
    const right = width - x - size, below = height - y - size;
    const pw = panel.offsetWidth, side = Math.max(x, right) > pw + 15;
    const space = side ? height : Math.max(y, below);
    panel.style.maxHeight = Math.min(height - 12, Math.max(154, space - 16)) + 'px';
    const ph = panel.offsetHeight;
    const px = clamp(side ? (right > x ? x + size + 9 : x - pw - 9) : x + (size - pw) / 2, 6, width - pw - 6);
    const py = clamp(side ? y + (size - ph) / 2 : below > y ? y + size + 8 : y - ph - 8, 6, height - ph - 6);
    at(panel, px, py);
    // The bubble's tail points at the pet, wherever the two ended up.
    panel.dataset.tail = side ? (right > x ? 'left' : 'right') : below > y ? 'top' : 'bottom';
    panel.style.setProperty('--tail', Math.round(side ? clamp(y + size / 2 - py, 28, ph - 28) : clamp(x + size / 2 - px, 28, pw - 28)) + 'px');
  }

  function stop() {
    clearTimeout(timer);
    cancelAnimationFrame(frame);
  }

  function render() {
    stop();
    if (!ctx || document.hidden || pet.closest('[inert]')) return;
    const t = performance.now(), still = motion.matches || paused;
    const idle = idleFor(t - lastActive);
    // While the visitor is using the site the pet stands still, unless they are playing with it.
    resting = still || (idle === null && !drag && t - actionAt >= actionDuration && t - helloAt >= 2650 && t - landing >= 700 && t >= until);
    const { seconds, leg: next } = idleCycle(idle ?? 0, still || idle === null || !!drag || !panel.hidden || pet.matches(':focus-visible'));
    if (next !== leg) {
      leg = next;
      const { width, height } = viewport();
      route = leg ? walkTo(position, Math.max(1, width - pet.offsetWidth), Math.max(1, height - pet.offsetHeight), t) : null;
    }
    let stride = 0;
    if (route) {
      const u = clamp((t - route.start) / route.duration, 0, 1);
      const f = u - Math.sin(u * Math.PI * 2) * .075;
      stride = route.span * f * 64 / pet.offsetWidth;
      position = [route.from[0] + route.dx * f, route.from[1] + route.dy * f];
      place();
      if (u >= 1) route = null;
    }
    const held = drag?.moved ? drag : null;
    hint.hidden = t - helloAt >= 2650 || still;
    pet.classList.toggle('is-held', !!held && !still);
    const action = still || drag ? 0 : actionProgress(t - actionAt, seconds);
    drawScout(ctx, { t, action, seconds, gazeX, gazeY, route, stride, helloAt, landing, drag: held, still: resting, until }, look);
    if (route) frame = requestAnimationFrame(render);
    else if (resting) { if (!still) timer = window.setTimeout(render, Math.max(50, QUIET_MS - (t - lastActive) + 10)); }
    else timer = window.setTimeout(render, action || held || !hint.hidden || t - landing < 300 ? 60 : 105);
  }

  /** Any use of the page stops the pet where it is and starts its wait again. */
  function busy() {
    lastActive = performance.now();
    if (resting || drag) return;
    route = null;
    leg = 0;
    render();
  }

  function wake() {
    lastActive = performance.now();
    route = null;
    leg = 0;
    actionAt = helloAt = -Infinity;
    render();
  }
  function save() {
    try { localStorage.setItem(storageKey, JSON.stringify(position)); } catch { /* Storage is optional. */ }
  }
  function move(x: number, y: number) {
    const { width, height, left, top } = viewport();
    position = [clamp((x - left) / Math.max(1, width - pet.offsetWidth), 0, 1), clamp((y - top) / Math.max(1, height - pet.offsetHeight), 0, 1)];
    place();
  }

  pet.addEventListener('pointerdown', e => {
    if (drag || e.button !== 0) return;
    ignoreClick = false;
    pet.setPointerCapture(e.pointerId);
    const t = performance.now();
    drag = { id: e.pointerId, x: e.clientX, y: e.clientY, dx: e.clientX - pet.offsetLeft, dy: e.clientY - pet.offsetTop,
      moved: false, start: t, time: t, lastX: e.clientX, pull: 0 };
    wake();
  }, { signal });
  pet.addEventListener('pointermove', e => {
    if (!drag || drag.id !== e.pointerId) return;
    if (!drag.moved && Math.hypot(e.clientX - drag.x, e.clientY - drag.y) < 6) return;
    const now = performance.now();
    drag.pull = clamp((drag.lastX - e.clientX) * 4 / Math.max(8, now - drag.time), -3, 3);
    drag.lastX = e.clientX;
    drag.time = now;
    const pickup = !drag.moved;
    drag.moved = true;
    pet.style.setProperty('--lift', clamp(e.clientY - drag.dy, 0, 18) + 'px');
    move(e.clientX - drag.dx, e.clientY - drag.dy);
    if (pickup) render();
  }, { signal });
  function release(e: PointerEvent) {
    if (drag?.id !== e.pointerId) return;
    ignoreClick = drag.moved;
    if (drag.moved) { landing = performance.now(); save(); }
    drag = null;
    checkControls();
    wake();
  }
  pet.addEventListener('pointerup', release, { signal });
  pet.addEventListener('pointercancel', release, { signal });
  pet.addEventListener('lostpointercapture', release, { signal });
  pet.addEventListener('click', e => {
    if (!ignoreClick || !e.detail) toggle();
    ignoreClick = false;
  }, { signal });
  pet.addEventListener('keydown', e => {
    const step = e.shiftKey ? 50 : 12;
    const directions: Record<string, Position> = { ArrowUp: [0, -1], ArrowDown: [0, 1], ArrowLeft: [-1, 0], ArrowRight: [1, 0] };
    const dir = directions[e.key];
    if (!dir) return;
    e.preventDefault();
    wake();
    move(pet.offsetLeft + step * dir[0], pet.offsetTop + step * dir[1]);
    save();
  }, { signal });
  for (const type of ['pointermove', 'pointerdown', 'wheel', 'touchmove', 'scroll', 'keydown', 'input']) window.addEventListener(type, busy, { signal, passive: true, capture: true });
  const resize = new ResizeObserver(place);
  if (home) {
    resize.observe(home);
    window.addEventListener('scrollend', checkControls, { signal });
    home.addEventListener('transitionend', checkControls, { signal });
    window.addEventListener('scroll', checkControls, { signal, passive: true });
  }
  resize.observe(panel);
  resize.observe(pet);
  window.addEventListener('resize', place, { signal });
  window.visualViewport?.addEventListener('resize', place, { signal });
  window.visualViewport?.addEventListener('scroll', place, { signal });
  document.addEventListener('visibilitychange', wake, { signal });
  motion.addEventListener('change', wake, { signal });
  const isolation = new MutationObserver(wake);
  isolation.observe(pet.parentElement!, { attributes: true, attributeFilter: ['inert'] });
  place();
  render();
  return {
    greet() {
      if (motion.matches || paused || !panel.hidden || drag) return;
      helloAt = performance.now();
      render();
      place();
    },
    update(frozen: boolean, next: PetLook) { paused = frozen; look = next; wake(); place(); },
    perform() {
      if (motion.matches || paused || drag || performance.now() - actionAt < actionDuration) return;
      actionAt = performance.now();
      render();
    },
    found() { until = performance.now() + 1400; render(); },
    dispose() { cancelAnimationFrame(checkFrame); stop(); events.abort(); resize.disconnect(); isolation.disconnect(); },
  };
}
