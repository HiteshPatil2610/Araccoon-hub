import { test } from 'node:test';
import assert from 'node:assert/strict';
import { chromium } from 'playwright-core';
import { connect, fits } from '../support/browserPage';
import { createTestContext, ORIGIN, VALID_PRODUCT } from '../support/testApp';

test('staff navigation and available actions follow the database role', async t => {
  const ctx = await createTestContext();
  t.after(() => ctx.close());
  const { browser: owner } = await ctx.setupOwner();
  assert.equal((await owner.post('/api/admin/products', { ...VALID_PRODUCT, status: 'published' })).status, 201);
  const browser = await chromium.launch({ channel: process.env.CHROME_CHANNEL || 'chrome' });
  t.after(() => browser.close());
  const page = await browser.newPage({ reducedMotion: 'reduce' });
  page.setDefaultTimeout(8000);
  await connect(page, ctx.app);
  await page.context().addCookies([...owner.cookies].map(([name, value]) => ({
    name, value, url: ORIGIN.replace('http:', 'https:') + '/', secure: true, httpOnly: true,
  })));
  await ctx.db.query("INSERT INTO owners(email) VALUES ('staff@example.test')");
  const calls: string[] = [];
  page.on('response', res => { if (res.status() >= 400 && res.url().includes('/api/')) calls.push(res.url()); });
  for (const width of [375, 1440]) {
    await page.setViewportSize({ width, height: 900 });
    for (const role of ['admin', 'viewer', 'editor']) {
      await ctx.db.query("UPDATE owners SET role = $1 WHERE email <> 'staff@example.test'", [role]);
      await page.goto(ORIGIN + '/admin/settings');
      await page.getByText('Your role is ' + role, { exact: false }).first().waitFor();
      const control = page.getByLabel('Role for staff@example.test');
      if (role === 'admin') await control.waitFor();
      else assert.equal(await control.count(), 0);
      await fits(page);
      if (role === 'admin') {
        await page.goto(ORIGIN + '/admin/products');
        await page.getByRole('button', { name: 'Check listings' }).click();
        await page.getByText('Queued 1 listing check.', { exact: false }).waitFor();
        await fits(page);
        await page.goto(ORIGIN + '/admin/usage');
        await page.getByText('API p95 latency (last hour)', { exact: true }).waitFor();
        await fits(page);
      }
      await page.goto(ORIGIN + '/admin/analytics');
      if (role === 'editor') {
        await page.waitForURL('**/admin/products');
        await page.getByRole('searchbox', { name: 'Search products' }).waitFor();
      } else {
        await page.getByText('Daily counts as a table').waitFor();
        assert.equal(await page.getByText('Record conversion', { exact: true }).count(), role === 'admin' ? 1 : 0);
        assert.equal(await page.getByText('Export report (CSV)', { exact: true }).count(), role === 'admin' ? 1 : 0);
      }
      await fits(page);
    }
  }
  assert.deepEqual(calls, []);
});
