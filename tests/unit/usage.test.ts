import { upstashLimiter } from '../../worker/lib/ratelimit';
import assert from 'node:assert/strict';
import { it } from 'node:test';
import { loadConfig } from '../../worker/config';
import { readUsage } from '../../worker/lib/usage';
import { cloudinaryStore, IMAGE_FOLDER } from '../../worker/lib/cloudinary';
import { generateRecoveryCode, sha256Hex } from '../../worker/lib/crypto';
import type { Db } from '../../worker/db/db';

it('keeps the printed recovery format compatible with sign-in', () => {
  for (let i = 0; i < 50; i++) assert.match(generateRecoveryCode(), /^[A-HJKMNP-Z2-9]{4}(-[A-HJKMNP-Z2-9]{4}){2}$/);
});

it('uses Workers-compatible manual redirects and fails closed on Redis redirects', async () => {
  let mode: RequestRedirect | undefined;
  const limiter = upstashLimiter('https://test.upstash.io', 'test', async (_, init) => {
    mode = init?.redirect;
    return new Response(null, { status: 307, headers: { location: 'https://example.test' } });
  });
  await assert.rejects(limiter.hit('test', 1, 60), /307/);
  assert.equal(mode, 'manual');
});

const db: Db = {
  async query<T>() { return { rows: [{ bytes: 1000000 } as T], rowCount: 1 }; },
  async tx() { throw new Error('no writes'); },
};

it('isolates provider errors and caches only numeric usage without credentials', async () => {
  const config = loadConfig({ ENVIRONMENT: 'test', CF_USAGE_ACCOUNT_ID: 'id', CF_USAGE_TOKEN: 'private',
    NEON_USAGE_PROJECT_ID: 'project', NEON_USAGE_TOKEN: 'private',
    UPSTASH_USAGE_DATABASE_ID: 'redis', UPSTASH_USAGE_BASIC: 'private',
    CLOUDINARY_CLOUD_NAME: 'media', CLOUDINARY_API_KEY: 'key', CLOUDINARY_API_SECRET: 'private' });
  let calls = 0;
  const fake: typeof fetch = async (url, init) => {
    calls++;
    assert.equal(init?.redirect, 'manual');
    const host = new URL(String(url)).hostname;
    if (String(url).endsWith('/analytics_engine/sql')) {
      assert.match(String(init?.body), /quantileWeighted\(0.95, double1, _sample_interval\)/);
      return Response.json({ data: [{ p95: 482, requests: '55' }] });
    }
    if (host === 'api.cloudflare.com') return Response.json({ data: { viewer: { accounts: [{
      workersInvocationsAdaptive: [{ sum: { requests: 25 } }], hyperdriveQueriesAdaptiveGroups: [{ count: 14 }],
    }] } }, errors: null });
    if (host === 'console.neon.tech') return Response.json({ project: { compute_time_seconds: 5400, data_transfer_bytes: 500000000 } });
    if (host === 'api.upstash.com') return Response.json({ current_storage: 4500000, total_monthly_requests: 245, secret: 'private' });
    return new Response('private', { status: 503 });
  };
  const r = await readUsage(config, db, fake);
  assert.deepEqual(r, { at: r.at, apiP95Ms: 482, apiRequests: 55, workers: 25, queries: 14, computeHours: 1.5, transferGB: 0.5,
    databaseMB: 1, redisMB: 4.5, commands: 245, credits: null, creditLimit: null });
  assert.deepEqual(await readUsage(config, db, fake), r);
  assert.equal(calls, 5);
});

it('does not report lifetime Redis commands as monthly usage', async () => {
  const config = loadConfig({ ENVIRONMENT: 'test', UPSTASH_REDIS_REST_URL: 'https://test.upstash.io',
    UPSTASH_REDIS_REST_TOKEN: 'test', CLOUDINARY_CLOUD_NAME: 'media', CLOUDINARY_API_KEY: 'key', CLOUDINARY_API_SECRET: 'private' });
  const data = await readUsage(config, db, async url => String(url).endsWith('/info')
    ? Response.json({ result: 'used_memory:2500000\r\ntotal_commands_processed:500001\r\n' })
    : Response.json({ credits: { usage: 2.1, limit: 25 } }));
  assert.equal(data.redisMB, 2.5);
  assert.equal(data.commands, null);
  assert.equal(data.credits, 2.1);
});

it('signs image uploads and deletion with SHA-256', async () => {
  const id = IMAGE_FOLDER + '/test';
  const store = cloudinaryStore({ cloudName: 'test', apiKey: 'key', apiSecret: 'private', uploadPreset: 'preset' },
    async (_, init) => {
      assert.equal(init?.redirect, 'manual');
      const body = init?.body as FormData;
      if (body.has('file')) {
        assert.equal(body.get('api_key'), 'key');
        assert.equal(body.get('signature'), await sha256Hex('folder=' + IMAGE_FOLDER + '&timestamp=' + body.get('timestamp') + '&upload_preset=presetprivate'));
        return Response.json({ public_id: id });
      }
      assert.equal(body.get('signature'), await sha256Hex('public_id=' + id + '&timestamp=' + body.get('timestamp') + 'private'));
      return new Response();
    });
  assert.equal(await store.upload(new Blob(['test'])), id);
  assert.equal(await store.destroy(id), true);
});
