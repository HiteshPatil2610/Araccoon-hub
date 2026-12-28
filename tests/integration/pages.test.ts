import { PRIVACY_SECTIONS } from '../../shared/privacy';
import { describe, it, before, after, beforeEach, mock } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { createTestContext, integrationSkipReason, VALID_PRODUCT, type TestContext, type Browser } from '../support/testApp';
import { INITIAL_DATA_ID, type InitialData } from '../../shared/initialData';
import { DEFAULT_SITE_TEXT } from '../../shared/siteText';
import { ARTICLES } from '../../shared/generated/articles';
import { findPath } from '../../shared/finds';

function embedded(html: string): InitialData {
  const m = new RegExp(`<script type="application/json" id="${INITIAL_DATA_ID}">([\\s\\S]*?)</script>`).exec(html);
  assert.ok(m, 'page embeds initial data');
  return JSON.parse(m[1]!);
}

describe('site text and Worker-rendered pages', { skip: integrationSkipReason }, () => {
  let t: TestContext;
  let owner: Browser;

  before(async () => {
    mock.method(console, 'error', () => {});
    t = await createTestContext();
    owner = (await t.setupOwner()).browser;
  });
  after(async () => { mock.restoreAll(); await t?.close(); });
  beforeEach(async () => {
    await t.db.query('DELETE FROM site_text');
    await t.db.query('DELETE FROM products');
  });

  it('withdraws a published find from the page, sitemap and redirect when returned to draft', async () => {
    const visitor = t.browser();
    const created = await owner.post('/api/admin/products', { ...VALID_PRODUCT, status: 'draft' });
    assert.equal(created.status, 201);
    const url = findPath(created.body);
    const edit = '/api/admin/products/' + created.body.id;
    assert.equal((await visitor.get(url)).status, 404);
    assert.equal((await owner.patch(edit, { status: 'published' })).status, 200);
    assert.equal((await visitor.get(url)).status, 200);
    assert.ok((await visitor.get('/sitemap.xml')).text.includes(url));
    assert.equal((await owner.patch(edit, { status: 'draft' })).status, 200);
    assert.equal((await visitor.get(url)).status, 404);
    assert.ok(!(await visitor.get('/sitemap.xml')).text.includes(url));
    assert.equal((await visitor.get('/r/' + created.body.id)).status, 404);
  });

  it('paginates tied rows and resolves published links beyond 1,000 without exposing drafts', async () => {
    const visitor = t.browser();
    const last = (await owner.post('/api/admin/products', {
      ...VALID_PRODUCT, title: 'Last lamp', featured: false, sortOrder: 42,
    })).body;
    await t.db.query(`INSERT INTO products(title,category,image_url,affiliate_url)
      SELECT 'Sample ' || i, category, image_url, affiliate_url FROM products CROSS JOIN generate_series(1,1000) i`);
    const draft = (await owner.post('/api/admin/products', { ...VALID_PRODUCT, status: 'draft', sortOrder: 43, featured: false })).body;
    const first = await visitor.get('/api/products?page=1&pageSize=500');
    const second = await visitor.get('/api/products?page=2&pageSize=500');
    assert.equal(new Set([...first.body, ...second.body].map(p => p.id)).size, 1000);
    const tail = await visitor.get('/api/products?page=3&pageSize=500');
    assert.equal(tail.body.length, 1);
    assert.equal(tail.body[0].id, last.id);
    assert.ok(!('affiliateUrl' in tail.body[0]));
    assert.equal((await visitor.get('/api/products?page=0')).status, 400);
    assert.equal((await owner.get('/api/admin/products?pageSize=1001')).status, 400);
    assert.equal((await visitor.get('/api/admin/products?page=2')).status, 401);
    assert.equal((await owner.get('/api/admin/products?page=2&pageSize=1000')).body.length, 2);
    assert.equal((await owner.get('/api/admin/products')).body.length, 50);
    assert.equal((await visitor.get('/api/products')).body.length, 24);
    assert.equal(first.headers.get('x-has-more'), 'true');
    assert.equal(tail.headers.get('x-has-more'), 'false');
    const page = await visitor.get(findPath(last));
    assert.equal(page.status, 200);
    assert.ok(page.text.includes('/r/' + last.id));
    assert.equal(embedded(page.text).products, undefined, 'a partial catalog must not look complete');
    assert.equal((await visitor.get(findPath(draft))).status, 404);
    const sitemap = (await visitor.get('/sitemap.xml')).text;
    assert.ok(sitemap.includes(findPath(last)));
    assert.ok(!sitemap.includes(findPath(draft)));
  });

  it('only owners can read or change site text, and writes need the site origin', async () => {
    const visitor = t.browser();
    assert.equal((await visitor.get('/api/admin/site-text')).status, 401);
    assert.equal((await visitor.request('PUT', '/api/admin/site-text', { body: { heroBlurb: 'Hacked' } })).status, 401);
    const crossSite = await owner.request('PUT', '/api/admin/site-text', { body: { heroBlurb: 'Hi' }, origin: 'https://evil.example' });
    assert.equal(crossSite.status, 403);
    assert.deepEqual((await t.db.query('SELECT * FROM site_text')).rows, []);
  });

  it('saves, validates, audits and resets site text', async () => {
    const start = await owner.get('/api/admin/site-text');
    assert.equal(start.status, 200, start.text);
    assert.deepEqual(start.body.values, DEFAULT_SITE_TEXT);
    assert.deepEqual(start.body.customized, []);

    for (const bad of [{ heroBlurb: 'x'.repeat(221) }, { heroBlurb: '   ' }, { heroBlurb: 'two\nlines' }, { unknownKey: 'x' }]) {
      const res = await owner.request('PUT', '/api/admin/site-text', { body: bad });
      assert.equal(res.status, 400, JSON.stringify(bad));
    }

    const saved = await owner.request('PUT', '/api/admin/site-text', { body: { heroBlurb: '  New hero text.  ', seoTitle: 'Raccoon Hub — fresh finds' } });
    assert.equal(saved.status, 200, saved.text);
    assert.equal(saved.body.values.heroBlurb, 'New hero text.');
    assert.deepEqual([...saved.body.customized].sort(), ['heroBlurb', 'seoTitle']);
    assert.equal((await t.browser().get('/api/site-text')).body.heroBlurb, 'New hero text.');

    const audit = await t.db.query<{ target: string }>(`SELECT target FROM audit_events WHERE action = 'site_text.update'`);
    assert.equal(audit.rows.length, 1);
    assert.match(audit.rows[0]!.target, /heroBlurb/);

    const reset = await owner.request('PUT', '/api/admin/site-text', { body: { heroBlurb: null } });
    assert.equal(reset.status, 200, reset.text);
    assert.equal(reset.body.values.heroBlurb, DEFAULT_SITE_TEXT.heroBlurb);
    assert.deepEqual(reset.body.customized, ['seoTitle']);

    assert.equal((await owner.request('PUT', '/api/admin/site-text', { body: { announcementLink: 'javascript:alert(1)' } })).status, 400);
    const shown = await owner.request('PUT', '/api/admin/site-text', { body: { announcement: 'Prime Day picks are live', announcementLink: '/articles' } });
    assert.equal(shown.status, 200, shown.text);
    assert.equal((await t.browser().get('/api/site-text')).body.announcement, 'Prime Day picks are live');
    const cleared = await owner.request('PUT', '/api/admin/site-text', { body: { announcement: '', announcementLink: '' } });
    assert.equal(cleared.status, 200, cleared.text);
    assert.equal(cleared.body.values.announcement, '');
    assert.deepEqual(cleared.body.customized, ['seoTitle']);
  });

  it('renders the home page with its title, share tags, page headers and the published catalog', async () => {
    await owner.request('PUT', '/api/admin/site-text', { body: { seoTitle: 'Finds & "oddities" <today>', seoDescription: 'Hand-picked.' } });
    const live = await owner.post('/api/admin/products', { ...VALID_PRODUCT, title: 'Lamp </script><script>alert(1)</script>' });
    assert.equal(live.status, 201, live.text);
    const draft = await owner.post('/api/admin/products', { ...VALID_PRODUCT, title: 'Secret draft', status: 'draft' });
    assert.equal(draft.status, 201, draft.text);

    const res = await t.browser().get('/?category=Desk%20%26%20Office');
    assert.equal(res.status, 200);
    assert.match(res.headers.get('content-type') ?? '', /^text\/html/);
    assert.match(res.headers.get('content-security-policy') ?? '', /script-src 'self' https:\/\/challenges\.cloudflare\.com/);
    assert.equal(res.headers.get('x-page-cache'), 'MISS');

    const html = res.text;
    assert.equal((html.match(/<title>/g) ?? []).length, 1);
    assert.match(html, /<title>Finds &amp; &quot;oddities&quot; &lt;today&gt;<\/title>/);
    assert.ok(!html.includes('static description'));
    assert.match(html, /<link rel="canonical" href="http:\/\/localhost\/">/);
    // The hero art is preloaded on the home page only, and the file must exist.
    assert.match(html, /<link rel="preload" as="image" href="\/art\/video-concept\/raccoon-hero-crossed-arms\.webp" imagesrcset="[^"]*crossed-arms-800\.webp 800w[^"]*" imagesizes="[^"]+" fetchpriority="high">/);
    assert.ok(fs.existsSync(new URL('../../public/art/video-concept/raccoon-hero-crossed-arms.webp', import.meta.url)));
    assert.match(html, /<meta property="og:image" content="http:\/\/localhost\/og-image\.jpg">/);
    assert.match(html, /<meta name="robots" content="noindex">/, 'non-production pages stay out of search');
    assert.match(html, /application\/ld\+json/);
    assert.match(html, /<noscript>/);

    // The product title cannot break out of the embedded JSON.
    assert.equal((html.match(/<\/script>/g) ?? []).length, (html.match(/<script/g) ?? []).length);
    const data = embedded(html);
    assert.equal(data.siteText?.seoTitle, 'Finds & "oddities" <today>');
    assert.deepEqual(data.products?.map(p => p.title), ['Lamp </script><script>alert(1)</script>']);
    assert.ok(!('affiliateUrl' in (data.products?.[0] ?? {})), 'visitors never see affiliate URLs');
  });

  it('gives each published find its own page with its title, note, image and a tracked link', async () => {
    const made = await owner.post('/api/admin/products', { ...VALID_PRODUCT, title: 'Desk Lamp <b>Pro</b>', pickNote: 'Bright & "clever" <i>enough</i>.' });
    assert.equal(made.status, 201, made.text);
    const draft = await owner.post('/api/admin/products', { ...VALID_PRODUCT, title: 'Secret draft', status: 'draft' });
    const path = findPath(made.body);
    assert.match(path, /^\/find\/[a-z0-9-]+-[0-9a-f]{8}$/);

    const res = await t.browser().get(`${path}?utm_source=share`);
    assert.equal(res.status, 200);
    assert.match(res.headers.get('content-security-policy') ?? '', /script-src 'self'/);
    const html = res.text;
    assert.equal((html.match(/<title>/g) ?? []).length, 1);
    assert.ok(html.includes(`<link rel="canonical" href="http://localhost${path}">`), 'canonical has no query string');
    assert.ok(html.includes(`<meta property="og:image" content="${made.body.imageUrl}">`), 'the preview image is the find, not the site share image');
    assert.ok(html.includes('<meta name="description" content="Bright &amp; &quot;clever&quot; &lt;i&gt;enough&lt;/i&gt;.">'));
    assert.ok(html.includes(`<a href="/r/${made.body.id}" rel="nofollow sponsored">View on Amazon</a>`));
    assert.ok(!html.includes('<i>enough</i>') && !html.includes('<b>Pro</b>'), 'owner text is escaped');
    assert.ok(!html.includes('amazon.in/dp'), 'no affiliate URL in the page');
    assert.doesNotMatch(html, /rel="preload" as="image"/);
    assert.equal((html.match(/<\/script>/g) ?? []).length, (html.match(/<script/g) ?? []).length);
    assert.deepEqual(embedded(html).products?.map(p => p.id), [made.body.id]);

    // An edited title keeps old links working; the canonical link names the current address.
    const old = await t.browser().get(`/find/an-older-title-${made.body.id.slice(0, 8)}`);
    assert.equal(old.status, 200);
    assert.ok(old.text.includes(`<link rel="canonical" href="http://localhost${path}">`));

    for (const gone of [findPath(draft.body), '/find/nothing-deadbeef', '/find/no-id-here', `/find/${'a'.repeat(200)}`]) {
      const missing = await t.browser().get(gone);
      assert.equal(missing.status, 404, gone);
      assert.match(missing.text, /<meta name="robots" content="noindex">/);
      assert.ok(!missing.text.includes('Secret draft'));
    }

    const sitemap = await t.browser().get('/sitemap.xml');
    assert.ok(sitemap.text.includes(`<loc>http://localhost${path}</loc>`));
    assert.ok(!sitemap.text.includes(findPath(draft.body)));
  });

  it('serves articles, a 404 for unknown ones, robots.txt and the sitemap', async () => {
    const list = await t.browser().get('/articles');
    assert.equal(list.status, 200);
    assert.match(list.text, /<title>Journal — Raccoon Hub<\/title>/);
    assert.doesNotMatch(list.text, /rel="preload" as="image"/);
    assert.ok(list.text.includes('<link rel="alternate" type="application/rss+xml" title="Raccoon Hub journal" href="http://localhost/articles/feed.xml">'));

    const feed = await t.browser().get('/articles/feed.xml');
    assert.equal(feed.status, 200);
    assert.match(feed.headers.get('content-type') ?? '', /application\/rss\+xml/);
    assert.match(feed.text, /^<\?xml version="1\.0" encoding="UTF-8"\?>\n<rss version="2\.0"/);
    assert.ok(feed.text.includes('<atom:link href="http://localhost/articles/feed.xml" rel="self" type="application/rss+xml" />'));
    const live = ARTICLES.filter(x => !x.draft);
    assert.equal((feed.text.match(/<item>/g) ?? []).length, Math.min(live.length, 50));
    for (const a of live) assert.ok(feed.text.includes(`<guid isPermaLink="true">http://localhost/articles/${a.slug}</guid>`), a.slug);
    for (const a of ARTICLES.filter(x => x.draft)) assert.ok(!feed.text.includes(`/articles/${a.slug}<`), `draft ${a.slug} stays out of the feed`);
    assert.doesNotMatch(feed.text, /<(?!\/?(?:rss|channel|title|link|description|language|atom:link|lastBuildDate|item|guid|pubDate)\b|\?xml)/, 'only feed elements, article text is escaped');

    const first = ARTICLES[0];
    if (first) {
      const page = await t.browser().get(`/articles/${first.slug}`);
      assert.equal(page.status, 200);
      assert.match(page.text, /<meta property="og:type" content="article">/);
      assert.match(page.text, /"@type":"BlogPosting"/);
    }

    const missing = await t.browser().get('/articles/no-such-article');
    assert.equal(missing.status, 404);
    assert.match(missing.text, /<meta name="robots" content="noindex">/);

    const robots = await t.browser().get('/robots.txt');
    assert.equal(robots.status, 200);
    assert.match(robots.text, /Disallow: \//, 'test and dev sites block crawlers');

    const sitemap = await t.browser().get('/sitemap.xml');
    assert.equal(sitemap.status, 200);
    assert.match(sitemap.headers.get('content-type') ?? '', /application\/xml/);
    assert.match(sitemap.text, /<loc>http:\/\/localhost\/articles<\/loc>/);
    for (const a of ARTICLES.filter(x => !x.draft)) assert.ok(sitemap.text.includes(`/articles/${a.slug}</loc>`), a.slug);
  });

  it('renders the browsing pages with their own titles, finds and links, and lists rooms once they have enough finds', async () => {
    const visitor = t.browser();
    for (const path of ['/browse', '/finder', '/privacy', '/rooms', '/setups', '/rooms/desk']) {
      const res = await visitor.get(path);
      assert.equal(res.status, 200, path);
      assert.ok(!res.text.includes('<title>Static title</title>'), path);
      assert.match(res.text, /<meta property="og:title"/, path);
    }
    const privacy = await visitor.get('/privacy');
    for (const s of PRIVACY_SECTIONS) assert.ok(privacy.text.includes(`<h2>${s.title}</h2>`), s.title);
    for (const path of ['/rooms/castle', '/setups/nope']) {
      const res = await visitor.get(path);
      assert.equal(res.status, 404, path);
      assert.match(res.text, /<meta name="robots" content="noindex">/);
    }
    const bare = (await visitor.get('/sitemap.xml')).text;
    assert.ok(bare.includes('/browse</loc>') && bare.includes('/finder</loc>'));
    assert.ok(!bare.includes('/rooms') && !bare.includes('/setups'), 'empty rooms stay out of search');

    for (const [title, productType] of [['Bright & wide', 'Monitor'], ['Click', 'Mouse'], ['Hush', 'Headphones']]) {
      const made = await owner.post('/api/admin/products', { ...VALID_PRODUCT, title, productType });
      assert.equal(made.status, 201, made.text);
    }
    const draft = await owner.post('/api/admin/products', { ...VALID_PRODUCT, title: 'Secret rug', productType: 'Rug', status: 'draft' });
    assert.equal(draft.status, 201, draft.text);
    const room = await visitor.get('/rooms/desk');
    assert.match(room.text, /<title>Desk finds — Raccoon Hub<\/title>/);
    assert.ok(room.text.includes('Bright &amp; wide</a>'), 'finds are plain links without JavaScript');
    assert.equal(embedded(room.text).products!.length, 3);
    assert.ok(!room.text.includes('Secret rug') && !room.text.includes('affiliateUrl'));
    const furnished = (await visitor.get('/sitemap.xml')).text;
    assert.ok(furnished.includes('/rooms/desk</loc>') && !furnished.includes('/setups'));
    assert.ok(!furnished.includes('/rooms/kitchen'));
  });
});
