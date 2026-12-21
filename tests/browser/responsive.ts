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

async function assertTheme(page: Page, dark: boolean) {
  const mode = dark ? 'dark' : 'light';
  const color = dark ? 'rgb(10, 10, 10)' : 'rgb(255, 255, 255)';
  await page.getByRole('button', { name: `Switch to ${dark ? 'light' : 'dark'} mode`, exact: true }).waitFor();
  await page.locator('.theme-curtain').waitFor({ state: 'detached' });
  await page.waitForFunction(({ dark, mode, color }) =>
    document.documentElement.classList.contains('dark') === dark &&
    localStorage.getItem('araccoon_theme') === mode && getComputedStyle(document.body).backgroundColor === color,
    { dark, mode, color });
  const theme = await page.evaluate(() => ({
    scheme: getComputedStyle(document.documentElement).colorScheme.split(' ').sort(),
    body: getComputedStyle(document.body).backgroundColor,
    hero: getComputedStyle(document.querySelector('.stretch-hero')!).backgroundColor,
    browserBar: document.querySelector('meta[name="theme-color"]')?.getAttribute('content'),
  }));
  assert.deepEqual(theme, {
    scheme: [mode, 'only'].sort(), body: color, hero: color, browserBar: dark ? '#0A0A0A' : '#FFFFFF',
  });
}

const wordmark = '#hero-title .wordmark > path';
const wordmarkHeight = (page: Page, i: number) => page.locator(wordmark).nth(i).evaluate(el => el.getBoundingClientRect().height);
const pose = (page: Page) => page.locator(wordmark).evaluateAll(paths => paths.map(path => path.getAttribute('d')));
const letters = (paths: (string | null)[]) => paths.filter((_, i) => i !== 4 && i !== 5);

async function assertPhoneWordmark(page: Page) {
  const { width, height } = page.viewportSize()!;
  assert.equal(await page.getByRole('button', { name: /^(Stretch|Follow)$/ }).count(), 0);
  assert.equal(await page.locator('.stretch-hero').getAttribute('data-static'), 'true');
  // The stacked phone layout keeps R and B equally extended and well past their resting height.
  if (width < height) {
    assert.ok(Math.abs(await wordmarkHeight(page, 0) - await wordmarkHeight(page, 9)) <= 1);
    assert.ok(await wordmarkHeight(page, 0) > height * .24 * 233 / 370 + 8);
  }
  const before = await pose(page);
  const touch = await page.context().newCDPSession(page);
  await touch.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: width * .08, y: height * .23 }] });
  await page.waitForFunction(eyes => [4, 5].every((i, k) =>
    document.querySelectorAll('#hero-title .wordmark > path')[i]?.getAttribute('d') !== eyes[k]), before.slice(4, 6));
  assert.deepEqual(letters(await pose(page)), letters(before));
  await touch.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  await touch.detach();
  await page.waitForFunction(eyes => [4, 5].every((i, k) =>
    document.querySelectorAll('#hero-title .wordmark > path')[i]?.getAttribute('d') === eyes[k]), before.slice(4, 6));
  assert.deepEqual(await pose(page), before);
}

