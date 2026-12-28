import { test } from 'node:test';
import assert from 'node:assert/strict';
import { chromium, type Page } from 'playwright-core';
import { connect, fits } from '../support/browserPage';
import { createTestContext, ORIGIN, VALID_PRODUCT } from '../support/testApp';

const FINDS: [title: string, type: string, tier: string | null, specs?: [string, string][]][] = [
  ['Budget mouse', 'Mouse', 'budget', [['Weight', '90 g'], ['Buttons', '3']]], ['Value mouse', 'Mouse', 'value', [['Weight', '80 g'], ['Buttons', '3']]],
  ['Premium mouse', 'Mouse', 'premium', [['Weight', '60 g'], ['Buttons', '3']]], ['Board', 'Keyboard', null, [['Layout', '75%'], ['Switches', 'Red']]], ['Wide screen', 'Monitor', null], ['Quiet cups', 'Headphones', null],
  ['Dome lamp', 'Lamp', 'value', [['Width', '24 cm'], ['Height', '28 cm']]], ['Arc lamp', 'Floor lamp', null], ['Red rug', 'Rug', null, [['Size', '160 x 230 cm']]],
  ['Loud cushion', 'Cushion', null], ['Rope basket', 'Basket', null], ['Round mirror', 'Mirror', null], ['Steel jar', 'Jar', null], ['Big pad', 'Mouse pad', null],
];

