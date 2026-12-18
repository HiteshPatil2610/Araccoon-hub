import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { chromium, type Page } from 'playwright-core';
import { createTestContext, ORIGIN, VALID_PRODUCT, type TestContext } from '../support/testApp';

// Serve the production client and the real API entirely in process. No live database or vendor requests.
async function connect(page: Page, app: TestContext['app']) {
  const root = path.resolve('dist/client');
  await page.route('**/*', async route => {
    const req = route.request();
    const url = new URL(req.url());
    if (url.hostname === 'res.cloudinary.com') return route.fulfill({ path: path.join(root, 'favicon.png') });
    if (url.origin !== ORIGIN) return route.abort();
    if (url.pathname.startsWith('/api/')) {
      const res = await app.fetch(new Request(url, {
        method: req.method(), headers: await req.allHeaders(), body: req.postData(),
      }));
      return route.fulfill({ status: res.status, headers: Object.fromEntries(res.headers), body: Buffer.from(await res.arrayBuffer()) });
    }
    const file = path.resolve(root, req.isNavigationRequest() ? 'index.html' : '.' + url.pathname);
    if (!file.startsWith(root + path.sep) || !fs.existsSync(file)) return route.abort();
    return route.fulfill({ path: file });
  });
}

async function fits(page: Page) {
  const overflow = await page.evaluate(() => [document.documentElement, ...document.querySelectorAll(
    'main#owner-main section, [role="dialog"], [role="dialog"] > div, nav, header, main table, main details[open] > div',
  )].filter(el => el.clientWidth && el.scrollWidth > el.clientWidth + 2).map(el => el.tagName + '.' + el.className));
  assert.deepEqual(overflow, []);
}

