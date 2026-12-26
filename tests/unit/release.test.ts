import assert from 'node:assert/strict';
import { test } from 'node:test';
import { release, stableDeployment } from '../../scripts/release';

function fixture(samples: boolean[], concurrent = false) {
  let current = { id: '1', version: 'old' };
  const restored: string[] = [];
  return {
    restored, current: () => current,
    publish() { current = { id: '2', version: 'new' }; return current.version; },
    rollback(version: string) { restored.push(version); current = { id: '3', version }; },
    async healthy(version?: string) {
      if (version === 'new' && concurrent) current = { id: '4', version: 'other' };
      return samples.shift() ?? false;
    },
    async pause() {},
  };
}

test('healthy release tolerates propagation and requires consecutive successes', async () => {
  const actions = fixture([true, false, true, false, true, true]);
  await release(actions);
  assert.deepEqual(actions.restored, []);
});
test('unhealthy deployment restores and verifies the previous version', async () => {
  const actions = fixture([true, false, false, false, false, false, true, true]);
  await assert.rejects(release(actions), /restored and verified/);
  assert.deepEqual(actions.restored, ['old']);
  await assert.rejects(release(fixture([true])), /unconfirmed/);
});
test('refuses split traffic, unhealthy baseline, and concurrent releases', async () => {
  assert.throws(() => stableDeployment({ id: '1', versions: [{ percentage: 50, version_id: 'v' }] }));
  const before = fixture([]);
  await assert.rejects(release(before), /Preflight/);
  assert.equal(before.current().version, 'old');
  const actions = fixture([true], true);
  await assert.rejects(release(actions), /Skipping rollback/);
  assert.deepEqual(actions.restored, []);
});
