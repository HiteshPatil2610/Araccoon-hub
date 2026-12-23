import { test } from 'node:test';
import assert from 'node:assert/strict';
import { chromium, type Page } from 'playwright-core';
import { connect, fits } from '../support/browserPage';
import { createTestContext, ORIGIN, VALID_PRODUCT } from '../support/testApp';

const FINDS: [title: string, type: string, tier: string | null, specs?: [string, string][]][] = [
  ['Budget mouse', 'Mouse', 'budget', [['Weight', '90 g'], ['Buttons', '3']]], ['Value mouse', 'Mouse', 'value', [['Weight', '80 g'], ['Buttons', '3']]],
  ['Premium mouse', 'Mouse', 'premium', [['Weight', '60 g'], ['Buttons', '3']]], ['Board', 'Keyboard', null], ['Wide screen', 'Monitor', null], ['Quiet cups', 'Headphones', null],
  ['Dome lamp', 'Lamp', 'value', [['Width', '24 cm'], ['Height', '28 cm']]], ['Arc lamp', 'Floor lamp', null], ['Red rug', 'Rug', null, [['Size', '160 x 230 cm']]],
  ['Loud cushion', 'Cushion', null], ['Rope basket', 'Basket', null], ['Round mirror', 'Mirror', null], ['Steel jar', 'Jar', null],
];