async function assertDesktopWordmark(page: Page) {
  const { width, height } = page.viewportSize()!;
  const stretch = page.getByRole('button', { name: 'Stretch', exact: true });
  const follow = page.getByRole('button', { name: 'Follow', exact: true });
  await stretch.waitFor();
  // With no pointer in the hero, Follow doesn't have an idle wave.
  const rest = await pose(page);
  await page.waitForTimeout(220);
  assert.deepEqual(await pose(page), rest);
  await page.mouse.move(width * .08, height * .3);
  await page.waitForFunction(d => document.querySelector('#hero-title .wordmark > path')?.getAttribute('d') !== d, rest[0]);
  await stretch.click();
  await follow.waitFor();
  await page.waitForFunction(rest => {
    const paths = document.querySelectorAll('#hero-title .wordmark > path');
    return paths[0]?.getAttribute('d') !== rest[0] && paths[9]?.getAttribute('d') !== rest[9];
  }, rest);
  const stretched = await pose(page);
  await page.mouse.move(width * .08, height * .34);
  await page.waitForFunction(eyes => [4, 5].every((i, k) =>
    document.querySelectorAll('#hero-title .wordmark > path')[i]?.getAttribute('d') !== eyes[k]), stretched.slice(4, 6));
  assert.deepEqual(letters(await pose(page)), letters(stretched));
  await follow.click();
  await stretch.waitFor();
  await page.mouse.move(width * .9, height * .34);
  await page.waitForFunction(d => document.querySelector('#hero-title .wordmark > path')?.getAttribute('d') !== d, stretched[0]);
}

