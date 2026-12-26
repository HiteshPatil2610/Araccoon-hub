import { catalogPage } from './catalogPage';
import { Hono } from 'hono';
import { z } from 'zod';
import { body, fail, ipKey, limit, type AppEnv, type Ctx } from '../app';
import { getProduct, listProducts, toPublic } from '../repo/products';
import { trackClickSchema } from '../../shared/schemas';
import { prepareAffiliateLink } from '../lib/affiliateLinks';
import { clientCountry, normalizeReferrer, parseDevice, reportDate, visitorHash } from '../lib/request';
import { readSession } from '../auth/sessions';
import type { Config } from '../config';

type ProductRow = NonNullable<Awaited<ReturnType<typeof getProduct>>>;

/** Final outbound URL, or null if the stored destination fails the trusted-host policy. */
export async function buildDestination(product: ProductRow, config: Config, utm: { source?: string; medium?: string; campaign?: string }): Promise<string | null> {
  const normalized = await prepareAffiliateLink(product.affiliate_url, config, product.affiliate_tag, product.sub_id);
  if (!normalized) return null;
  const url = new URL(normalized);
  if (utm.source) url.searchParams.set('utm_source', utm.source);
  if (utm.medium) url.searchParams.set('utm_medium', utm.medium);
  if (utm.campaign) url.searchParams.set('utm_campaign', utm.campaign);
  return url.toString();
}

async function recordClick(c: Ctx, product: ProductRow, destination: string, extra: {
  referrer: string; utmSource?: string; utmMedium?: string; utmCampaign?: string; clickKey?: string;
}): Promise<string> {
  const { config } = c.get('deps');
  const db = c.get('db');
  const isOwner = (await readSession(c)) !== null; // owner test clicks are excluded from reports
  const day = reportDate(config.reportTimezone);
  const { rows } = await db.query<{ id: string }>(
    `INSERT INTO clicks (product_id, product_title, category, referrer, device, country, utm_source, utm_medium,
       utm_campaign, destination_url, visitor_hash, client_event_id, is_owner)
     VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13)
     ON CONFLICT (client_event_id) DO NOTHING RETURNING id`,
    [product.id, product.title, product.category, extra.referrer, parseDevice(c.req.header('user-agent') ?? null),
      clientCountry(c.req.raw), extra.utmSource ?? null, extra.utmMedium ?? null, extra.utmCampaign ?? null,
      destination, await visitorHash(config.sessionSecret, c.req.raw, day), extra.clickKey ?? null, isOwner]
  );
  if (rows[0]) return rows[0].id;
  const existing = await db.query<{ id: string }>('SELECT id FROM clicks WHERE client_event_id = $1', [extra.clickKey]);
  return existing.rows[0]!.id;
}

const utmParam = z.string().trim().max(100).regex(/^[A-Za-z0-9._~ -]*$/).optional().catch(undefined);
const searchParams = z.object({
  ...catalogPage,
  category: z.string().trim().max(60).optional(),
  search: z.string().trim().max(100).optional(),
  featured: z.enum(['true', 'false']).optional(),
});

export const publicRoutes = new Hono<AppEnv>();

publicRoutes.get('/api/health', async (c) => {
  await limit(c, 'health', ipKey(c), 60, 60);
  await c.get('db').query('SELECT 1');
  return c.json({ ok: true });
});

publicRoutes.get('/api/products', async (c) => {
  await limit(c, 'catalog', ipKey(c), 300, 60, true);
  const q = searchParams.parse(c.req.query());
  const rows = await listProducts(c.get('db'), {
    limit: q.pageSize + 1, offset: (q.page - 1) * q.pageSize,
    statuses: ['published'],
    category: q.category && q.category !== 'All' ? q.category : undefined,
    search: q.search || undefined,
    featuredOnly: q.featured === 'true',
  });
  c.header('Cache-Control', 'public, max-age=30');
  c.header('X-Has-More', String(rows.length > q.pageSize));
  return c.json(rows.slice(0, q.pageSize).map(toPublic));
});

