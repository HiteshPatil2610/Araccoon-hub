import { parseInr } from '../../shared/priceBands';

// Reads the selling price from an Amazon.in product page. A plain text scan, not an HTML parser:
// the daily listing check runs it on whole pages inside the Worker's small CPU budget.
// Only the "price to pay" block is trusted; the struck-out list price (M.R.P.) sits elsewhere.

const RUPEE = /&#8377;|&#x20b9;|&#x20B9;|₹/g;
const SCAN_LIMIT = 3_000_000;

function near(html: string, marker: string, span = 800): string | null {
  const at = html.indexOf(marker);
  return at < 0 ? null : html.slice(at, at + span);
}

export function extractInrPrice(page: string): number | null {
  const html = page.length > SCAN_LIMIT ? page.slice(0, SCAN_LIMIT) : page;
  const block = near(html, 'priceToPay') ?? near(html, 'apexPriceToPay');
  if (block) {
    const offscreen = block.match(/class="a-offscreen">\s*([^<]{1,40})</);
    const fromOffscreen = offscreen ? parseInr(offscreen[1]!.replace(RUPEE, '')) : null;
    if (fromOffscreen) return fromOffscreen;
    const whole = block.match(/class="a-price-whole">\s*([\d,]{1,12})/);
    const fromWhole = whole ? parseInr(whole[1]!) : null;
    if (fromWhole) return fromWhole;
  }
  const hidden = html.match(/id="twister-plus-price-data-price"[^>]{0,80}value="(\d{1,8}(?:\.\d{1,2})?)"/);
  if (hidden) return parseInr(hidden[1]!);
  return null;
}
