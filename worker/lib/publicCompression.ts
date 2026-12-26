// Workers encodes automatically from Content-Encoding. Negotiate after both caches,
// using the original browser header because Cloudflare rewrites Accept-Encoding.
export function publicCompression(request: Request & { cf?: { clientAcceptEncoding?: string } }, response: Response) {
  const h = response.headers;
  if (request.method !== 'GET' || response.status !== 200 || !response.body || h.has('Content-Encoding')
    || h.has('Set-Cookie') || !h.get('Cache-Control')?.startsWith('public,') || h.get('Cache-Control')?.includes('no-transform')
    || !/^(text\/html|application\/json)\b/i.test(h.get('Content-Type') ?? '')) return response;
  const accept = request.cf?.clientAcceptEncoding;
  if (typeof accept !== 'string') return response;
  const headers = new Headers(h);
  headers.append('Vary', 'Accept-Encoding');
  if (accept.split(',').some(part => /^br(?:\s*;\s*q=1(?:\.0{0,3})?)?$/i.test(part.trim()))) {
    headers.set('Content-Encoding', 'br');
    headers.delete('Content-Length');
  }
  return new Response(response.body, { status: response.status, headers });
}