test('responsive catalog and owner hub', async t => {
  const ctx = await createTestContext();
  t.after(() => ctx.close());
  const { browser: owner } = await ctx.setupOwner();
  const title = 'Concrete wallpaper '.repeat(10) + 'wall tiles';
  const product = await owner.post('/api/admin/products', { ...VALID_PRODUCT, title });
  assert.equal(product.status, 201);
  await ctx.db.query(`INSERT INTO clicks (product_id, product_title, category, device, destination_url, referrer)
    SELECT id, title, category, 'Mobile', affiliate_url, repeat('a', 80) FROM products`);
  const browser = await chromium.launch({ channel: process.env.CHROME_CHANNEL || 'chrome' });
  t.after(() => browser.close());

  for (const [width, height] of [[320, 568], [390, 844], [844, 390], [1024, 768], [1440, 900]] as const) {
    await t.test(`${width} × ${height}`, async sub => {
      // A failed edit must not leave later viewport cases with a hidden fixture.
      await ctx.db.query("UPDATE products SET status = 'published' WHERE id = $1", [product.body.id]);
      const page = await browser.newPage({ viewport: { width, height }, hasTouch: width < 1024,
        reducedMotion: width === 320 ? 'reduce' : 'no-preference' });
      sub.after(() => page.context().close());
      page.setDefaultTimeout(8000);
      const errors: string[] = [];
      page.on('pageerror', e => errors.push(e.message));
      await connect(page, ctx.app);
      const button = (name: string | RegExp) => page.getByRole('button', { name, exact: true });
      const dialog = page.getByRole('dialog');
      if (width === 390) await page.emulateMedia({ colorScheme: 'dark' });
      await page.goto(ORIGIN);
      await button(/^Quick view: Concrete/).click();
      await button('Show full title').waitFor();
      assert.ok(await dialog.locator(':scope > div').last().evaluate(el => el.clientHeight) > Math.min(400, height * 0.55));
      await button('Show full title').click();
      assert.equal(await dialog.getByRole('heading', { name: title }).count(), 1);
      await fits(page);
      await button('Show less').click();
      await dialog.getByRole('button', { name: 'Save to a list' }).click();
      const picker = dialog.getByRole('group', { name: /Save to a list/i });
      await picker.waitFor();
      await page.keyboard.press('Escape');
      await picker.waitFor({ state: 'hidden' });
      assert.ok(await dialog.isVisible());
      await page.keyboard.press('Escape');
      await dialog.waitFor({ state: 'hidden' });
      await button('Surprise me').first().click();
      await dialog.waitFor();
      await page.reload();
      await dialog.waitFor();
      await page.keyboard.press('Escape');
      await dialog.waitFor({ state: 'hidden' });

      await page.context().addCookies([...owner.cookies].map(([name, value]) => ({ name, value, url: ORIGIN.replace('http:', 'https:') + '/', secure: true, httpOnly: true })));
      await page.goto(ORIGIN + '/admin');
      await page.getByRole('link', { name: 'Manage products' }).waitFor();
      const navigate = async (label: string) => {
        if (width < 1024) await page.getByLabel('Owner section', { exact: true }).selectOption({ label });
        else await page.getByRole('link', { name: label, exact: true }).click();
      };
      await fits(page);
      await navigate('Products');
      await button('All 1').waitFor();
      await fits(page);
      await button('Add product').click();
      const sections = dialog.locator('details.editor-section');
      await sections.first().waitFor();
      assert.equal(await dialog.locator('.editor-section[open]').count(), width < 768 ? 1 : 5);
      const input = dialog.getByLabel('Title', { exact: true });
      await input.fill('Unsaved test');
      const details = dialog.getByText('Product details', { exact: true });
      await details.click();
      await input.waitFor({ state: 'hidden' });
      await details.click();
      assert.equal(await input.inputValue(), 'Unsaved test');
      await button('Save product').click();
      await dialog.getByLabel('Image URL').waitFor();
      await dialog.getByLabel('Amazon link', { exact: true }).waitFor();
      assert.equal(await page.evaluate(() => document.activeElement?.getAttribute('aria-invalid')), 'true');
      await fits(page);
      await button('Cancel').click();
      await button('Discard changes').click();
      await dialog.waitFor({ state: 'hidden' });
      const edit = button(/^Edit Concrete/);
      await edit.click();
      const status = dialog.getByLabel('Status', { exact: true });
      await status.selectOption('draft');
      await button('Save product').click();
      await dialog.waitFor({ state: 'hidden' });
      await button('Dismiss').click();
      await button('Dismiss').waitFor({ state: 'hidden' });
      await button('Drafts 1').click();
      await edit.click();
      assert.equal(await status.inputValue(), 'draft');
      await status.selectOption('published');
      await button('Save product').click();
      await dialog.waitFor({ state: 'hidden' });
      await button('Dismiss').click();
      await button('Dismiss').waitFor({ state: 'hidden' });
      await button('Live 1').waitFor();
      await navigate('Collections');
      await button('New collection').click();
      await dialog.getByLabel('Add a find').fill('Concrete');
      await button(/^Add Concrete/).waitFor();
      await fits(page);
      await button('Cancel').click();
      await navigate('Analytics');
      await page.getByRole('img', { name: /Daily clicks .*total 1/ }).waitFor();
      await page.getByText('Daily counts as a table').click();
      await page.getByRole('region', { name: 'Daily counts' }).waitFor();
      for (const name of ['Top products', 'Recent activity']) {
        await page.getByRole('region', { name, exact: true }).getByText(title, { exact: true }).filter({ visible: true }).waitFor();
      }
      await fits(page);
      await navigate('Site text');
      await button('Save changes').waitFor();
      await fits(page);
      await navigate('Activity');
      await page.getByRole('main').getByRole('listitem').first().waitFor();
      await fits(page);
      await navigate('Account');
      await page.getByRole('heading', { name: 'Signed-in devices', exact: true }).waitFor();
      await fits(page);
      await navigate('Overview');
      await page.getByRole('link', { name: 'Manage products' }).waitFor();
      assert.deepEqual(errors, []);
    });
  }
});
