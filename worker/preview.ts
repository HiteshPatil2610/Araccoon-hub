import { DEFAULT_SITE_TEXT } from '../shared/siteText';

// Keep branch previews independent of production bindings, auth and analytics.
export async function storefrontPreview(request: Request, assets: { fetch(request: Request): Promise<Response> }) {
  const path = new URL(request.url).pathname;
  const headers = { 'X-Robots-Tag': 'noindex, nofollow', 'Cache-Control': 'no-store' };
  if (request.method !== 'GET' && request.method !== 'HEAD') {
    return new Response(null, { status: 405, headers: { ...headers, Allow: 'GET, HEAD' } });
  }
  if (path === '/robots.txt') return new Response('User-agent: *\nDisallow: /\n', { headers });
  if (path === '/api/site-text') {
    return Response.json({ ...DEFAULT_SITE_TEXT, emptyCatalog: 'Preview only. The live catalog is disconnected.' }, { headers });
  }
  if (path === '/api/products' || path === '/api/collections' || path === '/api/setups') return Response.json([], { headers });
  if (path.startsWith('/api/') || path.startsWith('/r/') || path === '/sitemap.xml') {
    return Response.json({ error: 'Unavailable in this preview.' }, { status: 404, headers });
  }
  const asset = await assets.fetch(new Request(new URL('/', request.url), { method: request.method }));
  const response = new Response(asset.body, asset);
  for (const [key, value] of Object.entries(headers)) response.headers.set(key, value);
  return response;
}
