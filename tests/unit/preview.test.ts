import { it } from 'node:test';
import assert from 'node:assert/strict';
import { storefrontPreview } from '../../worker/preview';

it('serves public preview assets without production bindings and rejects writes and private routes', async () => {
  const assets = { fetch: async () => new Response('<main>Preview</main>') };
  const visit = (path: string, method = 'GET') =>
    storefrontPreview(new Request('https://preview.example' + path, { method }), assets);
  const home = await visit('/');
  assert.equal(await home.text(), '<main>Preview</main>');
  assert.match(home.headers.get('X-Robots-Tag') ?? '', /noindex/);
  assert.deepEqual(await (await visit('/api/products?page=1')).json(), []);
  assert.match(await (await visit('/api/site-text')).text(), /Preview only/);
  assert.equal((await visit('/api/admin/products')).status, 404);
  assert.equal((await visit('/r/123')).status, 404);
  assert.equal((await visit('/api/track', 'POST')).status, 405);
});
