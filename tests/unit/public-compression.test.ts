import { test } from 'node:test';
import assert from 'node:assert/strict';
import { publicCompression } from '../../worker/lib/publicCompression';

test('Brotli is negotiated only for public responses using the original client preference', () => {
  const response = (policy: string) => new Response('[]', {
    headers: { 'Content-Type': 'application/json', 'Cache-Control': policy, 'Content-Length': '2' },
  });
  const request = (clientAcceptEncoding: string) => Object.assign(new Request('https://example.com/api/products'), {
    cf: { clientAcceptEncoding },
  });
  const plain = response('public, max-age=30');
  const encoded = publicCompression(request('gzip, br'), plain);
  assert.equal(encoded.headers.get('Content-Encoding'), 'br');
  assert.equal(encoded.headers.get('Content-Length'), null);
  assert.equal(encoded.headers.get('Vary'), 'Accept-Encoding');
  assert.equal(plain.headers.get('Content-Encoding'), null);
  assert.equal(publicCompression(request('gzip, br;q=0'), plain).headers.get('Content-Encoding'), null);
  for (const policy of ['no-store', 'public, no-transform']) {
    assert.equal(publicCompression(request('br'), response(policy)).headers.get('Content-Encoding'), null);
  }
});
