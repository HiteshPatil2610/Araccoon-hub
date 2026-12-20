import { test } from 'node:test';
import assert from 'node:assert/strict';
import { bandWithin, parseInr, priceBandOf, priceIsStale, suggestTier } from '../../shared/priceBands';
import { extractInrPrice } from '../../worker/lib/amazonPrice';
import { checkListing } from '../../worker/lib/linkCheck';
import { productInputSchema } from '../../shared/schemas';

test('prices fall into bands with inclusive upper limits', () => {
  assert.equal(priceBandOf(999), 'under-1k');
  assert.equal(priceBandOf(1_000), 'under-1k');
  assert.equal(priceBandOf(1_001), '1k-2k');
  assert.equal(priceBandOf(2_000), '1k-2k');
  assert.equal(priceBandOf(4_999), '2k-5k');
  assert.equal(priceBandOf(10_000), '5k-10k');
  assert.equal(priceBandOf(10_001), 'over-10k');
  assert.equal(priceBandOf(null), null);
  assert.equal(priceBandOf(0), null);
});

test('a band matches a limit only when all of it fits', () => {
  assert.equal(bandWithin('1k-2k', null, 2_000), true);
  assert.equal(bandWithin('1k-2k', null, 1_500), false);
  assert.equal(bandWithin('under-1k', null, 1_500), true);
  assert.equal(bandWithin('over-10k', null, 50_000), false);
  assert.equal(bandWithin('2k-5k', 2_000, null), true);
  assert.equal(bandWithin('1k-2k', 2_000, null), false);
  assert.equal(bandWithin('2k-5k', 1_000, 5_000), true);
});

test('tier suggestions depend on the product type', () => {
  assert.equal(suggestTier('Mouse', 999), 'budget');
  assert.equal(suggestTier('mouse', 2_499), 'value');
  assert.equal(suggestTier('Mouse', 3_001), 'premium');
  assert.equal(suggestTier('Monitor', 3_001), 'budget');
  assert.equal(suggestTier('Power bank', 1_799), 'value');
  assert.equal(suggestTier('Lava lamp', 999), null);
  assert.equal(suggestTier('Mouse', null), null);
});

test('rupee amounts are read leniently and rounded to whole rupees', () => {
  assert.equal(parseInr('₹1,799.00'), 1_799);
  assert.equal(parseInr('1,29,999'), 129_999);
  assert.equal(parseInr('Rs. 499'), 499);
  assert.equal(parseInr('1799.50'), 1_800);
  assert.equal(parseInr('free'), null);
  assert.equal(parseInr('0'), null);
});

test('a price older than a month is stale', () => {
  const now = Date.parse('2026-12-20T00:00:00Z');
  assert.equal(priceIsStale('2026-12-01T00:00:00Z', now), false);
  assert.equal(priceIsStale('2026-11-01T00:00:00Z', now), true);
  assert.equal(priceIsStale(null, now), true);
});

test('the price must be whole rupees within limits', () => {
  const base = { title: 'A', category: 'Desk & Office', imageUrl: 'https://example.test/a.jpg', affiliateUrl: 'https://www.amazon.in/dp/B000000000' };
  assert.equal(productInputSchema.parse(base).priceInr, null);
  assert.equal(productInputSchema.parse({ ...base, priceInr: 1_799 }).priceInr, 1_799);
  assert.equal(productInputSchema.safeParse({ ...base, priceInr: 17.5 }).success, false);
  assert.equal(productInputSchema.safeParse({ ...base, priceInr: 0 }).success, false);
  assert.equal(productInputSchema.safeParse({ ...base, priceInr: 20_000_000 }).success, false);
});

// Shapes follow Amazon.in product pages; the struck-out M.R.P. must never be read as the price.
const PAGE = `<div id="corePriceDisplay_desktop_feature_div">
  <span class="a-price a-text-price" data-a-strike="true"><span class="a-offscreen">₹2,995.00</span></span>
  <span class="a-price aok-align-center reinventPricePriceToPayMargin priceToPay"><span class="a-offscreen">₹1,799.00</span>
  <span aria-hidden="true"><span class="a-price-symbol">₹</span><span class="a-price-whole">1,799</span></span></span>
</div>`;

test('the selling price is read from the price-to-pay block', () => {
  assert.equal(extractInrPrice(PAGE), 1_799);
  assert.equal(extractInrPrice('<span class="priceToPay"><span class="a-offscreen"></span><span class="a-price-whole">12,499<span class="a-price-decimal">.</span></span></span>'), 12_499);
  assert.equal(extractInrPrice('<input type="hidden" id="twister-plus-price-data-price" value="649.0">'), 649);
  assert.equal(extractInrPrice('<span class="priceToPay"><span class="a-offscreen">&#8377;899.00</span></span>'), 899);
  assert.equal(extractInrPrice('<html>no price here</html>'), null);
});

test('the listing check reads the price from Amazon.in pages it already loads', async () => {
  const transport = (async () => new Response(PAGE, { status: 200 })) as typeof fetch;
  assert.deepEqual(await checkListing('https://www.amazon.in/dp/B0ABCDEF12?tag=x-21', transport), { status: 'ok', priceInr: 1_799 });
  // Dollar prices would land in the wrong band, so Amazon.com pages give none.
  assert.deepEqual(await checkListing('https://www.amazon.com/dp/B0ABCDEF12', transport), { status: 'ok', priceInr: null });
  const gone = (async () => new Response('', { status: 404 })) as typeof fetch;
  assert.deepEqual(await checkListing('https://www.amazon.in/dp/B0ABCDEF12', gone), { status: 'gone', priceInr: null });
});