test('shelves, rooms, setups and the finder', async t => {
  const ctx = await createTestContext();
  t.after(() => ctx.close());
  const { browser: owner } = await ctx.setupOwner();
  for (const [i, [title, productType, tier, specs]] of FINDS.entries()) {
    const made = await owner.post('/api/admin/products', { ...VALID_PRODUCT, title, productType, tier, specs: (specs ?? []).map(([name, value]) => ({ name, value })), sortOrder: i, featured: false });
    assert.equal(made.status, 201, made.text);
  }
  const browser = await chromium.launch({ channel: process.env.CHROME_CHANNEL || 'chrome' });
  t.after(() => browser.close());

  const open = async (width: number, path: string, reduced = false) => {
    const context = await browser.newContext({ viewport: { width, height: width < 700 ? 812 : 900 }, hasTouch: width < 700, reducedMotion: reduced ? 'reduce' : 'no-preference' });
    const page = await context.newPage();
    page.setDefaultTimeout(8000);
    const errors: string[] = [];
    page.on('pageerror', e => errors.push(e.message));
    await page.addInitScript(() => sessionStorage.setItem('araccoon_hero_seen', '1'));
    await connect(page, ctx.app);
    await page.goto(ORIGIN + path);
    // The finds arrive from the API here, as they do for a catalog too large to embed.
    await page.waitForFunction(() => document.querySelector('.product-card, .poster, .spot, .option, .point'));
    return { page, done: async () => { assert.deepEqual(errors, []); await context.close(); } };
  };
  const query = (page: Page) => new URL(page.url()).searchParams;
  const cards = (page: Page) => page.locator('#finds .product-card').count();

  await t.test('every page fits phones, tablets and desktops', async () => {
    await Promise.all([320, 375, 1024, 1440].map(async width => {
      const { page, done } = await open(width, '/');
      for (const path of ['/', '/browse', '/browse?shelf=keys', '/rooms/living', '/rooms/kitchen', '/setups', '/setups/clean', '/setups/shelf', '/finder', '/finder?room=desk&shelf=keys&type=Mouse&tier=value']) {
        await page.goto(ORIGIN + path);
        await page.locator('h1, #catalog-heading').first().waitFor();
        await page.locator('[aria-busy=true]').waitFor({ state: 'detached' });
        await fits(page);
      }
      await done();
    }));
  });

  await t.test('links from before Browse still find the same things', async () => {
    const { page, done } = await open(1440, '/?q=budget%20mouse&sort=title');
    await page.waitForURL('**/browse?**');
    assert.equal(query(page).get('sort'), 'title');
    await page.locator('#finds .product-card').first().waitFor();
    await done();
  });

  await t.test('the menu opens, closes with Escape and leads to a shelf', async () => {
    const { page, done } = await open(1440, '/setups');
    const browse = page.getByRole('button', { name: 'Browse', exact: true });
    await browse.click();
    await page.getByRole('navigation', { name: 'Desk & gaming' }).waitFor();
    await page.keyboard.press('Escape');
    assert.equal(await browse.getAttribute('aria-expanded'), 'false');
    assert.ok(await browse.evaluate(el => el === document.activeElement), 'focus returns to the button');
    await browse.click();
    await page.getByRole('navigation', { name: 'Desk & gaming' }).getByRole('link', { name: 'Mice', exact: true }).click();
    await page.getByRole('heading', { level: 1, name: 'Mice.' }).waitFor();
    assert.equal(await browse.getAttribute('aria-expanded'), 'false');
    assert.equal(await cards(page), 3);
    await done();
  });

  await t.test('shelves and filters narrow the finds and survive a trip to one of them', async () => {
    const { page, done } = await open(1440, '/browse');
    assert.equal(await page.locator('.shelf-group').count() > 3, true, 'all finds are grouped by shelf');
    await page.getByRole('group', { name: 'Shelves' }).getByRole('button', { name: /^Keys & mice/ }).click();
    assert.equal(await cards(page), 4);
    const kinds = page.locator('.filter-row').getByRole('group', { name: 'Kind' });
    await kinds.getByRole('button', { name: /^Mice/ }).click();
    await page.locator('.filter-row').getByRole('button', { name: /^Premium/ }).click();
    assert.equal(await cards(page), 1);
    assert.equal(query(page).get('tier'), 'premium');
    assert.equal(await kinds.getByRole('button', { name: /^Keyboards/ }).isDisabled(), true, 'an option that would empty the list is off');
    await page.getByRole('link', { name: 'Premium mouse' }).click();
    await page.getByRole('heading', { level: 1, name: 'Premium mouse' }).waitFor();
    await page.goBack();
    await page.getByRole('heading', { level: 1, name: 'Mice.' }).waitFor();
    assert.equal(await cards(page), 1);
    await page.locator('.filter-row').getByRole('button', { name: 'Clear' }).click();
    assert.equal(await cards(page), 4);
    await done();
  });

  await t.test('phones filter in a sheet that sits above everything else', async () => {
    const { page, done } = await open(375, '/browse?shelf=keys');
    await page.getByRole('button', { name: 'Filters', exact: true }).click();
    const sheet = page.getByRole('dialog', { name: 'Filters' });
    await sheet.getByRole('button', { name: /^Mice/ }).click();
    assert.ok(await page.evaluate(() => document.elementFromPoint(innerWidth / 2, 20)!.closest('header') === null), 'the header is behind the sheet');
    await sheet.getByRole('button', { name: 'Show 3 finds' }).click();
    await sheet.waitFor({ state: 'hidden' });
    assert.equal(await cards(page), 3);
    await page.locator('.product-card__save').first().click();
    await page.getByRole('button', { name: 'Change list', exact: true }).click();
    const box = await page.locator('.product-card__picker').boundingBox();
    assert.ok(box && box.x >= 0 && box.x + box.width <= 375, 'the save panel stays on the screen');
    await done();
  });

  await t.test('a room points at its finds and shows them in place', async () => {
    const { page, done } = await open(1440, '/rooms/living');
    await page.getByRole('button', { name: 'Rug: Red rug' }).click();
    await page.locator('.point.is-open').getByRole('link', { name: /Red rug/ }).waitFor();
    await page.keyboard.press('Escape');
    assert.equal(await page.locator('.point.is-open').count(), 0);
    await page.getByRole('button', { name: 'In the room' }).click();
    assert.ok(await page.locator('#finds .product-card__photo--scene').count() > 2);
    await page.getByRole('tab', { name: 'Desk' }).click();
    await page.waitForURL('**/rooms/desk');
    await page.getByRole('heading', { level: 1, name: 'Desk.' }).waitFor();
    await done();
  });

  await t.test('a setup is built in steps, swapped, remembered and saved', async () => {
    const { page, done } = await open(1440, '/setups/clean');
    const lit = () => page.locator('.spot:not(.is-off)').count();
    const all = await lit();
    await page.getByRole('button', { name: /^Start/ }).click();
    assert.ok(await lit() < all);
    await page.getByRole('button', { name: /^The lot/ }).click();
    await page.getByRole('button', { name: 'Mouse: Value mouse' }).click();
    await page.getByRole('group', { name: 'Swap the mouse' }).getByRole('button', { name: 'Budget mouse' }).click();
    await page.locator('.studio__card').getByRole('heading', { name: 'Budget mouse' }).waitFor();
    await page.reload();
    await page.getByRole('button', { name: 'Mouse: Budget mouse' }).waitFor();
    await page.getByRole('button', { name: /^Save all/ }).click();
    await page.getByRole('button', { name: 'All saved' }).waitFor();
    await page.getByRole('link', { name: new RegExp(`^Your stash, ${all} saved finds`) }).waitFor();
    await done();
  });

  await t.test('the finder reaches a find, and Back undoes one answer', async () => {
    const { page, done } = await open(1440, '/finder');
    await page.getByRole('heading', { level: 1, name: 'Where is it going?' }).waitFor();
    await page.getByRole('button', { name: /^Desk/ }).click();
    await page.getByRole('heading', { level: 1, name: 'What are you after?' }).waitFor();
    await page.getByRole('button', { name: /^Keys & mice/ }).click();
    await page.getByRole('button', { name: /^Mice/ }).click();
    await page.getByRole('heading', { level: 1, name: 'How far will you go?' }).waitFor();
    await page.goBack();
    await page.getByRole('heading', { level: 1, name: 'Which kind?' }).waitFor();
    await page.goForward();
    await page.getByRole('button', { name: /^All the way/ }).click();
    await page.getByRole('heading', { level: 1, name: 'Premium mouse' }).waitFor();
    await page.getByRole('link', { name: 'View details' }).click();
    await page.waitForURL('**/find/**');
    await done();
  });

  await t.test('a find compares levels, shows its size and can surprise', async () => {
    const { page, done } = await open(1440, '/browse?shelf=light');
    await page.getByRole('link', { name: 'Dome lamp' }).click();
    await page.getByText('24 cm wide and 28 cm tall.').waitFor();
    await page.goto(ORIGIN + '/browse?type=Mouse');
    await page.getByRole('link', { name: 'Value mouse' }).click();
    const table = page.getByRole('region', { name: 'Comparison table' });
    await table.waitFor();
    assert.equal(await table.locator('tbody tr').count(), 2);
    assert.equal(await table.locator('tr.is-same').count(), 1, 'equal rows are marked');
    await page.goto(ORIGIN + '/browse');
    await page.getByRole('button', { name: 'Surprise me' }).click();
    await page.getByText('The raccoon dug this one out for you.').waitFor();
    const first = page.url();
    await page.getByRole('button', { name: 'Another one' }).click();
    await page.waitForURL(url => url.href !== first);
    await page.goBack();
    await page.waitForURL('**/browse');
    await page.goto(ORIGIN + '/find/gone-00000000');
    await page.getByRole('heading', { level: 1, name: 'That find is gone' }).waitFor();
    await done();
  });

  await t.test('reduced motion swaps content without movement', async () => {
    const { page, done } = await open(1440, '/setups/clean', true);
    await page.locator('.spot').nth(1).click();
    assert.equal(await page.locator('.studio__detail .swap').evaluate(el => getComputedStyle(el).animationName), 'none');
    await done();
  });
});
