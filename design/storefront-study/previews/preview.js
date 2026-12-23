// Shared parts of the preview pages: header, browse panel, footer, cards, rows, tabs, saving and the idea notes.
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const still = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
const store = { get: (k, d) => { try { return JSON.parse(localStorage.getItem('rh-preview-' + k)) ?? d; } catch { return d; } }, set: (k, v) => { try { localStorage.setItem('rh-preview-' + k, JSON.stringify(v)); } catch { /* private window */ } } };
const query = new URLSearchParams(location.search);
const ICONS = { arrow: 'M5 12h14M13 6l6 6-6 6', left: 'M19 12H5M11 6l-6 6 6 6', down: 'M6 9l6 6 6-6', plus: 'M12 5v14M5 12h14', x: 'M6 6l12 12M18 6L6 18', save: 'M6 4h12v16l-6-4-6 4Z', search: 'M11 4a7 7 0 1 0 0 14 7 7 0 0 0 0-14ZM16 16l4 4', menu: 'M4 7h16M4 12h16M4 17h16', sun: 'M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8ZM12 2v2M12 20v2M2 12h2M20 12h2M5 5l1.5 1.5M17.5 17.5L19 19M19 5l-1.5 1.5M6.5 17.5L5 19', moon: 'M20 14A8 8 0 0 1 10 4a8 8 0 1 0 10 10Z', out: 'M8 16L18 6M9 6h9v9', grid: 'M4 4h6v6H4ZM14 4h6v6h-6ZM4 14h6v6H4ZM14 14h6v6h-6Z', list: 'M4 6h16M4 12h16M4 18h16', filter: 'M4 7h16M7 12h10M10 17h4', again: 'M4 12a8 8 0 1 0 3-6.2M4 4v5h5', check: 'M5 13l4 4L19 7' };
const ic = (n, c = '') => `<svg class="ic ${c}" viewBox="0 0 24 24" aria-hidden="true"><path d="${ICONS[n]}"/></svg>`;
const count = (n, w = 'find') => `${n} ${w}${n === 1 ? '' : 's'}`;
const note = (from, text) => `<p class="note"><b>Idea from ${from}.</b> ${text}</p>`;
for (const h of ['https://images.unsplash.com', 'https://m.media-amazon.com']) document.head.insertAdjacentHTML('beforeend', `<link rel="preconnect" href="${h}">`);
// Photos are links to other sites, so each has a drawing to fall back on when it cannot load.
const picture = (f, lazy = true) => f.photo ? `<img ${f.stock ? `class="ph" srcset="${[160, 480, 900].map(w => `${UNS(STOCK[f.id], w)} ${w}w`).join(', ')}" sizes="${lazy === 'th' ? '80px' : lazy ? 'auto, 420px' : '720px'}"` : ''} src="${f.photo}" alt="" ${lazy === true ? 'loading="lazy"' : ''} decoding="async" referrerpolicy="no-referrer" onerror="this.outerHTML=ART.svg('${f.art ?? f.stand}')">` : ART.svg(f.art);
const signPhoto = (id, spare) => `<img class="ph" src="${UNS(id, 480)}" alt="" decoding="async" referrerpolicy="no-referrer" onerror="this.outerHTML=${spare}">`;
const deptPic = k => signPhoto(DEPT_PHOTO[k], `ART.svg('${DEPTS[k].art}')`), placePic = k => signPhoto(PLACE_PHOTO[k], `ART.room(setupsIn('${k}')[0])`);
// A small picture of a type, for chips and answers.
const TYPE_ART = { Monitor: 'monitor', Tablet: 'tablet', 'Graphics card': 'tower', 'Desk mat': 'mat', Lamp: 'lampDome' };
const typeArt = t => ART.svg(TYPE_ART[t] ?? FINDS.find(f => f.type === t && f.art).art);
const findUrl = f => `find.html?id=${f.id}`;
const label = f => [f.type, f.tier && TIERS[f.tier], !f.live && 'Sample'].filter(Boolean).join(' · ');

