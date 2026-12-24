import type { MiddlewareHandler } from 'hono';
import type { AppEnv } from '../app';

// Only fixed, public list variants. Never share a search, private route, or arbitrary query.
export const catalogCache: MiddlewareHandler<AppEnv> = async (c, next) => {
  const { pageCache, config } = c.get('deps');
  const url = new URL(c.req.url);
  const plain = ['/api/products', '/api/collections', '/api/setups', '/api/site-text'].includes(url.pathname) && !url.search;
  const page = url.pathname === '/api/products' && /^\?pageSize=250&page=([1-9]|1[0-9]|20)$/.test(url.search);
  if (!pageCache || c.req.method !== 'GET' || !(plain || page)) return next();

  const key = new Request(new URL('/__catalog/v1' + url.pathname + url.search, config.passkey.origin));
  const hit = await pageCache.match(key).catch(() => undefined);
  if (hit) {
    const response = new Response(hit.body, hit);
    response.headers.set('X-Catalog-Cache', 'HIT');
    return response;
  }
  await next();
  const h = c.res.headers;
  if (c.res.status !== 200 || !h.get('content-type')?.startsWith('application/json')
    || h.get('cache-control') !== 'public, max-age=30' || h.has('set-cookie')) return;
  // Allowlist headers so a request ID or other per-visitor headers cannot be replayed.
  const stored = new Response(c.res.clone().body, {
    headers: { 'Content-Type': 'application/json', 'Cache-Control': 'public, max-age=30' },
  });
  c.header('X-Catalog-Cache', 'MISS');
  const put = pageCache.put(key, stored).catch(() => undefined);
  try { c.executionCtx.waitUntil(put); } catch { await put; }
};
