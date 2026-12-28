import assert from 'node:assert/strict';
import test from 'node:test';
import { cleanEvent, clientDsn, startReporting } from '../../src/lib/errorReporting';

test('reporting ignores missing and malformed DSNs', () => {
  assert.equal(startReporting(undefined), undefined);
  assert.equal(clientDsn('https://token:secret@example.com/123'), undefined);
  assert.equal(clientDsn('https://' + 'a'.repeat(32) + '@example.com/4512672650428496'), undefined);
});

test('reports contain only error types and built script locations', () => {
  const filename = 'https://araccoon-hub.raccoon-26-io-2oo5.workers.dev/assets/index-123.js';
  const result = cleanEvent({
    type: undefined, user: { email: 'private' }, request: { cookies: { session: 'private' }, data: 'private' },
    extra: { recovery: 'private' }, breadcrumbs: [{ message: 'private' }],
    exception: { values: [{ type: 'TypeError', value: 'private', stacktrace: { frames: [
      { filename: filename + '?private#private', lineno: 12, function: 'private' },
      { filename: 'https://private@host/assets/a.js' },
    ] } }] },
  }, 'production');
  assert.ok(result);
  assert.ok(!JSON.stringify(result).includes('private'));
  assert.deepEqual(result.exception?.values?.[0]?.stacktrace?.frames, [{ filename, lineno: 12, colno: undefined, in_app: true }]);
  assert.equal(cleanEvent({ type: undefined, message: 'private' }, 'production'), null);
});
