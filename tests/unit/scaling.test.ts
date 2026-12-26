import assert from 'node:assert/strict';
import { test } from 'node:test';
import { circuitFetch } from '../../worker/lib/circuit';
import { writeKey } from '../../src/lib/writeKey';

test('isolates failures and admits one recovery probe after cooldown', async () => {
  let now = 0;
  let count = 0;
  const call = circuitFetch('test', async () => {
    count++;
    return new Response(null, { status: count <= 3 ? 503 : 200 });
  }, () => now);
  for (let i = 0; i < 3; i++) await call('https://a.test');
  await assert.rejects(call('https://a.test'), /cooling/);
  assert.equal(count, 3);
  assert.ok((await circuitFetch('other', async () => new Response())('https://b.test')).ok);
  now = 30_000;
  const probe = call('https://a.test');
  await assert.rejects(call('https://a.test'), /cooling/);
  assert.ok((await probe).ok);
  assert.ok((await call('https://a.test')).ok);
});

test('submission keys survive retries and change with the form or new intent', () => {
  const key = writeKey();
  const first = key({ amount: 50 });
  assert.equal(first, key({ amount: 50 }));
  assert.notEqual(first, key({ amount: 55 }));
  assert.notEqual(first, writeKey()({ amount: 50 }));
});
