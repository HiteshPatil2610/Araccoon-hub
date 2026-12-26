import { Hono } from 'hono';
import { ipKey, limit, type AppEnv, type Ctx } from '../app';
import { listProducts, publishedFind, sitemapProducts, toPublic } from '../repo/products';
import { getSiteText } from '../repo/siteText';
import { escapeHtml, renderPage, type PageMeta } from '../lib/html';
import { ARTICLES } from '../../shared/generated/articles';
import { ARTICLES_FEED_PATH, articlePath, formatArticleDate, type Article } from '../../shared/articles';
import { DEFAULT_SITE_TEXT, roomText, type SiteText } from '../../shared/siteText';
import { findBySlug, findIdPrefix, findPath } from '../../shared/finds';
import { COLLECTION_SLUG, collectionPath, type CollectionSummary, type PublicCollection } from '../../shared/collections';
import { getPublicCollection, listPublicCollections } from '../repo/collections';
import { formatProductCopy } from '../../shared/productCopy';
import { HERO_ART } from '../../shared/heroArt';
import { BROWSE_META, FINDER_META } from '../../shared/sitePages';
import { PRIVACY_INTRO, PRIVACY_META, PRIVACY_SECTIONS, PRIVACY_UPDATED } from '../../shared/privacy';
import { isRoom, roomsOf } from '../../shared/shelves';
import { findsIn, setupPath, type PublicSetup } from '../../shared/setups';
import { SETUP_SLUG } from '../../shared/setupSchema';
import { openRooms } from '../../shared/rooms';
import { listPublicSetups } from '../repo/setups';
import type { PublicProduct } from '../../shared/types';

// Public pages are served by the Worker (see run_worker_first in wrangler.jsonc)
// so their first HTML already carries the real title, description, share
// tags, structured data and the data the page needs. The React app then
// renders from that data without waiting on the API.

export const SHARE_IMAGE = '/og-image.jpg';
const SHARE_IMAGE_ALT = 'Raccoon Hub: the raccoon mascot in a hoodie and headphones, arms crossed, beside the words Raccoon Hub';
const PAGE_TTL_SECONDS = 60;

export const pageRoutes = new Hono<AppEnv>();

