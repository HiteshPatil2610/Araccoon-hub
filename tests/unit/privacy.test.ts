import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { PRIVACY_SECTIONS } from '../../shared/privacy';
import { siteTextPatchSchema } from '../../shared/siteTextSchema';

const words = PRIVACY_SECTIONS.flatMap(s => [...s.text, ...(s.list ?? [])]).join(' ');

test('the privacy page states the retention the live site is set to', () => {
  const days = /"CLICK_RETENTION_DAYS": "(\d+)"/.exec(readFileSync('wrangler.jsonc', 'utf8'))?.[1];
  assert.ok(days && words.includes(`${days} days`));
});

test('the contact email is optional and has to be an address', () => {
  const ok = (privacyEmail: string) => siteTextPatchSchema.safeParse({ privacyEmail }).success;
  assert.ok(ok('') && ok('hello@example.com'));
  assert.ok(!ok('hello') && !ok('javascript:alert(1)'));
});