publicRoutes.get('/api/products/:id', async (c) => {
  await limit(c, 'catalog', ipKey(c), 300, 60, true);
  const row = await getProduct(c.get('db'), c.req.param('id'));
  if (!row || row.status !== 'published') fail(404, 'Product not found.');
  return c.json(toPublic(row));
});

// Shown to a visitor who opens a short link to a find that was removed or hidden.
// Plain HTML with no scripts or styles, so the locked-down API headers still apply.
const UNAVAILABLE_PAGE = `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><meta name="robots" content="noindex">
<title>Find not available — Raccoon Hub</title></head>
<body><main><h1>This find is no longer available</h1><p>It may have been removed or sold out.</p><p><a href="/">See the current finds on Raccoon Hub</a></p></main></body></html>`;

// Short outbound link: records the click, then 302s to Amazon. Also the
// fallback when the browser beacon fails (same clickKey → counted once).
publicRoutes.get('/r/:id', async (c) => {
  await limit(c, 'redirect', ipKey(c), 60, 60);
  const row = await getProduct(c.get('db'), c.req.param('id'));
  const { config } = c.get('deps');
  const utm = { source: utmParam.parse(c.req.query('utm_source')), medium: utmParam.parse(c.req.query('utm_medium')), campaign: utmParam.parse(c.req.query('utm_campaign')) };
  const destination = row && row.status === 'published' ? await buildDestination(row, config, utm) : null;
  if (!row || !destination) {
    c.header('Cache-Control', 'no-store');
    return c.html(UNAVAILABLE_PAGE, 404);
  }
  const ck = z.uuid().safeParse(c.req.query('ck'));
  await recordClick(c, row, destination, {
    referrer: normalizeReferrer(c.req.header('referer')),
    utmSource: utm.source,
    utmMedium: utm.medium,
    utmCampaign: utm.campaign,
    clickKey: ck.success ? ck.data : undefined,
  });
  c.header('Cache-Control', 'no-store');
  // Amazon must be able to see which site sent the visitor (Associates policies): the site's address, never the page.
  c.header('Referrer-Policy', 'strict-origin-when-cross-origin');
  return c.redirect(destination, 302);
});

// Beacon used by the storefront before opening the destination in a new tab.
publicRoutes.post('/api/track', async (c) => {
  await limit(c, 'track', ipKey(c), 120, 60);
  const input = await body(c, trackClickSchema);
  const row = await getProduct(c.get('db'), input.productId);
  const { config } = c.get('deps');
  const utm = { source: input.utmSource || 'storefront', medium: input.utmMedium || 'product_card', campaign: input.utmCampaign || undefined };
  const destination = row && row.status === 'published' ? await buildDestination(row, config, utm) : null;
  if (!row || !destination) fail(404, 'This link is not available.');
  const clickId = await recordClick(c, row, destination, {
    referrer: normalizeReferrer(input.referrer), utmSource: utm.source, utmMedium: utm.medium, utmCampaign: utm.campaign, clickKey: input.clickKey,
  });
  return c.json({ clickId, destinationUrl: destination });
});

// Tiny public counter for the storefront ("N finds opened today").
const snapshots = new WeakMap<Config, { value: number; expires: number; day: string }>();
publicRoutes.get('/api/stats', async (c) => {
  await limit(c, 'stats', ipKey(c), 60, 60, true);
  const { config } = c.get('deps');
  const day = reportDate(config.reportTimezone);
  let statsCache = snapshots.get(config);
  if (!statsCache || statsCache.expires < Date.now() || statsCache.day !== day) {
    const { rows } = await c.get('db').query<{ n: string }>(
      `SELECT count(*) AS n FROM clicks
        WHERE occurred_at >= now() - interval '2 days' AND NOT is_owner
          AND to_char(occurred_at AT TIME ZONE $1, 'YYYY-MM-DD') = $2`,
      [config.reportTimezone, day]
    );
    statsCache = { value: Number(rows[0]!.n), expires: Date.now() + 60_000, day };
    snapshots.set(config, statsCache);
  }
  c.header('Cache-Control', 'public, max-age=60');
  return c.json({ clicksToday: statsCache.value });
});

export function resetStatsCache(config: Config) {
  snapshots.delete(config);
}