let stash = store.get('stash', []);
const saveBtn = f => `<button class="round save" type="button" data-save="${f.id}" aria-pressed="${stash.includes(f.id)}" aria-label="Save ${f.title}">${ic('save')}</button>`;
const card = f => `<article class="card" data-id="${f.id}"><div class="shot">${picture(f)}<dl class="peek" aria-hidden="true">${f.specs.slice(0, 3).map(([k, v]) => `<div><dt>${k}</dt><dd>${v}</dd></div>`).join('')}</dl></div>${saveBtn(f)}
  <span class="eyebrow">${label(f)}</span><h3><a href="${findUrl(f)}">${f.title}</a></h3><p class="spec">${f.specs.slice(0, 2).map(s => s[1]).join(' · ')}</p></article>`;
const questions = list => `<div class="qas">${list.map(([q, a], i) => `<div class="qa"><h3 style="font:inherit"><button type="button" aria-expanded="false" aria-controls="qa-${i}"><span aria-hidden="true">${String(i + 1).padStart(2, '0')}</span>${q}${ic('plus')}</button></h3><div class="fold" id="qa-${i}"><div><p>${a}</p></div></div></div>`).join('')}</div>`;

// A few finds that show the width of a shelf: one of each type first, then the rest.
const sampler = (k, n) => { const all = inDept(k), first = DEPTS[k].types.map(t => all.find(f => f.type === t)).filter(Boolean); return [...first, ...all.filter(f => !first.includes(f))].slice(0, n); };
// Themed setups. People can swap an item in a room; their choice is kept per setup.
const chosen = s => store.get('room-' + s.id, {});
const pickIn = (s, slot) => byId(chosen(s)[slot.s]) ?? byId(slot.picks[slot.on]);
const poster = (s, f) => `<article class="poster"><div class="pic-room">${ART.room(s, x => pickIn(s, x))}</div><div class="poster-t"><h3><a href="setup.html?id=${s.id}${f ? `&find=${f.id}` : ''}">${s.title}</a></h3><span class="round" aria-hidden="true">${ic('arrow')}</span></div><p>${s.line}</p></article>`;

// Points on a room picture. Pointing, tapping or tabbing to one shows the name of the find, which links to it.
const pins = (s, f = x => pickIn(s, x)) => s.slots.map(x => { const y = f(x); return `<span class="pin${x.p[0] > 900 ? ' flip' : ''}" data-pin="${y.id}" style="left:${x.p[0] / 16}%;top:${x.p[1] / 9}%"><button type="button" aria-expanded="false" aria-label="${x.n}: ${y.title}"></button><a href="${findUrl(y)}">${y.title}<small>${x.n}${y.live ? '' : ' · Sample'}</small></a></span>`; }).join('');

const setPin = (p, on) => { p.classList.toggle('on', on); $('button', p).setAttribute('aria-expanded', on); };
// The same room as a card, to finish a row of finds.
const roomCard = s => poster(s).replace('<div class="poster-t">', '<span class="eyebrow">In a room</span><div class="poster-t">');

// One swap for tabs, tiers and steps: the new content slides in from the side you are heading to.
function swap(el, html, dir = 1) { el.innerHTML = html; el.style.setProperty('--dx', `${18 * dir}px`); el.classList.remove('swap'); void el.offsetWidth; el.classList.add('swap'); }

// Arrow-key tabs. `onPick(index, direction)` runs after a change.
function tabs(list, onPick) {
  let all, now; const reset = () => { all = $$('[role=tab]', list); now = Math.max(0, all.findIndex(t => t.getAttribute('aria-selected') === 'true')); all.forEach((t, i) => { t.tabIndex = i === now ? 0 : -1; }); };
  const pick = (i, focus) => { if (i === now || i < 0) return; const dir = i > now ? 1 : -1; now = i; all.forEach((t, n) => { t.setAttribute('aria-selected', n === i); t.tabIndex = n === i ? 0 : -1; }); const t = all[i]; if (focus) t.focus({ preventScroll: true }); if (list.scrollWidth > list.clientWidth) list.scrollTo({ left: t.offsetLeft - list.offsetLeft - 40, behavior: still() ? 'instant' : 'smooth' }); onPick(i, dir); };
  list.addEventListener('click', e => pick(all.indexOf(e.target.closest('[role=tab]'))));
  list.addEventListener('keydown', e => { const n = { ArrowRight: now + 1, ArrowLeft: now - 1, Home: 0, End: all.length - 1 }[e.key]; if (n === undefined) return; e.preventDefault(); pick((n + all.length) % all.length, true); });
  reset(); return { reset };
}