test('shelves, rooms, setups and the finder', async t => {
  const ctx = await createTestContext();
  t.after(() => ctx.close());
  const { browser: owner } = await ctx.setupOwner();
  const ids: Record<string, string> = {};
  for (const [i, [title, productType, tier, specs]] of FINDS.entries()) {
    const made = await owner.post('/api/admin/products', { ...VALID_PRODUCT, title, productType, tier, specs: (specs ?? []).map(([name, value]) => ({ name, value })), sortOrder: i, featured: false });
    assert.equal(made.status, 201, made.text);
    ids[title] = made.body.id;
  }
  const photo = { photoUrl: VALID_PRODUCT.imageUrl.replace('lamp', 'room'), photoPublicId: 'araccoon-hub/products/room' };
  const at = (title: string, x: number | null = null, y: number | null = null) => ({ productId: ids[title], x, y, note: '' });
  for (const setup of [
    { title: 'Clean desk', line: 'One screen.', room: 'desk', ...photo, items: [at('Wide screen', 40, 30), at('Board', 40, 70), at('Quiet cups')] },
    { title: 'Slow Sunday', line: 'Nowhere to be.', room: 'living', items: [at('Red rug'), at('Arc lamp'), at('Loud cushion'), at('Rope basket'), at('Round mirror')] },
    { title: 'Night desk', room: 'desk', ...photo, items: [at('Value mouse', 60, 50)] },
  ]) assert.equal((await owner.post('/api/admin/setups', { ...setup, status: 'published' })).status, 201);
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
    await page.waitForFunction(() => document.querySelector('.product-card, .photo-tile, .option, .setup-finds, .article-body'));
    return { page, done: async () => { assert.deepEqual(errors, []); await context.close(); } };
  };
  const query = (page: Page) => new URL(page.url()).searchParams;
  const cards = (page: Page) => page.locator('#finds .product-card').count();

  await t.test('every page fits phones, tablets and desktops', async () => {
    const paths = ['/', '/privacy', '/browse', '/browse?shelf=mice', '/rooms', '/rooms/living', '/rooms/desk', '/setups', '/setups/clean-desk', '/setups/slow-sunday', '/finder', '/finder?room=desk&shelf=mice&type=Mouse&tier=value'];
    await Promise.all(paths.map(async path => {
      const { page, done } = await open(1440, path);
      for (const width of [320, 375, 600, 768, 834, 1024, 1280, 1920, 2560]) {
        await page.setViewportSize({ width, height: 900 });
        // Parts slide to their new places after a resize; measure once they are there, however busy the machine is.
        await page.waitForTimeout(250);
        await page.waitForFunction(() => document.getAnimations().every(a => a.playState !== 'running' || a.effect?.getTiming().iterations === Infinity));
        await page.locator('h1, #catalog-heading').first().waitFor();
        await page.locator('[aria-busy=true]').waitFor({ state: 'detached' });
        await fits(page);
        // Nothing sticks out of the screen, and no card is too thin to read.
        const out = await page.evaluate<string[]>(`(() => {
          const wide = document.documentElement.clientWidth;
          const inScroller = el => { for (let x = el; x; x = x.parentElement) if (/auto|scroll|hidden|clip/.test(getComputedStyle(x).overflowX)) return true; return false; };
          const stray = [...document.querySelectorAll('main *, footer *')].filter(el => { const r = el.getBoundingClientRect(); return r.width > 0 && el.offsetParent && !el.closest('[inert], .scout, .stretch-hero') && (r.right > wide + 1 || r.left < -1) && !inScroller(el); });
          const thin = [...document.querySelectorAll('.find-grid .product-card')].filter(el => el.getBoundingClientRect().width < 130);
          return [...stray, ...thin].map(el => el.className.toString()).slice(0, 4).concat(document.documentElement.scrollWidth > wide ? ['page scrolls sideways'] : []);
        })()`);
        assert.deepEqual(out, [], `${path} at ${width}px`);
        const loose = await page.locator('.photo-tile__frame > *, .lead-setup__photo > *').evaluateAll(all => all.filter(el => Math.abs(el.clientWidth - el.parentElement!.clientWidth) > 1 || Math.abs(el.clientHeight - el.parentElement!.clientHeight) > 1).length);
        assert.equal(loose, 0, `${path} at ${width}px: photos fill their frames`);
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

  await t.test('naming a kind of thing opens its shelf; a longer search stays a search', async () => {
    const { page, done } = await open(1440, '/');
    const box = page.getByRole('combobox', { name: 'Search finds in your own words' });
    for (const [words, url, heading] of [['mice', '?shelf=mice', 'Mice.'], ['mouse', '?shelf=mice', 'Mice.'], ['headphones', '?shelf=sound&type=Headphones', 'Headphones.']] as const) {
      await page.goto(ORIGIN + '/');
      await page.locator('.product-card').first().waitFor();
      await box.fill(words);
      await page.getByRole('button', { name: 'Show the finds' }).click();
      await page.waitForURL(ORIGIN + '/browse' + url);
      await page.getByRole('heading', { level: 1, name: heading }).waitFor();
    }
    await box.fill('mouse');
    await box.press('Escape');
    await box.press('Enter');
    await page.waitForURL(ORIGIN + '/browse?shelf=mice');
    await page.goto(ORIGIN + '/?q=mouse');
    await page.waitForURL(ORIGIN + '/browse?shelf=mice');
    await page.goto(ORIGIN + '/browse?q=premium%20mouse');
    await page.locator('#finds .product-card').first().waitFor();
    assert.equal(query(page).get('q'), 'premium mouse');
    await done();
  });

  await t.test('the featured setup connects marked finds and visual shelves on home', async () => {
    for (const width of [375, 1440]) {
      const { page, done } = await open(width, '/', true);
      const scene = page.locator('.lead-setup__scene');
      await scene.waitFor();
      assert.equal(await page.locator('main > section').nth(1).getAttribute('id'), 'setups');
      assert.equal(await scene.locator('.point').count(), 2);
      const marker = scene.getByRole('button', { name: '2: Board' });
      await marker.click();
      assert.equal(await marker.getAttribute('aria-expanded'), 'true');
      await page.locator('.lead-setup li.is-active').getByRole('link', { name: 'Board' }).waitFor();
      await page.keyboard.press('Escape');
      await scene.locator('.point.is-open').waitFor({ state: 'detached' });
      const save = page.locator('.lead-setup li').first().getByRole('button', { name: /Save to a list/ });
      await save.click();
      await page.locator('.lead-setup li').first().getByRole('button', { name: /Saved in/ }).waitFor();
      const mice = page.getByRole('tablist', { name: 'Shelves' }).getByRole('tab', { name: /^Mice/ });
      await mice.locator('img').waitFor();
      await mice.click();
      await page.locator('#shelf-finds').getByRole('link', { name: 'Budget mouse' }).waitFor();
      await fits(page);
      await done();
    }
  });

  await t.test('the pet stands still while the site is used and wakes when it is not', async () => {
    const { page, done } = await open(1440, '/browse');
    const pet = page.locator('.scout-pet');
    const look = () => pet.evaluate((el: HTMLElement) => el.style.left + el.style.top + el.querySelector('canvas')!.toDataURL());
    await page.mouse.move(300, 300);
    await page.waitForTimeout(200);
    const still = await look();
    for (let i = 0; i < 20; i++) { await page.mouse.move(300 + i * 5, 300); await page.waitForTimeout(100); }
    assert.equal(await look(), still, 'it does not move or animate');
    await page.waitForTimeout(6000);
    assert.equal(await look(), still, 'it is still waiting');
    const left = await pet.evaluate((el: HTMLElement) => el.style.left);
    await page.waitForFunction(from => (document.querySelector('.scout-pet') as HTMLElement).style.left !== from, left, { timeout: 12000 });
    await page.mouse.wheel(0, 200);
    await page.waitForTimeout(150);
    const stopped = await look();
    await page.waitForTimeout(1500);
    assert.equal(await look(), stopped, 'using the site stops it where it is');
    await done();
  });

  await t.test('the pet changes version, skin and outfit, and stays that way', async () => {
    const { page, done } = await open(375, '/browse');
    const face = () => page.locator('.scout-pet canvas').evaluate((el: HTMLCanvasElement) => el.toDataURL());
    const before = await face();
    await page.locator('.scout-pet').click();
    await page.getByRole('button', { name: 'Customize' }).click();
    const panel = page.getByRole('dialog', { name: 'Make it yours' });
    await panel.getByRole('button', { name: 'Robot' }).click();
    await panel.getByRole('button', { name: 'Gold' }).click();
    await panel.getByRole('button', { name: 'Previous outfit' }).click();
    await panel.getByText('Wizard').waitFor();
    await fits(page);
    await panel.getByRole('button', { name: 'Save' }).click();
    await panel.waitFor({ state: 'hidden' });
    const saved = await page.evaluate(() => JSON.parse(localStorage.getItem('araccoon_pet_profile')!));
    assert.deepEqual(saved, { name: 'Raccoon', outfit: 'Wizard', version: 'Robot', skin: 2 });
    await page.reload();
    await page.locator('.scout-pet').waitFor();
    assert.notEqual(await face(), before);
    await done();
  });

  await t.test('pointing at a card never pulls a full photo away from its frame', async () => {
    assert.equal((await owner.patch('/api/admin/products/' + ids.Board, { imageFit: 'cover' })).status, 200);
    for (const reduced of [false, true]) {
      const { page, done } = await open(1440, '/browse?shelf=keys', reduced);
      await page.getByRole('link', { name: 'Board', exact: true }).hover();
      await page.waitForTimeout(600);
      const gap = await page.locator('.product-card__photo').first().evaluate(frame => {
        const f = frame.getBoundingClientRect(), i = frame.querySelector('img')!.getBoundingClientRect();
        return Math.max(i.left - f.left, i.top - f.top, f.right - i.right, f.bottom - i.bottom);
      });
      assert.ok(gap <= .5, `${gap}px of backdrop shows`);
      await done();
    }
  });

  await t.test('the pet’s panel searches, shows finds, opens shelves and stays on the screen', async () => {
    for (const width of [320, 375, 1440]) {
      const { page, done } = await open(width, '/browse');
      const panel = page.locator('#scout-chat');
      const inside = async () => {
        await page.waitForTimeout(250);
        const box = (await panel.boundingBox())!, view = page.viewportSize()!;
        assert.ok(box.x >= 0 && box.y >= 0 && box.x + box.width <= view.width && box.y + box.height <= view.height, `${width}px: ${JSON.stringify(box)}`);
        assert.ok(await panel.locator('.pet-chat').evaluate(el => el.scrollWidth <= el.clientWidth + 1), 'nothing is cut off sideways');
      };
      await page.locator('.scout-pet').click();
      await panel.getByRole('heading', { name: /What can I find for you/ }).waitFor();
      await inside();
      await panel.getByRole('textbox').fill('mouse');
      await panel.getByRole('button', { name: 'Send search' }).click();
      await panel.getByRole('heading', { name: '3 finds for “mouse”.' }).waitFor();
      assert.equal(await panel.locator('.pet-chat__finds li').count(), 3);
      await inside();
      await panel.getByRole('textbox').fill('xylophone');
      await panel.getByRole('button', { name: 'Send search' }).click();
      await panel.getByRole('heading', { name: 'Nothing for “xylophone”.' }).waitFor();
      await inside();
      await panel.getByRole('button', { name: /^Sound/ }).click();
      await panel.getByRole('heading', { name: '1 find for “Sound”.' }).waitFor();
      await panel.getByRole('button', { name: 'Look for something else' }).click();
      await panel.getByRole('heading', { name: /What can I find for you/ }).waitFor();
      await page.keyboard.press('Escape');
      await panel.waitFor({ state: 'hidden' });
      await page.locator('.scout-pet').click();
      await panel.getByRole('button', { name: /^Mice/ }).click();
      await panel.getByRole('link', { name: 'Budget mouse' }).click();
      await page.getByRole('heading', { level: 1, name: 'Budget mouse' }).waitFor();
      await done();
    }
  });

  await t.test('the nav bar searches and leads to every shelf from any page', async () => {
    for (const width of [375, 834, 1440]) {
      const { page, done } = await open(width, '/setups');
      // Every button in the bar stays on screen, at the tightest sizes too.
      for (const w of [320, 640, 768, 1023, 1024, 1280, width]) {
        await page.setViewportSize({ width: w, height: 900 });
        await page.waitForFunction(() => document.getAnimations().every(a => a.playState !== 'running' || a.effect?.getTiming().iterations === Infinity));
        const right = await page.locator('.cd-nav__tools button').evaluateAll(els => Math.max(...els.map(el => el.getBoundingClientRect().right)));
        assert.ok(right <= w, `nav buttons end at ${right}px on a ${w}px screen`);
      }
      const shelves = page.locator('#shop-menu');
      const bar = page.locator('.cd-nav');
      const search = async (words: string) => {
        if (width < 1024) await bar.getByRole('button', { name: 'Search', exact: true }).click();
        await bar.getByRole('searchbox', { name: 'Search all finds' }).fill(words);
      };
      await search('mouse');
      await bar.getByText('3 finds').waitFor();
      await fits(page);
      await bar.getByRole('link', { name: 'Budget mouse' }).click();
      await page.getByRole('heading', { level: 1, name: 'Budget mouse' }).waitFor();
      await search('mice');
      await page.keyboard.press('Enter');
      await page.waitForURL('**/browse?shelf=mice');
      assert.ok(await bar.evaluate(el => el.clientHeight === el.querySelector('.cd-nav__inner')?.clientHeight));
      await bar.getByRole('button', { name: width < 1024 ? 'Menu' : 'Browse', exact: true }).click();
      await shelves.locator('[aria-current=page]').filter({ hasText: 'Mice' }).waitFor();
      await shelves.getByRole('link', { name: 'All finds' }).waitFor();
      await shelves.getByRole('link', { name: 'Light' }).click();
      await page.getByRole('heading', { level: 1, name: 'Light.' }).waitFor();
      await page.goto(ORIGIN + '/setups');
      await search('xylophone');
      await bar.getByText('Nothing for “xylophone”').waitFor();
      await page.keyboard.press('Escape');
      await bar.locator('.nav-search__panel').waitFor({ state: 'detached' });
      await done();
    }
  });

  await t.test('the menu opens, closes with Escape and leads to a shelf', async () => {
    const { page, done } = await open(1440, '/setups');
    const browse = page.getByRole('button', { name: 'Browse', exact: true });
    await browse.click();
    await page.getByRole('navigation', { name: 'Desk & gaming' }).waitFor();
    await page.locator('.shop-menu__feature[href="/setups/clean-desk"]').waitFor();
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

  await t.test('list view keeps one full-width row per find across grid breakpoints', async () => {
    const { page, done } = await open(920, '/browse?shelf=mice', true);
    await page.getByRole('button', { name: 'List', exact: true }).click();
    for (const width of [768, 920, 1023, 1024, 1440, 1920, 375]) {
      await page.setViewportSize({ width, height: 900 });
      await page.waitForFunction(() => document.getAnimations().every(a => a.playState !== 'running' || a.effect?.getTiming().iterations === Infinity));
      const rows = await page.locator('#finds .product-card').evaluateAll(cards => cards.map(card => {
        const row = card.getBoundingClientRect();
        const title = card.querySelector('.product-card__title')!.getBoundingClientRect();
        const save = card.querySelector('.product-card__save')!.getBoundingClientRect();
        return { full: row.width >= card.parentElement!.clientWidth - 1, top: row.top, bottom: row.bottom,
          clear: title.right < save.left && save.right <= row.right + 1 };
      }));
      assert.equal(rows.length, 4);
      assert.ok(rows.every((r, i) => r.full && r.clear && (!i || r.top >= rows[i - 1]!.bottom - 1)), 'List at ' + width);
      await fits(page);
    }
    await page.setViewportSize({ width: 920, height: 900 });
    await page.getByRole('button', { name: 'Grid', exact: true }).click();
    assert.equal(await page.locator('#finds .find-grid').first().evaluate(el => getComputedStyle(el).gridTemplateColumns.split(' ').length), 3);
    await done();
  });

  await t.test('shelves and filters narrow the finds and survive a trip to one of them', async () => {
    const { page, done } = await open(1440, '/browse');
    assert.equal(await page.locator('.shelf-group').count() > 3, true, 'all finds are grouped by shelf');
    await page.getByRole('button', { name: 'Browse', exact: true }).click();
    await page.locator('#shop-menu .shop-menu__shelf').filter({ hasText: 'Mice' }).click();
    await page.getByRole('heading', { level: 1, name: 'Mice.' }).waitFor();
    assert.equal(await cards(page), 4);
    const kinds = page.locator('.filter-row').getByRole('group', { name: 'Kind' });
    await kinds.getByRole('button', { name: /^Mice/ }).click();
    await page.locator('.filter-row').getByRole('button', { name: /^Premium/ }).click();
    assert.equal(await cards(page), 1);
    assert.equal(query(page).get('tier'), 'premium');
    assert.equal(await kinds.getByRole('button', { name: /^Mouse pads/ }).isDisabled(), true, 'an option that would empty the list is off');
    await page.getByRole('link', { name: 'Premium mouse' }).click();
    await page.getByRole('heading', { level: 1, name: 'Premium mouse' }).waitFor();
    await page.goBack();
    await page.getByRole('heading', { level: 1, name: 'Mice.' }).waitFor();
    assert.equal(await cards(page), 1);
    await page.locator('.filter-row').getByRole('button', { name: 'Clear' }).click();
    await page.waitForFunction(() => document.querySelectorAll('#finds .product-card').length === 4);
    await done();
  });

  await t.test('phones filter in a sheet that sits above everything else', async () => {
    const { page, done } = await open(375, '/browse?shelf=mice');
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

  await t.test('a room leads to its setups and narrows its finds', async () => {
    const { page, done } = await open(1440, '/rooms');
    await page.getByRole('link', { name: 'Desk', exact: true }).first().click();
    await page.getByRole('heading', { level: 1, name: 'Desk.' }).waitFor();
    assert.equal(await page.locator('.photo-tile').count(), 2);
    await page.getByRole('group', { name: 'Shelf' }).getByRole('button', { name: /^Sound/ }).click();
    assert.equal(await cards(page), 1);
    await page.getByRole('link', { name: 'Clean desk' }).click();
    await page.waitForURL('**/setups/clean-desk');
    await done();
  });

  await t.test('a setup shows its finds on the photo and beside it, and saves them all', async () => {
    const { page, done } = await open(1440, '/setups/clean-desk');
    assert.equal(await page.locator('.setup-finds li').count(), 3);
    assert.equal(await page.locator('.point').count(), 2, 'only marked finds have a point');
    await page.locator('.setup-finds li').nth(1).hover();
    assert.match(await page.locator('.point').nth(1).getAttribute('class') ?? '', /is-hot/);
    await page.mouse.move(5, 5);
    await page.getByRole('button', { name: '1: Wide screen' }).press('Enter');
    await page.locator('.point.is-open').getByRole('link', { name: 'Wide screen' }).waitFor();
    await page.keyboard.press('Escape');
    assert.equal(await page.locator('.point.is-open').count(), 0);
    await page.getByRole('button', { name: 'Save all 3' }).click();
    await page.getByRole('button', { name: 'All saved' }).waitFor();
    await page.getByRole('link', { name: /^Your stash, 3 saved finds/ }).waitFor();
    await done();
  });

  await t.test('the owner marks a find on a photo, publishes it and rearranges the home page', async () => {
    const { page, done } = await open(1440, '/');
    await page.context().addCookies([...owner.cookies].map(([name, value]) => ({ name, value, url: ORIGIN.replace('http:', 'https:') + '/', secure: true, httpOnly: true })));
    await page.goto(ORIGIN + '/admin/setups');
    await page.getByRole('button', { name: 'Edit Night desk' }).click();
    await page.getByRole('button', { name: 'Add Dome lamp' }).click();
    await page.getByRole('button', { name: 'Mark on photo' }).click();
    const photoBox = (await page.locator('.setup-editor__photo').boundingBox())!;
    await page.mouse.click(photoBox.x + photoBox.width * .25, photoBox.y + photoBox.height * .4);
    await page.getByRole('button', { name: /^Point 2: Dome lamp/ }).press('ArrowRight');
    await fits(page);
    await page.getByLabel('Title').fill('Night desk, lit');
    // Leaving with unsaved work asks first.
    await page.getByRole('link', { name: 'Collections', exact: true }).click();
    await page.getByRole('dialog', { name: 'Discard your changes?' }).getByRole('button', { name: 'Cancel' }).click();
    await page.getByRole('button', { name: 'Save and publish' }).click();
    await page.getByText('Night desk, lit').waitFor();
    const saved = (await owner.get('/api/admin/setups')).body.find((s: { slug: string }) => s.slug === 'night-desk');
    assert.ok(Math.abs(saved.items[1].x - 26) < 1 && Math.abs(saved.items[1].y - 40) < 1, JSON.stringify(saved.items[1]));
    await page.getByRole('button', { name: 'Move Night desk, lit up' }).click();
    await page.getByRole('button', { name: 'Move Night desk, lit up' }).click();
    await page.locator('ol > li').first().getByText('Night desk, lit').waitFor();
    // Two quick clicks are two moves, on screen and in the database.
    for (let i = 0; i < 40 && (await owner.get('/api/admin/setups')).body[0].slug !== 'night-desk'; i++) await page.waitForTimeout(50);
    assert.equal((await owner.get('/api/admin/setups')).body[0].slug, 'night-desk');

    await page.getByRole('link', { name: 'Pages & text', exact: true }).click();
    await page.getByRole('button', { name: 'Move Setups down' }).click();
    await page.getByRole('button', { name: 'Hide Journal' }).click();
    await page.getByLabel('Setups heading').fill('My rooms');
    await page.getByLabel('Keyboards: name').fill('Clicky things');
    await fits(page);
    await page.getByRole('button', { name: 'Save changes' }).click();
    await page.getByText(/^Last saved/).waitFor();
    await page.goto(ORIGIN + '/');
    await page.getByRole('heading', { name: 'My rooms.' }).waitFor();
    await page.getByRole('heading', { level: 3, name: 'Night desk, lit' }).waitFor();
    assert.ok(await page.evaluate(() => Boolean(document.getElementById('finds')!.compareDocumentPosition(document.getElementById('setups')!) & Node.DOCUMENT_POSITION_FOLLOWING)), 'finds now come first');
    assert.equal(await page.locator('#journal-title').count(), 0);
    await page.getByRole('tab', { name: /Clicky things/ }).waitFor();
    assert.equal((await owner.request('PUT', '/api/admin/site-text', { body: { homeSections: null, homeSetupsTitle: null, shelfKeys: null } })).status, 200);
    await done();
  });

  await t.test('the finder reaches a find, and Back undoes one answer', async () => {
    const { page, done } = await open(1440, '/finder');
    await page.getByRole('heading', { level: 1, name: 'Where is it going?' }).waitFor();
    await page.getByRole('button', { name: /^Desk/ }).click();
    await page.getByRole('heading', { level: 1, name: 'What are you after?' }).waitFor();
    await page.getByRole('button', { name: /^Mice/ }).click();
    await page.getByRole('heading', { level: 1, name: 'Which kind?' }).waitFor();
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
    const { page, done } = await open(1440, '/setups', true);
    await page.getByRole('button', { name: /^Living room/ }).click();
    assert.equal(await page.locator('.photo-wall').evaluate(el => getComputedStyle(el).animationName), 'none');
    await done();
  });

  await t.test('Browse waits for Show more and debounces a global search', async () => {
    await ctx.db.query(`INSERT INTO products(title,category,image_url,affiliate_url,sort_order,featured)
      SELECT 'Extra ' || i, category, image_url, affiliate_url, 100 + i, false
      FROM (SELECT * FROM products LIMIT 1) p CROSS JOIN generate_series(1,40) i`);
    const { page, done } = await open(375, '/browse', true);
    assert.equal(await cards(page), 24);
    assert.equal(await page.locator('#finds img').first().getAttribute('loading'), 'lazy');
    const requests: string[] = [];
    page.on('request', r => { if (r.url().includes('/api/products?')) requests.push(r.url()); });
    await page.getByRole('button', { name: 'Show more', exact: true }).click();
    await page.locator('#finds .product-card').nth(47).waitFor();
    assert.equal(await cards(page), 48);
    assert.equal(requests.length, 1);
    const input = page.locator('#catalog-search');
    await input.fill('Ex');
    await input.fill('Extra');
    await input.fill('Extra 40');
    await page.waitForURL('**/browse?q=Extra+40');
    await page.locator('#finds').getByText('Extra 40', { exact: true }).first().waitFor();
    assert.equal(requests.length, 2);
    await fits(page);
    await done();
  });
});
