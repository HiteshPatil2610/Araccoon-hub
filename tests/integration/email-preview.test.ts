import assert from 'node:assert/strict';
import test from 'node:test';
import { previewMessages, verifySend } from '../../scripts/email-preview';
import { createTestContext, integrationSkipReason } from '../support/testApp';

test('staff and security previews contain only test data and use separate retry keys', {
  skip: integrationSkipReason,
}, async t => {
  const ctx = await createTestContext();
  t.after(() => ctx.close());
  const messages = await previewMessages(ctx);
  assert.deepEqual(messages.map(({ template }) => template), [
    { id: 'rh-test-staff-invite', variables: { ROLE: 'editor', HOURS: '48' } },
    { id: 'rh-test-security', variables: { NOTICE: 'New recovery codes were generated for your test account.' } },
  ]);
  assert.equal(new Set(messages.map(m => m.idempotencyKey)).size, 2);
  for (const message of messages) {
    assert.deepEqual(Object.keys(message).sort(), ['from', 'idempotencyKey', 'template', 'to']);
    assert.deepEqual(message.to, ['delivered@resend.dev']);
    assert.equal(message.from, 'Raccoon Hub <onboarding@resend.dev>');
    assert.match(message.idempotencyKey, /^rh-test-[a-z-]+\/[a-f0-9-]{36}$/);
    const attempts: string[] = [];
    const id = await verifySend(message, async m => {
      attempts.push(JSON.stringify(m));
      return 'test-id';
    });
    assert.equal(id, 'test-id');
    assert.deepEqual(attempts, [JSON.stringify(message), JSON.stringify(message)]);
    let count = 0;
    await assert.rejects(verifySend(message, async () => String(++count)), /single email ID/);
    await assert.rejects(verifySend(message, async () => ''), /single email ID/);
    for (const status of [429, 503]) {
      let calls = 0;
      await assert.rejects(verifySend(message, async () => {
        calls++;
        throw new Error('Simulator HTTP ' + status);
      }), new RegExp(String(status)));
      assert.equal(calls, 1, 'stop on a provider error without retrying in a loop');
    }
  }
});