// Sideways row: arrows move one screenful and switch off at the ends; the line shows how far along you are.
function row(root) {
  const r = $('.row', root), [prev, next] = $$('.arrows .round', root), bar = $('.track', root);
  const sync = () => { const max = r.scrollWidth - r.clientWidth; if (prev) { prev.disabled = r.scrollLeft < 4; next.disabled = r.scrollLeft > max - 4; } if (bar) { bar.hidden = max < 4; bar.style.setProperty('--p', Math.min(1, (r.scrollLeft + r.clientWidth) / r.scrollWidth)); } };
  if (!r.dataset.on) { r.dataset.on = 1; r.addEventListener('scroll', sync, { passive: true }); addEventListener('resize', sync); prev?.addEventListener('click', () => go(-1)); next?.addEventListener('click', () => go(1)); }
  const go = d => r.scrollBy({ left: d * r.clientWidth * .8, behavior: still() ? 'instant' : 'smooth' }); sync();
}
const arrows = what => `<div class="arrows" style="display:flex;gap:8px"><button class="round" type="button" aria-label="Previous ${what}">${ic('left')}</button><button class="round" type="button" aria-label="Next ${what}">${ic('arrow')}</button></div>`;

const PAGES = [['index', 'Overview'], ['home', 'Home'], ['browse', 'Browse'], ['room', 'Rooms'], ['setups', 'Setups'], ['setup', 'One setup'], ['find', 'Find'], ['finder', 'Finder'], ['motion', 'Motion']];
function chrome(page) {
  document.documentElement.classList.toggle('dark', store.get('dark', false)); document.documentElement.classList.toggle('notes', store.get('notes', false));
  const cur = p => p === page ? 'aria-current="page"' : '';
  document.body.insertAdjacentHTML('afterbegin', `<a class="skip" href="#main">Skip to content</a>
  <div class="pv"><b>Preview</b><nav aria-label="Preview pages">${PAGES.map(([p, n]) => `<a href="${p}.html" ${cur(p)}>${n}</a>`).join('')}</nav><button type="button" id="notes" aria-pressed="${store.get('notes', false)}"><i></i>Idea notes</button></div>
  <header class="nav"><div class="nav-in"><a class="brand" href="home.html" aria-label="Raccoon Hub home"><img src="../../../public/brand/icon.svg" alt="">Raccoon <em>Hub</em></a>
    <nav class="nav-links" aria-label="Main"><button type="button" class="browse-btn" aria-expanded="false" aria-controls="panel">Browse ${ic('down', 'turn')}</button><a href="room.html" ${cur('room')}>Rooms</a><a href="setups.html" ${cur('setups') || cur('setup')}>Setups</a><a href="finder.html" ${cur('finder')}>Help me choose</a></nav>
    <div class="nav-end"><form class="find-box wide" action="browse.html" role="search">${ic('search')}<input name="q" type="search" aria-label="Search finds" placeholder="Search finds"></form>
      <a class="round stash" href="browse.html?saved=1" aria-label="Your stash">${ic('save')}<b id="stash-n"></b></a><button class="round" type="button" id="theme"></button>
      <button class="round menu-btn browse-btn" type="button" aria-label="Browse menu" aria-expanded="false" aria-controls="panel">${ic('menu')}</button></div></div>
    <div class="panel" id="panel"><div class="p-aisles">${Object.entries(AISLES).map(([a, n]) => `<nav aria-label="${n}"><p class="eyebrow">${n}</p><div class="p-depts">${inAisle(a).map(([k, d]) => `<div><a class="p-dept" href="browse.html?dept=${k}"><span>${deptPic(k)}</span><strong>${d.name}</strong><small>${inDept(k).length}</small></a>${d.types.length > 1 ? `<div class="p-types">${d.types.map(t => `<a class="p-type" href="browse.html?dept=${k}&type=${encodeURIComponent(t)}">${typeName(t)}</a>`).join('')}</div>` : ''}</div>`).join('')}</div></nav>`).join('')}</div>
      <nav aria-label="Rooms"><p class="eyebrow">By room</p><div class="p-rooms">${Object.entries(PLACES).map(([k, r]) => `<a href="room.html?id=${k}"><span class="pic-room">${placePic(k)}</span>${r.name}</a>`).join('')}<a href="setups.html"><span class="pic-room">${ART.room(setupById('heist'))}</span>All ${SETUPS.length} setups</a></div></nav>
      <div class="p-more"><a href="finder.html">Help me choose</a><a href="browse.html">All finds</a></div></div></header>`);
  document.body.insertAdjacentHTML('beforeend', `<footer class="foot"><div class="wrap foot-in"><div><div class="display">We dig.<br>You find.</div><p>Prices and availability are shown on Amazon and may change.</p></div>
    ${Object.entries(AISLES).map(([a, n]) => `<nav aria-label="${n}"><p class="eyebrow">${n}</p>${inAisle(a).map(([k, d]) => `<a href="browse.html?dept=${k}">${d.name}</a>`).join('')}</nav>`).join('')}<nav aria-label="Rooms"><p class="eyebrow">Rooms</p>${Object.entries(PLACES).map(([k, r]) => `<a href="room.html?id=${k}">${r.name}</a>`).join('')}</nav><nav aria-label="More"><p class="eyebrow">More</p><a href="setups.html">Themed setups</a><a href="finder.html">Help me choose</a><a href="browse.html?saved=1">Your stash</a></nav></div></footer><p class="sr" aria-live="polite" id="live"></p>`);

  const themeBtn = $('#theme'), paint = () => { const d = document.documentElement.classList.contains('dark'); themeBtn.innerHTML = ic(d ? 'sun' : 'moon'); themeBtn.setAttribute('aria-label', d ? 'Switch to light mode' : 'Switch to dark mode'); };
  themeBtn.onclick = () => { store.set('dark', document.documentElement.classList.toggle('dark')); paint(); }; paint();
  $('#notes').onclick = e => { const on = document.documentElement.classList.toggle('notes'); store.set('notes', on); e.currentTarget.setAttribute('aria-pressed', on); };
  const panel = $('#panel'), openers = $$('.browse-btn'); const setPanel = (on, focus) => { panel.classList.toggle('open', on); openers.forEach(b => b.setAttribute('aria-expanded', on)); if (focus) openers.find(b => b.offsetWidth)?.focus(); };
  openers.forEach(b => b.onclick = () => setPanel(!panel.classList.contains('open')));
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && panel.classList.contains('open')) setPanel(false, true); });
  document.addEventListener('pointerdown', e => { if (!e.target.closest('.nav')) setPanel(false); }); panel.addEventListener('focusout', e => { if (e.relatedTarget && !e.relatedTarget.closest('.nav')) setPanel(false); });
  const badge = $('#stash-n'), tally = () => { badge.textContent = stash.length; badge.hidden = !stash.length; }; tally();
  document.addEventListener('click', e => {
    const s = e.target.closest('[data-save]');
    if (s) { const id = s.dataset.save, on = !stash.includes(id); stash = on ? [...stash, id] : stash.filter(x => x !== id); store.set('stash', stash); $$(`[data-save="${id}"]`).forEach(b => { b.setAttribute('aria-pressed', on); const t = $('[data-t]', b); if (t) t.textContent = on ? 'Saved' : 'Save'; }); tally(); badge.classList.remove('bump'); void badge.offsetWidth; badge.classList.add('bump'); $('#live').textContent = `${byId(id).title} ${on ? 'saved to' : 'removed from'} your stash`; document.dispatchEvent(new Event('stash')); }
    const pin = e.target.closest('.pin'); $$('.pin.on').forEach(p => p !== pin && setPin(p, false)); if (e.target.closest('.pin > button')) setPin(pin, !pin.classList.contains('on'));
    const q = e.target.closest('.qa button'); if (q) { const on = q.getAttribute('aria-expanded') !== 'true'; q.setAttribute('aria-expanded', on); document.getElementById(q.getAttribute('aria-controls')).classList.toggle('open', on); }
  });
}