async function assertPhoneIntroSettles(page: Page) {
  const { sizes, squeeze, reactions, compressed } = await page.evaluate(() => new Promise<{ sizes: number[]; squeeze: boolean[]; reactions: string[]; compressed: number[] }>(resolve => {
    const sizes: number[] = [];
    const squeeze = [false, false];
    const reactions = new Set<string>();
    const compressed = new Set<number>();
    const stopAt = performance.now() + 8300;
    const timer = window.setInterval(() => {
      const paths = document.querySelectorAll<SVGPathElement>('#hero-title .wordmark > path');
      sizes.push(paths[0]!.getBBox().height);
      paths.forEach((path, index) => {
        const text = path.getAttribute('transform') ?? '';
        const scale = Number(/scale\(([0-9.]+)/.exec(text)?.[1] ?? 1);
        if (scale < .95 && Number(path.getAttribute('opacity') ?? 1) > .5) compressed.add(index);
      });
      for (const el of document.querySelectorAll<SVGPathElement>('.intro-expression:not([display="none"]) [data-eye-pose]')) {
        if (Number(el.getAttribute('opacity') ?? 1) >= .9) reactions.add(el.dataset.eyePose!);
      }
      for (const [k, eyeIndex, letterIndex] of [[0, 4, 3], [1, 5, 6]] as const) {
        if (squeeze[k]) continue;
        const eye = paths[eyeIndex]!, width = eye.getBBox().width;
        if (width < 146 && width > 105) {
          const lid = eye.getBoundingClientRect(), letter = paths[letterIndex]!.getBoundingClientRect();
          squeeze[k] = Math.abs(k === 0 ? lid.left - letter.right : letter.left - lid.right) < 2;
        }
      }
      if (getComputedStyle(document.querySelector('.cd-hero__action')!).opacity === '1' || performance.now() > stopAt) {
        clearInterval(timer);
        resolve({ sizes, squeeze, reactions: [...reactions], compressed: [...compressed] });
      }
    }, 16);
  }));
  for (const name of ['peek-right', 'peek-left', 'surprised', 'grumpy', 'side-eye', 'worried', 'dizzy', 'squeeze']) {
    assert.ok(reactions.includes(name), 'reaction is readable: ' + name);
  }
  assert.deepEqual(compressed.sort((a, b) => a - b), [0, 1, 2, 3, 6, 7, 8, 9]);
  assert.ok(squeeze.every(Boolean), 'both eyes visibly narrow while touching their closest letter');
  const start = 233;
  const end = sizes.at(-1)!;
  assert.ok(end > start + 40, 'the R ends in the fully stretched phone pose');
  const middle = sizes.filter(h => h > start + 2 && h < end - 2);
  assert.ok(new Set(middle).size >= 3, 'the stretch passes through several visible intermediate heights');
  assert.ok(sizes.every((height, i) => i === 0 || height + 1 >= sizes[i - 1]!), 'the letter settles without reversing');
}

async function assertFinishedHero(page: Page) {
  await page.locator('#hero-title').waitFor({ state: 'attached' });
  assert.equal(await page.locator('.cd-hero__blackout, .cd-hero__eyes, .cd-nav--intro, .cd-hero__meta--intro').count(), 0);
  assert.equal(await page.locator('.cd-hero__disc-fill').evaluate(el => getComputedStyle(el).animationName), 'none');
  assert.equal(await page.locator('.cd-hero__action').evaluate(el => getComputedStyle(el).opacity), '1');
}

test('responsive catalog and owner hub', async t => {
  const ctx = await createTestContext();
  t.after(() => ctx.close());
  const { browser: owner } = await ctx.setupOwner();
  const title = 'Concrete wallpaper '.repeat(10) + 'wall tiles';
  // Distinct fields survive copy deduplication and exercise the long-description disclosure.
  const description = Array.from({ length: 8 }, (_, i) => 'Panel ' + (i + 1) + ': Textured concrete finish for section ' + i).join('\n');
  const product = await owner.post('/api/admin/products', { ...VALID_PRODUCT, title, description });
  assert.equal(product.status, 201);
  await ctx.db.query(`INSERT INTO clicks (product_id, product_title, category, device, destination_url, referrer)
    SELECT id, title, category, 'Mobile', affiliate_url, repeat('a', 80) FROM products`);
  const browser = await chromium.launch({ channel: process.env.CHROME_CHANNEL || 'chrome' });
  t.after(() => browser.close());

  for (const [width, height] of [[320, 568], [375, 812], [390, 844], [844, 390], [1024, 768], [1440, 900]] as const) {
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
      if (width === 390) {
        await page.emulateMedia({ colorScheme: 'dark' });
        const cdp = await page.context().newCDPSession(page);
        await cdp.send('Emulation.setAutoDarkModeOverride', { enabled: true });
      }
      await page.goto(ORIGIN);
      if (width === 320) {
        await assertFinishedHero(page);
        await page.emulateMedia({ reducedMotion: 'no-preference' });
        await page.waitForFunction(() => !matchMedia('(prefers-reduced-motion: reduce)').matches);
        await assertFinishedHero(page);
        await page.emulateMedia({ reducedMotion: 'reduce' });
      } else {
        await page.locator('.cd-hero__blackout--lifted').waitFor({ state: 'attached' });
        assert.match(await page.locator('.cd-hero__disc-fill').evaluate(el => getComputedStyle(el).animationName), /hero-dot-drop/);
        if (width === 390) await assertPhoneIntroSettles(page);
      }
      assert.equal(await page.locator('#hero-title .wordmark > path').count(), 10);
      assert.equal(await page.locator('header a[href="/articles"]').count(), 0);
      if (width === 320 || width === 390) {
        const wasDark = width === 390;
        await assertTheme(page, wasDark);
        await button(`Switch to ${wasDark ? 'light' : 'dark'} mode`).tap();
        await assertTheme(page, !wasDark);
        await page.reload();
        await assertTheme(page, !wasDark);
        await button(`Switch to ${wasDark ? 'dark' : 'light'} mode`).tap();
        await assertTheme(page, wasDark);
      }
      await page.getByRole('link', { name: /^Your stash,/ }).click();
      await page.locator('button.stash-nav').waitFor();
      await page.locator('.stash-flaps').waitFor({ state: 'detached' });
      await page.locator('button.stash-nav').click();
      await assertFinishedHero(page);
      await page.reload();
      await assertFinishedHero(page);
      if (width < 1024) await assertPhoneWordmark(page);
      if (width === 1440) await assertDesktopWordmark(page);
      await button('Browse the finds').click();
      await page.locator('.product-card__badge').waitFor();
      if (width === 1440) {
        // Wait for the Browse scroll before hovering so automation doesn't scroll
        // the card footer into view and leave the bookmark behind the fixed nav.
        await page.waitForFunction(() => {
          const heading = document.querySelector('#catalog-heading')!;
          const top = parseFloat(getComputedStyle(document.documentElement).scrollPaddingTop)
            + parseFloat(getComputedStyle(heading).scrollMarginTop);
          return Math.abs(heading.getBoundingClientRect().top - top) < 2;
        });
        const image = page.locator('.product-card__photo img').first();
        await button(/^Quick view: Concrete/).hover();
        await page.waitForFunction(() => getComputedStyle(document.querySelector('.product-card__photo img')!).transform !== 'none');
        assert.ok(await page.locator('.product-card__save').first().evaluate(save => {
          const box = save.getBoundingClientRect();
          return save.contains(document.elementFromPoint(box.left + box.width / 2, box.top + box.height / 2));
        }), 'Hovering the card must leave the bookmark clickable');
        await page.emulateMedia({ reducedMotion: 'reduce' });
        await page.waitForFunction(() => getComputedStyle(document.querySelector('.product-card__photo img')!).transform === 'none');
        assert.ok(await image.isVisible());
        await page.emulateMedia({ reducedMotion: 'no-preference' });
      }
      assert.equal(await page.locator('header a[href="/admin"]').count(), 0);
      if (width < 640) {
        await button('Filters').click();
        await dialog.getByLabel('Sort by').selectOption('recent');
        await dialog.getByRole('button', { name: 'Show 1 find' }).click();
        await dialog.waitFor({ state: 'hidden' });
      }
      const prompt = page.getByRole('combobox', { name: 'Search finds in your own words' });
      await prompt.fill('mou');
      await page.getByRole('listbox').waitFor();
      await prompt.press('ArrowUp');
      await prompt.press('Escape');
      assert.equal(await prompt.inputValue(), 'mou');
      await page.getByRole('listbox').waitFor({ state: 'hidden' });
      await prompt.fill('concrete <2k');
      await button('Remove from search: Under ₹2,000').click();
      assert.equal(await prompt.inputValue(), 'concrete');
      await page.locator('.product-card').waitFor();
      await prompt.fill('no matching product');
      await button('Show all finds').click();
      await page.locator('.product-card__save').click();
      await button('Undo').click();
      await page.locator('.product-card__save:not(.stash-btn--on)').waitFor();
      await fits(page);
      await button(/^Quick view: Concrete/).click();
      await button('Show full title').waitFor();
      const contentMotion = await dialog.locator('.quick-view__body').evaluate(el => getComputedStyle(el).animationName);
      assert.equal(contentMotion, width === 320 ? 'none' : 'content-in');
      assert.ok(await dialog.locator(':scope > div').last().evaluate(el => el.clientHeight) > Math.min(400, height * 0.55));
      const disclosure = dialog.locator('.quick-view__details');
      await disclosure.locator('summary').press('Enter');
      await disclosure.locator('summary').press('Space');
      await disclosure.locator('summary').press('Enter');
      await page.waitForFunction(() => {
        const el = document.querySelector<HTMLDetailsElement>('.quick-view__details');
        return el?.open && el.offsetHeight > el.querySelector('summary')!.offsetHeight && !el.getAnimations().length;
      });
      await disclosure.locator('summary').press('Enter');
      assert.equal(await disclosure.evaluate(el => el.hasAttribute('open')), false);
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
      const review = page.getByRole('combobox', { name: 'Review', exact: true });
      const ownerSearch = page.getByRole('searchbox', { name: 'Search products' });
      await ownerSearch.fill('b0test0001 concrete');
      await page.getByRole('checkbox', { name: /^Select Concrete/ }).check();
      const bulk = page.getByRole('region', { name: 'Bulk actions' });
      await bulk.waitFor();
      await review.selectOption('price');
      await bulk.waitFor({ state: 'hidden' });
      await button('Live 1').click();
      assert.equal(await review.inputValue(), 'price');
      await button(/^Edit Concrete/).waitFor();
      await review.selectOption('stale');
      await page.getByText('Nothing matches these filters.').waitFor();
      await fits(page);
      await button('Clear filters').click();
      await button(/^Edit Concrete/).waitFor();
      assert.equal(await ownerSearch.inputValue(), '');
      assert.equal(await review.inputValue(), '');
      await fits(page);
      await button('Add product').click();
      const sections = dialog.locator('details.editor-section');
      await sections.first().waitFor();
      assert.equal(await dialog.locator('.editor-section[open]').count(), width < 768 ? 1 : 5);
      assert.equal(await dialog.getByLabel('Category', { exact: true }).inputValue(), '');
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
      if (width === 1440) {
        // Simulate the daily listing refresh while the owner's editor is open.
        await ctx.db.query('UPDATE products SET price_inr = 1799, price_checked_at = now() WHERE id = $1', [product.body.id]);
      }
      await button('Save product').click();
      await dialog.waitFor({ state: 'hidden' });
      await button('Dismiss').click();
      await button('Dismiss').waitFor({ state: 'hidden' });
      await button('Drafts 1').click();
      await edit.click();
      assert.equal(await status.inputValue(), 'draft');
      if (width === 1440) {
        const price = dialog.locator('#f-priceInr');
        assert.equal(await price.inputValue(), '1799');
        if (!await price.isVisible()) await dialog.getByText('Compare details', { exact: true }).click();
        await price.fill('1e3');
        await button('Save product').click();
        await dialog.locator('#e-priceInr').waitFor();
        await price.fill('₹1,999');
      }
      await status.selectOption('published');
      await button('Save product').click();
      await dialog.waitFor({ state: 'hidden' });
      await button('Dismiss').click();
      await button('Dismiss').waitFor({ state: 'hidden' });
      await button('Live 1').waitFor();
      if (width === 1440) {
        await button('Live 1').click();
        await edit.click();
        assert.equal(await dialog.locator('#f-priceInr').inputValue(), '1999');
        await status.selectOption('draft');
        const other = await owner.patch('/api/admin/products/' + product.body.id, { featured: true });
        assert.equal(other.status, 200);
        await button('Save product').click();
        await dialog.getByText(/This product changed since/).waitFor();
        assert.equal(await status.inputValue(), 'draft');
        await button('Cancel').click();
        await button('Discard changes').click();
        await dialog.waitFor({ state: 'hidden' });
      }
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
      if (width === 1440) {
        await button('Record conversion').click();
        await dialog.locator('#c-a').fill('1.999');
        await button('Save conversion').click();
        await dialog.getByText(/up to two decimal places/).waitFor();
        await dialog.locator('#c-a').fill('0.25');
        await button('Save conversion').click();
        await dialog.waitFor({ state: 'hidden' });
        await page.getByText(/commission 0\.25/).waitFor();
      }
      await navigate('Site text');
      await button('Save changes').waitFor();
      if (width === 1440) {
        await page.locator('#st-heroBlurb').fill('A temporary test introduction');
        await button('Save changes').click();
        await button('Reset to default').waitFor();
        const footer = page.locator('#st-footerIdea');
        await footer.fill('An unsaved footer');
        await button('Reset to default').click();
        await button('Reset to default').waitFor({ state: 'hidden' });
        assert.equal(await footer.inputValue(), 'An unsaved footer');
        await button('Discard').click();
      }
      await fits(page);
      await navigate('Usage');
      await page.getByRole('progressbar', { name: 'Database size' }).waitFor();
      await fits(page);
      await navigate('Activity');
      await page.getByRole('main').getByRole('listitem').first().waitFor();
      await fits(page);
      await navigate('Account');
      await page.getByRole('heading', { name: 'Signed-in devices', exact: true }).waitFor();
      await fits(page);
      await navigate('Overview');
      await page.getByRole('link', { name: 'Manage products' }).waitFor();
      await page.locator('aside a[href="/"], header a[href="/"]').filter({ visible: true }).first().click();
      await assertFinishedHero(page);
      assert.deepEqual(errors, []);
    });
  }
});
