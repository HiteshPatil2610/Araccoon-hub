import { identifyProductUrl } from '../../shared/productImport';
import type { ListingStatus } from '../../shared/types';
import { extractInrPrice } from './amazonPrice';

// Checks whether a find's Amazon listing still exists, so the owner hub can flag removed ones.
// It only ever reports to the owner: nothing is unpublished automatically, and anything
// short of a clear answer is recorded as "unknown" rather than guessed.

/** Finds checked per run. Each is one request (plus at most two redirects), well inside the Worker subrequest limit. */
export const LINK_CHECK_BATCH = 10;
const MARKETPLACES = ['amazon.in', 'amazon.com'] as const;
const HEADERS = { Accept: 'text/html', 'Accept-Language': 'en-IN,en;q=0.8', 'User-Agent': 'AraccoonHub/0.1 (owner listing check)' };

/**
 * "gone" only when Amazon answers 404 for the exact product page; "ok" when the page
 * loads; "unknown" for everything else (short links, bot checks, errors, timeouts).
 */
export async function checkListing(affiliateUrl: string, transport: typeof fetch, retryTransient = false): Promise<{ status: ListingStatus; priceInr: number | null }> {
  const unknown = { status: 'unknown' as const, priceInr: null };
  // Only a validated marketplace and ASIN may decide the network target; the tagged affiliate URL is never requested.
  const identity = identifyProductUrl(affiliateUrl, MARKETPLACES);
  if (!identity) return unknown;
  let url = identity.canonicalUrl;
  try {
    const signal = AbortSignal.timeout(8_000);
    for (let hop = 0; hop < 3; hop++) {
      const res = await transport(url, { redirect: 'manual', headers: HEADERS, signal });
      if (res.status >= 200 && res.status < 300) {
        // The page is already on its way, so reading its price costs no extra request. Rupees only.
        if (identity.marketplace !== 'amazon.in') { await res.body?.cancel(); return { status: 'ok', priceInr: null }; }
        const priceInr = await res.text().then(extractInrPrice, () => null);
        return { status: 'ok', priceInr };
      }
      await res.body?.cancel();
      if (res.status >= 500 || res.status === 429) throw new Error('Listing provider unavailable');
      if (res.status === 404) return { status: 'gone', priceInr: null };
      if (![301, 302, 303, 307, 308].includes(res.status)) return unknown;
      const location = res.headers.get('location');
      const next = location ? identifyProductUrl(new URL(location, url).href, [identity.marketplace]) : null;
      // A redirect anywhere other than the same product (a search page, another item) says nothing certain.
      if (!next || next.asin !== identity.asin) return unknown;
      url = new URL(location!, url).href;
    }
  } catch {
    if (retryTransient) throw new Error('Listing check interrupted');
  }
  return unknown;
}