/** The site's public origin: the configured passkey origin (verified https) in production, else wherever it is running. */
const siteOrigin = (c: Ctx) => new URL(c.get('deps').config.environment === 'production' ? c.get('deps').config.passkey.origin : c.req.url).origin;
const absolute = (c: Ctx, path: string) => (/^https:\/\//.test(path) ? path : `${siteOrigin(c)}${path}`);
const isProduction = (c: Ctx) => c.get('deps').config.environment === 'production';

const templates = new WeakMap<object, string>();

async function template(c: Ctx): Promise<string> {
  const { assets } = c.get('deps');
  const cached = assets && templates.get(assets);
  if (cached) return cached;
  if (!assets) throw new Error('The ASSETS binding is not configured.');
  const res = await assets.fetch(new Request(new URL('/', c.req.url)));
  if (!res.ok) throw new Error(`index.html could not be loaded (${res.status}).`);
  const html = await res.text();
  if (isProduction(c)) templates.set(assets, html); // fixed per deploy; dev keeps Vite's live version
  return html;
}

type Rendered = { status: 200 | 404; meta: PageMeta; data: { siteText: SiteText; products?: PublicProduct[]; collections?: CollectionSummary[]; setups?: PublicSetup[]; collection?: PublicCollection }; noscript: string; cacheable: boolean };

/** Serves a page from the edge cache, or renders and caches it. Query strings never vary the HTML. */
async function servePage(c: Ctx, render: () => Promise<Rendered>) {
  const { pageCache } = c.get('deps');
  const url = new URL(c.req.path, siteOrigin(c));
  const version = c.get('deps').telemetry?.version;
  if (version) url.searchParams.set('release', version);
  const key = new Request(url);
  const hit = await pageCache?.match(key).catch(() => undefined);
  if (hit) {
    const res = new Response(hit.body, hit);
    res.headers.set('Cache-Control', 'public, max-age=15, must-revalidate');
    res.headers.set('X-Page-Cache', 'HIT');
    return res;
  }

  await limit(c, 'page', ipKey(c), 300, 60, true);
  const page = await render();
  let html: string;
  try {
    html = renderPage(await template(c), page.meta, page.data, page.noscript);
  } catch {
    console.error({ event: 'page_template_unavailable', correlationId: c.get('correlationId') });
    return c.html('<!doctype html><meta charset="utf-8"><title>Raccoon Hub</title><p>The site is briefly unavailable. Please try again in a moment.</p>', 503, { 'Retry-After': '30', 'Cache-Control': 'no-store' });
  }
  const res = new Response(html, {
    status: page.status,
    headers: { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': page.cacheable && page.status === 200 ? 'public, max-age=15, must-revalidate' : 'no-store', 'X-Page-Cache': 'MISS' },
  });
  if (pageCache && page.cacheable && page.status === 200) {
    const stored = res.clone();
    stored.headers.set('Cache-Control', `public, max-age=${PAGE_TTL_SECONDS}`);
    const put = pageCache.put(key, stored).catch(() => console.error({ event: 'page_cache_put_failed', correlationId: c.get('correlationId') }));
    try { c.executionCtx.waitUntil(put); } catch { await put; }
  }
  return res;
}

const EMBED_MAX = 24;

/** Site text and catalog; a database outage still renders the page (with defaults, uncached). */
async function loadData(c: Ctx, withProducts: boolean, withCollections = false, ids?: string[]): Promise<{ siteText: SiteText; products: PublicProduct[] | null; collections: CollectionSummary[] | null; setups: PublicSetup[] | null; ok: boolean }> {
  try {
    const db = c.get('db');
    const [siteText, rows, collections, setups] = await Promise.all([
      getSiteText(db),
      withProducts ? listProducts(db, { statuses: ['published'], limit: ids?.length ?? (c.req.path === '/browse' ? EMBED_MAX + 1 : c.req.path === '/' ? 60 : 201), ids }) : Promise.resolve(null),
      withCollections ? listPublicCollections(db) : Promise.resolve(null),
      // Pages that show the whole catalog also show setups.
      withProducts && !ids ? listPublicSetups(db) : Promise.resolve(null),
    ]);
    return { siteText, products: rows ? rows.map(toPublic) : null, collections: collections ? collections.map(({ updatedAt: _updatedAt, ...summary }) => summary) : null, setups: setups ? setups.map(({ updatedAt: _updatedAt, ...setup }) => setup) : null, ok: true };
  } catch {
    console.error({ event: 'page_data_unavailable', correlationId: c.get('correlationId') });
    return { siteText: DEFAULT_SITE_TEXT, products: null, collections: null, setups: null, ok: false };
  }
}

const organization = (c: Ctx) => ({ '@type': 'Organization', name: 'Raccoon Hub', url: `${siteOrigin(c)}/`, logo: absolute(c, '/favicon.svg') });

pageRoutes.get('/', (c) => servePage(c, async () => {
  const { siteText, products, collections, setups, ok } = await loadData(c, true, true);
  const list = (products ?? []).slice(0, 60);
  return {
    status: 200,
    cacheable: ok,
    meta: {
      title: siteText.seoTitle,
      description: siteText.seoDescription,
      url: `${siteOrigin(c)}/`,
      image: absolute(c, SHARE_IMAGE),
      imageAlt: SHARE_IMAGE_ALT,
      type: 'website',
      noindex: !isProduction(c),
      preloadImage: HERO_ART,
      jsonLd: [{ '@context': 'https://schema.org', '@type': 'WebSite', name: 'Raccoon Hub', url: `${siteOrigin(c)}/`, description: siteText.seoDescription, publisher: organization(c) }],
    },
    data: { siteText, products: products && products.length <= EMBED_MAX ? products : undefined, collections: collections ?? undefined, setups: setups ?? undefined },
    noscript: [
      `<h1>Raccoon Hub</h1>`,
      `<p>${escapeHtml(siteText.heroBlurb)}</p>`,
      list.length ? `<h2>The current finds</h2><ul>${list.map(p => `<li><strong>${escapeHtml(p.title)}</strong> — ${escapeHtml(p.category)}</li>`).join('')}</ul>` : '',
      collections?.length ? `<h2>Collections</h2><ul>${collections.map(col => `<li><a href="${collectionPath(col.slug)}">${escapeHtml(col.title)}</a></li>`).join('')}</ul>` : '',
      `<p>Turn on JavaScript to browse the finds and open them on Amazon. <a href="/browse">All finds</a> · <a href="/setups">Setups</a> · <a href="/articles">Read the journal</a>.</p>`,
      `<p>As an Amazon Associate I earn from qualifying purchases.</p>`,
    ].join(''),
  };
}));

/** One line of plain text for a description tag: the first `max` characters, cut at a word. */
function summary(text: string, max = 200): string {
  const flat = text.replace(/\s+/g, ' ').trim();
  if (flat.length <= max) return flat;
  const cut = flat.slice(0, max - 1);
  return `${cut.slice(0, cut.lastIndexOf(' ') > 80 ? cut.lastIndexOf(' ') : cut.length)}…`;
}

/** A list of finds as plain links, for the noscript version of a page. */
const findLinks = (finds: readonly PublicProduct[]) => finds.length ? `<ul>${finds.slice(0, 60).map(p => {
  const { title } = formatProductCopy(p.title, p.description);
  return `<li><a href="${findPath({ id: p.id, title })}">${escapeHtml(title)}</a></li>`;
}).join('')}</ul>` : '';

interface BrowsingPage { path: string; title: string; description: string; heading: string; finds: readonly PublicProduct[]; links?: string; /** Too few finds to be worth a search result yet. */ thin?: boolean; image?: string | null; imageAlt?: string }

/** Pages that show the catalog some way: the app renders them from the same embedded finds as the home page. */
async function browsingPage(c: Ctx, describe: (finds: PublicProduct[], setups: PublicSetup[], text: SiteText) => BrowsingPage | null): Promise<Rendered> {
  const { siteText, products, setups, ok } = await loadData(c, true);
  const page = describe(products ?? [], setups ?? [], siteText);
  // Only claim a page is missing when the database answered.
  if (!page) return ok ? notHere(c) : browsingPage(c, finds => ({ ...BROWSE_META, path: c.req.path, heading: 'Raccoon Hub', finds, thin: true }));
  const url = `${siteOrigin(c)}${page.path}`;
  return {
    status: 200,
    cacheable: ok,
    meta: {
      title: page.title, description: page.description, url, image: page.image ?? absolute(c, SHARE_IMAGE), imageAlt: page.image ? page.imageAlt || page.heading : SHARE_IMAGE_ALT, type: 'website', noindex: !isProduction(c) || !ok || Boolean(page.thin),
      jsonLd: [{ '@context': 'https://schema.org', '@type': 'CollectionPage', name: page.heading, description: page.description, url, isPartOf: { '@type': 'WebSite', name: 'Raccoon Hub', url: `${siteOrigin(c)}/` } }],
    },
    data: { siteText, products: products && products.length <= EMBED_MAX ? products : undefined, setups: setups ?? undefined },
    noscript: [
      `<h1>${escapeHtml(page.heading)}</h1>`, `<p>${escapeHtml(page.description)}</p>`, page.links ?? '', findLinks(page.finds),
      '<p><a href="/">Raccoon Hub home</a></p>', '<p>As an Amazon Associate I earn from qualifying purchases.</p>',
    ].join(''),
  };
}

pageRoutes.get('/browse', (c) => servePage(c, () => browsingPage(c, finds => ({ ...BROWSE_META, path: '/browse', heading: 'All finds', finds }))));
pageRoutes.get('/finder', (c) => servePage(c, () => browsingPage(c, finds => ({ ...FINDER_META, path: '/finder', heading: 'Help me choose', finds }))));
pageRoutes.get('/privacy', (c) => servePage(c, async () => {
  const { siteText, ok } = await loadData(c, false);
  const url = `${siteOrigin(c)}/privacy`;
  return {
    status: 200,
    cacheable: ok,
    meta: { ...PRIVACY_META, url, image: absolute(c, SHARE_IMAGE), imageAlt: SHARE_IMAGE_ALT, type: 'website', noindex: !isProduction(c), jsonLd: [] },
    data: { siteText },
    noscript: [
      '<h1>Privacy</h1>', `<p>${escapeHtml(PRIVACY_INTRO)}</p>`, `<p>Updated ${PRIVACY_UPDATED}</p>`,
      ...PRIVACY_SECTIONS.map(s => `<h2>${escapeHtml(s.title)}</h2>${s.text.map(t => `<p>${escapeHtml(t)}</p>`).join('')}${s.list ? `<ul>${s.list.map(i => `<li>${escapeHtml(i)}</li>`).join('')}</ul>` : ''}`),
      siteText.privacyEmail ? `<p>Questions: ${escapeHtml(siteText.privacyEmail)}</p>` : '',
      '<p><a href="/">Raccoon Hub home</a></p>',
    ].join(''),
  };
}));
pageRoutes.get('/rooms', (c) => servePage(c, () => browsingPage(c, (finds, setups, text) => {
  const rooms = openRooms(finds, setups);
  return {
    path: '/rooms', title: `${text.roomsTitle} — Raccoon Hub`, description: text.roomsLine, heading: text.roomsTitle, finds, thin: !rooms.length,
    links: `<ul>${rooms.map(r => `<li><a href="/rooms/${r.key}">${escapeHtml(roomText(text, r.key).name)}</a></li>`).join('')}</ul>`,
  };
})));
pageRoutes.get('/setups', (c) => servePage(c, () => browsingPage(c, (_finds, setups, text) => ({
  path: '/setups', title: `${text.setupsTitle} — Raccoon Hub`, description: text.setupsLine, heading: text.setupsTitle, finds: [], thin: !setups.length, image: setups.find(s => s.photoUrl)?.photoUrl,
  links: `<ul>${setups.map(s => `<li><a href="${setupPath(s.slug)}">${escapeHtml(s.title)}</a> — ${escapeHtml(s.line)}</li>`).join('')}</ul>`,
}))));

const notHere = async (c: Ctx): Promise<Rendered> => ({
  status: 404, cacheable: false, data: { siteText: (await loadData(c, false)).siteText },
  meta: { title: 'Page not found — Raccoon Hub', description: 'This page does not exist.', url: `${siteOrigin(c)}/`, image: absolute(c, SHARE_IMAGE), imageAlt: SHARE_IMAGE_ALT, type: 'website', noindex: true },
  noscript: '<h1>Nothing here</h1><p><a href="/browse">See all finds</a></p>',
});

pageRoutes.get('/rooms/:room', (c) => servePage(c, () => {
  const key = c.req.param('room');
  if (!isRoom(key)) return notHere(c);
  return browsingPage(c, (finds, setups, text) => {
    const room = roomText(text, key), open = openRooms(finds, setups).find(r => r.key === key);
    return {
      path: `/rooms/${key}`, title: `${room.name} finds — Raccoon Hub`, description: `${room.line} Hand-picked finds for ${room.of}.`, heading: `${room.name} finds`,
      finds: finds.filter(p => roomsOf(p).includes(key)), thin: !open, image: open?.setups.find(s => s.photoUrl)?.photoUrl,
      links: `<ul>${(open?.setups ?? []).map(s => `<li><a href="${setupPath(s.slug)}">${escapeHtml(s.title)}</a></li>`).join('')}</ul>`,
    };
  });
}));
pageRoutes.get('/setups/:setup', (c) => servePage(c, () => {
  const slug = c.req.param('setup');
  if (slug.length > 70 || !SETUP_SLUG.test(slug)) return notHere(c);
  return browsingPage(c, (finds, setups, text) => {
    const setup = setups.find(s => s.slug === slug);
    return setup ? {
      path: setupPath(slug), title: `${setup.title} — Raccoon Hub`, description: summary([setup.line, setup.story].filter(Boolean).join(' ') || text.setupsLine),
      heading: setup.title, finds: findsIn(setup, finds).map(i => i.find), image: setup.photoUrl, imageAlt: setup.photoAlt,
    } : null;
  });
}));

// A find's own address, with its title, description and photo for link previews.
pageRoutes.get('/find/:slug', (c) => servePage(c, async () => {
  const { siteText, products, collections, setups, ok } = await loadData(c, true, true);
  const slug = c.req.param('slug');
  const prefix = findIdPrefix(slug);
  let find = products ? findBySlug(products, slug) : null;
  if (!find && prefix && (!products || products.length > EMBED_MAX)) {
    try {
      find = await publishedFind(c.get('db'), prefix);
    } catch {
      // As on the home page, let the client retry instead of caching a false 404.
      return {
        status: 200, cacheable: false, data: { siteText },
        meta: { title: siteText.seoTitle, description: siteText.seoDescription, url: absolute(c, c.req.path),
          image: absolute(c, SHARE_IMAGE), imageAlt: SHARE_IMAGE_ALT, type: 'website', noindex: true },
        noscript: '<p>Finds are temporarily unavailable. Please try again.</p>',
      };
    }
  }
  const data = { siteText, products: products && products.length <= EMBED_MAX ? products : undefined, collections: collections ?? undefined, setups: setups ?? undefined };
  if (!find) {
    return {
      status: 404, cacheable: false, data,
      meta: { title: 'Find not available — Raccoon Hub', description: 'This find is no longer on Raccoon Hub.', url: `${siteOrigin(c)}/`, image: absolute(c, SHARE_IMAGE), imageAlt: SHARE_IMAGE_ALT, type: 'website', noindex: true },
      noscript: '<h1>This find is no longer available</h1><p><a href="/">See the current finds</a></p>',
    };
  }
  const copy = formatProductCopy(find.title, find.description);
  const description = summary(find.pickNote || copy.description || siteText.seoDescription);
  const url = `${siteOrigin(c)}${findPath({ id: find.id, title: copy.title })}`;
  return {
    status: 200,
    cacheable: ok,
    meta: {
      title: `${copy.title} — Raccoon Hub`, description, url, image: find.imageUrl, imageAlt: copy.title, type: 'website', noindex: !isProduction(c),
      jsonLd: [{ '@context': 'https://schema.org', '@type': 'WebPage', name: copy.title, description, url, primaryImageOfPage: find.imageUrl, isPartOf: { '@type': 'WebSite', name: 'Raccoon Hub', url: `${siteOrigin(c)}/` } }],
    },
    data,
    noscript: [
      `<h1>${escapeHtml(copy.title)}</h1>`,
      `<p>${escapeHtml(find.category)}</p>`,
      find.pickNote ? `<p><strong>Why we picked it:</strong> ${escapeHtml(find.pickNote)}</p>` : '',
      copy.description ? `<p>${escapeHtml(copy.description)}</p>` : '',
      `<p><a href="/r/${find.id}" rel="nofollow sponsored">View on Amazon</a> · <a href="/">See all finds</a></p>`,
      `<p>As an Amazon Associate I earn from qualifying purchases.</p>`,
    ].join(''),
  };
}));

// A collection's own page: its title, description and finds, with the first find's image for link previews.
pageRoutes.get('/collections/:slug', (c) => servePage(c, async () => {
  const slug = c.req.param('slug');
  let siteText = DEFAULT_SITE_TEXT;
  let found: Awaited<ReturnType<typeof getPublicCollection>>;
  let ok = true;
  try {
    const db = c.get('db');
    [siteText, found] = await Promise.all([getSiteText(db), slug.length <= 70 && COLLECTION_SLUG.test(slug) ? getPublicCollection(db, slug) : Promise.resolve(undefined)]);
  } catch {
    console.error({ event: 'page_data_unavailable', correlationId: c.get('correlationId') });
    ok = false;
  }
  if (!ok) {
    // The database is down: let the app try the API rather than claim the collection is gone.
    return {
      status: 200, cacheable: false, data: { siteText },
      meta: { title: 'Collection — Raccoon Hub', description: siteText.seoDescription, url: `${siteOrigin(c)}${collectionPath(slug)}`, image: absolute(c, SHARE_IMAGE), imageAlt: SHARE_IMAGE_ALT, type: 'website', noindex: true },
      noscript: '<h1>Collection</h1><p>This page is briefly unavailable. <a href="/">See the current finds</a></p>',
    };
  }
  if (!found) {
    return {
      status: 404, cacheable: false, data: { siteText },
      meta: { title: 'Collection not available — Raccoon Hub', description: 'This collection is not on Raccoon Hub.', url: `${siteOrigin(c)}/`, image: absolute(c, SHARE_IMAGE), imageAlt: SHARE_IMAGE_ALT, type: 'website', noindex: true },
      noscript: '<h1>This collection is not available</h1><p><a href="/">See the current finds</a></p>',
    };
  }
  const collection: PublicCollection = { ...found.summary, products: found.products.map(toPublic) };
  const names = collection.products.map(p => formatProductCopy(p.title, p.description).title);
  const description = summary(collection.description || `${collection.productCount} hand-picked finds: ${names.join(', ')}.`);
  const url = `${siteOrigin(c)}${collectionPath(collection.slug)}`;
  const cover = collection.coverImageUrl;
  return {
    status: 200,
    cacheable: true,
    meta: {
      title: `${collection.title} — Raccoon Hub`, description, url, image: cover ?? absolute(c, SHARE_IMAGE), imageAlt: cover ? `${collection.title}: ${names[0]}` : SHARE_IMAGE_ALT, type: 'website', noindex: !isProduction(c),
      jsonLd: [{
        '@context': 'https://schema.org', '@type': 'CollectionPage', name: collection.title, description, url,
        isPartOf: { '@type': 'WebSite', name: 'Raccoon Hub', url: `${siteOrigin(c)}/` },
        mainEntity: { '@type': 'ItemList', numberOfItems: collection.productCount, itemListElement: collection.products.map((p, i) => ({ '@type': 'ListItem', position: i + 1, name: names[i], url: absolute(c, findPath({ id: p.id, title: names[i]! })) })) },
      }],
    },
    data: { siteText, collection },
    noscript: [
      `<h1>${escapeHtml(collection.title)}</h1>`,
      collection.description ? `<p>${escapeHtml(collection.description)}</p>` : '',
      `<ul>${collection.products.map((p, i) => `<li><a href="${findPath({ id: p.id, title: names[i]! })}">${escapeHtml(names[i]!)}</a> — ${escapeHtml(p.category)}</li>`).join('')}</ul>`,
      `<p><a href="/">See all finds</a></p>`,
      `<p>As an Amazon Associate I earn from qualifying purchases.</p>`,
    ].join(''),
  };
}));

pageRoutes.get('/articles', (c) => servePage(c, async () => {
  const { siteText } = await loadData(c, false);
  const title = 'Journal — Raccoon Hub';
  const description = 'Roundups, notes from use and small-upgrade ideas from Raccoon Hub.';
  return {
    status: 200,
    cacheable: true,
    meta: {
      title, description, url: `${siteOrigin(c)}/articles`, image: absolute(c, SHARE_IMAGE), imageAlt: SHARE_IMAGE_ALT, type: 'website', noindex: !isProduction(c),
      feedUrl: absolute(c, ARTICLES_FEED_PATH),
      jsonLd: [{
        '@context': 'https://schema.org', '@type': 'Blog', name: 'Raccoon Hub journal', url: `${siteOrigin(c)}/articles`, publisher: organization(c),
        blogPost: ARTICLES.map(a => ({ '@type': 'BlogPosting', headline: a.title, url: absolute(c, articlePath(a.slug)), datePublished: a.date })),
      }],
    },
    data: { siteText },
    noscript: `<h1>Journal</h1><ul>${ARTICLES.map(a => `<li><a href="${articlePath(a.slug)}">${escapeHtml(a.title)}</a> — ${escapeHtml(a.description)}</li>`).join('')}</ul>`,
  };
}));

// RSS 2.0 feed of published articles, newest first. Registered before /articles/:slug so "feed.xml" is not read as a slug.
// Items carry the summary only: article bodies use site-relative links that feed readers would not resolve.
pageRoutes.get(ARTICLES_FEED_PATH, (c) => {
  const published = ARTICLES.filter(a => !a.draft).sort((a, b) => b.date.localeCompare(a.date)).slice(0, 50);
  const rfc822 = (day: string) => new Date(`${day}T00:00:00Z`).toUTCString();
  const latest = published.map(a => a.updated ?? a.date).sort().at(-1);
  const feedUrl = absolute(c, ARTICLES_FEED_PATH);
  const items = published.map(a => {
    const url = escapeHtml(absolute(c, articlePath(a.slug)));
    return `    <item>\n      <title>${escapeHtml(a.title)}</title>\n      <link>${url}</link>\n      <guid isPermaLink="true">${url}</guid>\n      <pubDate>${rfc822(a.date)}</pubDate>\n      <description>${escapeHtml(a.description)}</description>\n    </item>`;
  });
  const body = [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">',
    '  <channel>',
    '    <title>Raccoon Hub journal</title>',
    `    <link>${escapeHtml(absolute(c, '/articles'))}</link>`,
    '    <description>Roundups, notes from use and small-upgrade ideas from Raccoon Hub.</description>',
    '    <language>en</language>',
    `    <atom:link href="${escapeHtml(feedUrl)}" rel="self" type="application/rss+xml" />`,
    latest ? `    <lastBuildDate>${rfc822(latest)}</lastBuildDate>` : '',
    ...items,
    '  </channel>',
    '</rss>',
  ].filter(Boolean).join('\n') + '\n';
  c.header('Content-Type', 'application/rss+xml; charset=utf-8');
  c.header('Cache-Control', 'public, max-age=3600');
  if (!isProduction(c)) c.header('X-Robots-Tag', 'noindex');
  return c.body(body);
});

pageRoutes.get('/articles/:slug', (c) => servePage(c, async () => {
  const article = ARTICLES.find(a => a.slug === c.req.param('slug'));
  const { siteText, products, ok } = await loadData(c, !!article?.products.length, false, article?.products);
  if (!article) {
    return {
      status: 404, cacheable: false, data: { siteText },
      meta: { title: 'Not found — Raccoon Hub', description: 'This page does not exist.', url: `${siteOrigin(c)}${c.req.path}`, image: absolute(c, SHARE_IMAGE), imageAlt: SHARE_IMAGE_ALT, type: 'website', noindex: true },
      noscript: '<h1>Nothing here</h1><p><a href="/articles">See all articles</a></p>',
    };
  }
  const featured = products;
  return {
    status: 200,
    cacheable: ok,
    meta: articleMeta(c, article),
    data: featured ? { siteText, products: featured } : { siteText },
    noscript: `<article><h1>${escapeHtml(article.title)}</h1><p>${formatArticleDate(article.date)}</p>${article.html}</article>`,
  };
}));

function articleMeta(c: Ctx, a: Article): PageMeta {
  const url = absolute(c, articlePath(a.slug));
  const image = absolute(c, a.image ?? SHARE_IMAGE);
  return {
    title: `${a.title} — Raccoon Hub`, description: a.description, url, image, imageAlt: a.image ? a.imageAlt : SHARE_IMAGE_ALT,
    type: 'article', noindex: a.draft || !isProduction(c), feedUrl: absolute(c, ARTICLES_FEED_PATH),
    publishedTime: a.date, modifiedTime: a.updated ?? undefined,
    jsonLd: [{
      '@context': 'https://schema.org', '@type': 'BlogPosting', headline: a.title, description: a.description,
      datePublished: a.date, dateModified: a.updated ?? a.date, image, url, mainEntityOfPage: url,
      author: organization(c), publisher: organization(c),
    }],
  };
}

pageRoutes.get('/robots.txt', (c) => {
  c.header('Cache-Control', 'public, max-age=3600');
  if (!isProduction(c)) return c.text('# Not the live site: keep it out of search results.\nUser-agent: *\nDisallow: /\n');
  return c.text([
    'User-agent: *',
    'Allow: /',
    'Disallow: /admin',
    'Disallow: /api/',
    'Disallow: /r/',
    'Disallow: /stash', // visitors' own lists and shared-list links: personal, not pages to index
    '',
    `Sitemap: ${siteOrigin(c)}/sitemap.xml`,
    '',
  ].join('\n'));
});

pageRoutes.get('/sitemap.xml', async (c) => {
  // Finds are listed when the database answers; an outage still serves the rest of the sitemap.
  let finds: { loc: string; lastmod: string | undefined }[] = [];
  let rooms: { loc: string; lastmod: string | undefined }[] = [];
  try {
    const [rows, collections, setups] = await Promise.all([sitemapProducts(c.get('db')), listPublicCollections(c.get('db')), listPublicSetups(c.get('db'))]);
    finds = collections.map(col => ({ loc: absolute(c, collectionPath(col.slug)), lastmod: col.updatedAt.slice(0, 10) }));
    // Rooms are listed only once they have enough finds to be worth a visit.
    const open = openRooms(rows.map(r => ({ id: r.id, title: r.title, description: r.description, productType: r.product_type, category: r.category }) as PublicProduct), setups);
    rooms = [
      ...(open.length ? ['/rooms', ...open.map(r => `/rooms/${r.key}`)] : []).map(path => ({ loc: absolute(c, path), lastmod: undefined })),
      ...(setups.length ? [{ loc: absolute(c, '/setups'), lastmod: undefined }] : []),
      ...setups.map(s => ({ loc: absolute(c, setupPath(s.slug)), lastmod: s.updatedAt.slice(0, 10) })),
    ];
    finds.push(...rows.map(r => ({ loc: absolute(c, findPath({ id: r.id, title: formatProductCopy(r.title, r.description).title })), lastmod: r.updated_at.toISOString().slice(0, 10) })));
  } catch {
    console.error({ event: 'sitemap_finds_unavailable', correlationId: c.get('correlationId') });
  }
  const latest = ARTICLES.map(a => a.updated ?? a.date).sort().at(-1);
  const urls = [
    { loc: `${siteOrigin(c)}/`, lastmod: undefined as string | undefined },
    { loc: `${siteOrigin(c)}/browse`, lastmod: undefined },
    { loc: `${siteOrigin(c)}/finder`, lastmod: undefined },
    { loc: `${siteOrigin(c)}/privacy`, lastmod: PRIVACY_UPDATED },
    ...rooms,
    { loc: `${siteOrigin(c)}/articles`, lastmod: latest },
    ...ARTICLES.filter(a => !a.draft).map(a => ({ loc: absolute(c, articlePath(a.slug)), lastmod: a.updated ?? a.date })),
    ...finds,
  ];
  const body = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls
    .map(u => `  <url><loc>${escapeHtml(u.loc)}</loc>${u.lastmod ? `<lastmod>${u.lastmod}</lastmod>` : ''}</url>`).join('\n')}\n</urlset>\n`;
  c.header('Content-Type', 'application/xml; charset=utf-8');
  c.header('Cache-Control', 'public, max-age=3600');
  return c.body(body);
});
