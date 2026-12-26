import { localPasswordWork } from '../../worker/lib/passwordWork';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { buildApp } from '../../worker/server';
import { loadConfig } from '../../worker/config';
import { fakeAssets, fakeImages, OWNER_EMAIL, SETUP_TOKEN } from '../support/testApp';

const lost = new Error('Connection to the origin database was lost.');

function fixture(errors: Error[]) {
  let opens = 0;
  let hits = 0;
  const closed: number[] = [];
  const app = buildApp({
    passwordWork: () => localPasswordWork,
    config: loadConfig({ ENVIRONMENT: 'test', OWNER_EMAIL, OWNER_SETUP_TOKEN: SETUP_TOKEN }),
    human: { verify: async () => false },
    limiter: { async hit() { hits++; return { ok: true, retryAfter: 0 }; } },
    images: fakeImages(),
    assets: fakeAssets(),
    openDb() {
      const id = opens++;
      return {
        async query<T>(sql: string) {
          assert.match(sql, /^SELECT .*FROM passkeys/);
          if (errors[id]) throw errors[id];
          return { rows: [{ n: '1' } as T], rowCount: 1 };
        },
        async tx() { throw new Error('Unexpected transaction'); },
        async close() { closed.push(id); },
      };
    },
  });
  return { get: () => app.request('/api/auth/state'), stats: () => ({ opens, hits, closed }) };
}

test('a lost origin read recovers on a fresh connection with one rate-limit hit', async () => {
  const f = fixture([lost]);
  const res = await f.get();
  assert.equal(res.status, 200);
  assert.equal(res.headers.get('cache-control'), 'no-store');
  const state = await res.json() as { setupOpen: boolean; owner: unknown };
  assert.equal(state.setupOpen, false);
  assert.equal(state.owner, null);
  assert.deepEqual(f.stats(), { opens: 2, hits: 1, closed: [1, 0] });
});

test('a persistent disconnect stops after one retry and keeps setup closed', async t => {
  t.mock.method(console, 'error', () => {});
  const f = fixture([lost, Object.assign(new Error('reset'), { code: 'ECONNRESET' })]);
  const res = await f.get();
  assert.equal(res.status, 503);
  assert.equal(res.headers.get('retry-after'), '2');
  assert.doesNotMatch(await res.text(), /setupOpen|origin database|reset/);
  assert.deepEqual(f.stats(), { opens: 2, hits: 1, closed: [1, 0] });
});

test('healthy reads and SQL errors never open a second connection', async t => {
  t.mock.method(console, 'error', () => {});
  for (const errors of [[], [new Error('missing column')]]) {
    const f = fixture(errors);
    assert.equal((await f.get()).status, errors.length ? 500 : 200);
    assert.deepEqual(f.stats(), { opens: 1, hits: 1, closed: [0] });
  }
});
