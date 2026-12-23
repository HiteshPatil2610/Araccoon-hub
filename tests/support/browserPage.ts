import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import type { Page } from 'playwright-core';
import { ORIGIN, type TestContext } from './testApp';

// Serve the production client and the real API entirely in process. No live database or vendor requests.
export async function connect(page: Page, app: TestContext['app']) {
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

/** Nothing on the page is wider than its box. Page headings hold chip rows that run to the screen edge on purpose. */
export async function fits(page: Page) {
  const overflow = await page.evaluate(() => [document.documentElement, ...document.querySelectorAll(
    'main#owner-main section, [role="dialog"], [role="dialog"] > div, nav:not(.chip-row), header:not(.browse-top), main table, main details[open] > div',
  )].filter(el => el.clientWidth && el.scrollWidth > el.clientWidth + 2).map(el => el.tagName + '.' + el.className));
  assert.deepEqual(overflow, []);
}
