import type { MiddlewareHandler } from 'hono';
import type { AppEnv } from '../app';

// Only fixed, public list variants. Never share a search, private route, or arbitrary query.
export const catalogCache: MiddlewareHandler<AppEnv> = async (c, next) => {
  const { pageCache, config, catalogRedis } = c.get('deps');
  const url = new URL(c.req.url);
  const plain = ['/api/products', '/api/collections', '/api/setups', '/api/site-text'].includes(url.pathname) && !url.search;
  const page = url.pathname === '/api/products' && /^\?pageSize=(?:24|100)&page=([1-9]|1[0-9]|20)$/.test(url.search);
  if (!pageCache || c.req.method !== 'GET' || !(plain || page)) return next();

  const key = new Request(new URL('/__catalog/v2' + url.pathname + url.search, config.passkey.origin));
  const hit = await pageCache.match(key).catch(() => undefined);
  if (hit) {
    const response = new Response(hit.body, hit);
    response.headers.set('X-Catalog-Cache', 'HIT');
    return response;
  }
  const redisKey = 'catalog:' + key.url;
  const shared = await catalogRedis?.read(redisKey).catch(() => undefined);
  if (shared) {
    const put = pageCache.put(key, shared.clone()).catch(() => undefined);
    try { c.executionCtx.waitUntil(put); } catch { await put; }
    shared.headers.set('X-Catalog-Cache', 'REDIS');
    return shared;
  }
  await next();
  const h = c.res.headers;
  if (c.res.status !== 200 || !h.get('content-type')?.startsWith('application/json')
    || h.get('cache-control') !== 'public, max-age=30' || h.has('set-cookie')) return;
  // Allowlist headers so a request ID or other per-visitor headers cannot be replayed.
  const stored = new Response(c.res.clone().body, {
    headers: { 'Content-Type': 'application/json', 'Cache-Control': 'public, max-age=30' },
  });
  if (h.has('X-Has-More')) stored.headers.set('X-Has-More', h.get('X-Has-More')!);
  c.header('X-Catalog-Cache', 'MISS');
  const put = Promise.allSettled([
    catalogRedis?.write(redisKey, stored.clone()),
    pageCache.put(key, stored),
  ]);
  try { c.executionCtx.waitUntil(put); } catch { await put; }
};
