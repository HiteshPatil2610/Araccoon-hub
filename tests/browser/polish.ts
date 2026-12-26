import { test } from 'node:test';
import assert from 'node:assert/strict';
import { chromium } from 'playwright-core';
import { connect, fits } from '../support/browserPage';
import { createTestContext, ORIGIN, VALID_PRODUCT } from '../support/testApp';

test('slow catalog, empty recovery, immediate saves and optimistic rollback', async t => {
  const ctx = await createTestContext();
  t.after(() => ctx.close());
  const { browser: owner } = await ctx.setupOwner();
  const browser = await chromium.launch({ channel: process.env.CHROME_CHANNEL || 'chrome' });
  t.after(() => browser.close());
  const page = await browser.newPage({ reducedMotion: 'reduce' });
  page.setDefaultTimeout(9000);
  await connect(page, ctx.app);
  const errors: string[] = [];
  page.on('pageerror', e => errors.push(e.message));

  let resume!: () => void;
  const delayed = new Promise<void>(resolve => { resume = resolve; });
  await page.route('**/api/products?*', async route => { await delayed; await route.fallback(); });
  await page.setViewportSize({ width: 320, height: 780 });
  await page.goto(ORIGIN + '/browse', { waitUntil: 'domcontentloaded' });
  const skeleton = page.locator('main.public-page [aria-label="Loading finds"] .product-card__photo').first();
  await skeleton.waitFor();
  assert.equal(await skeleton.evaluate(el => getComputedStyle(el).animationName), 'none');
  await fits(page);
  resume();
  await page.getByRole('link', { name: 'Read the journal' }).first().waitFor();
  await fits(page);

  const made = await owner.post('/api/admin/products', { ...VALID_PRODUCT, status: 'published', featured: false });
  assert.equal(made.status, 201);
  await page.reload();
  const save = page.locator('.product-card__save').first();
  await save.waitFor();
  for (const width of [320, 375, 768, 1024, 1440, 1920]) {
    await page.setViewportSize({ width, height: 900 });
    await fits(page);
  }
  await page.setViewportSize({ width: 375, height: 812 });
  await save.scrollIntoViewIfNeeded();
  const before = await save.boundingBox();
  await save.click();
  assert.match(await save.getAttribute('aria-label') ?? '', /^Saved in/);
  assert.deepEqual(await save.boundingBox(), before);
  await page.locator('.product-card__link').first().click();
  await page.locator('.find-top__acts').waitFor();
  await fits(page);

  await page.context().addCookies([...owner.cookies].map(([name, value]) => ({
    name, value, url: ORIGIN.replace('http:', 'https:') + '/', secure: true, httpOnly: true,
  })));
  await page.goto(ORIGIN + '/admin/products');
  await page.getByLabel('Select Desk Lamp', { exact: true }).check();
  let reject!: () => void;
  const pending = new Promise<void>(resolve => { reject = resolve; });
  await page.route('**/api/admin/products/bulk', async route => {
    await pending;
    await route.fulfill({ status: 503, json: { error: 'Offline' } });
  }, { times: 1 });
  const feature = page.getByRole('button', { name: 'Feature', exact: true });
  await feature.click();
  const star = page.locator('[aria-label="Featured"]');
  await star.waitFor();
  assert.ok(await feature.isDisabled());
  reject();
  await star.waitFor({ state: 'detached' });
  await page.getByText('Offline', { exact: true }).first().waitFor();
  await feature.click();
  await page.getByRole('region', { name: 'Bulk actions' }).waitFor({ state: 'detached' });
  await star.waitFor();
  await fits(page);
  assert.deepEqual(errors, []);
});
