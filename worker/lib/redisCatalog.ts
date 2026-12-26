import type { Config } from '../config';

type Redis = NonNullable<Config['upstash']>;

export function redisCatalog(redis: Redis, transport: typeof fetch = fetch) {
  async function command(parts: string[]) {
    const res = await transport(redis.url, {
      method: 'POST', redirect: 'manual', signal: AbortSignal.timeout(350),
      headers: { Authorization: `Bearer ${redis.token}`, 'Content-Type': 'application/json' },
      body: JSON.stringify(parts),
    });
    if (!res.ok) { await res.body?.cancel(); return null; }
    return (await res.json() as { result?: unknown }).result;
  }

  return {
    async read(key: string) {
      const raw = await command(['GET', key]);
      if (typeof raw !== 'string') return;
      const { expires, body, more } = JSON.parse(raw);
      const seconds = Math.floor((expires - Date.now()) / 1000);
      if (!Number.isSafeInteger(expires) || seconds < 1 || seconds > 30 || typeof body !== 'string') return;
      const products = key.includes('/api/products');
      if (products && more !== 'true' && more !== 'false') return;
      const data = JSON.parse(body);
      const list = !key.endsWith('/api/site-text');
      if (!data || typeof data !== 'object' || Array.isArray(data) !== list) return;
      const headers = new Headers({ 'Content-Type': 'application/json', 'Cache-Control': 'public, max-age=' + seconds });
      if (products) headers.set('X-Has-More', more);
      return new Response(body, { headers });
    },
    async write(key: string, response: Response) {
      const expires = Date.now() + 30_000;
      const body = await response.text();
      if (body.length > 500_000) return;
      const value = JSON.stringify({ expires, body, more: response.headers.get('X-Has-More') });
      await command(['SET', key, value, 'EX', '30']);
    },
  };
}
