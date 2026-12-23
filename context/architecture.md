# Architecture — Araccoon Hub

Updated 20 December 2026 (price and sentence search); earlier sections from 3 November and 3 October 2026.

## Traffic, usage and security

Public HTML can be reused for 15 seconds in a browser and 60 seconds at the edge. The Worker stores successful public product, collection and site text lists at the edge for 30 seconds. Product cache keys cover the default request and the first 20 storefront pages of 250 items. Filtered requests bypass this cache. A cache hit avoids the catalog database and Redis calls but still counts as a Worker request. Errors and private data stay out of the cache. Publishing changes can take up to the cache lifetime to reach readers.

Owner Hub → Usage requests `GET /api/admin/analytics/usage` on demand. It requires an owner session and allows six reads per minute per owner. Each Worker isolate keeps the completed numeric snapshot for up to five minutes. Missing and failed readings stay unavailable. No polling, new database tables or paid services are required. Thresholds are free-plan references. Provider dashboards determine actual usage, billing and reset times.

- Cloudinary credits use the existing server credentials. PostgreSQL reports the current database size, which excludes other databases and branches. Redis INFO can supply an approximate memory reading if supported.
- Cloudflare account estimates use `CF_USAGE_ACCOUNT_ID` and `CF_USAGE_TOKEN` with Account Analytics Read for the relevant account.
- Neon project compute and transfer require `NEON_USAGE_PROJECT_ID` and `NEON_USAGE_TOKEN` and depend on fields returned by the project API.
- Upstash monthly commands and storage require `UPSTASH_USAGE_DATABASE_ID` and `UPSTASH_USAGE_BASIC` (the developer API Basic credential, without the scheme). The Redis REST token is a separate credential. Never substitute lifetime command counts for monthly usage.

Use Wrangler secrets for credentials. Only connect appropriately scoped read-only access. If a provider requires a broad management key, leave that integration disconnected and follow its dashboard link. Never expose credentials through Vite, the browser, source control or logs.

Owner JSON requests require application/json. Private APIs reject cross-site and sibling-site fetches. Cloudinary signing uses SHA-256. The browser and Cloudflare negotiate TLS independently of application hashes. A hybrid TLS check on the public host covers that connection only.

## Discovery update, December 18

Display groups are derived in src/lib/discovery.ts. Existing stored categories, product titles, slugs and legacy filter URLs remain valid. The public search index is built in memory per catalog. Stash uses a shared membership map per immutable snapshot and one cross-tab storage listener. Comparison is shared across collections and personal lists, grouped by product type or matching category and spec keys. No database migration.

## Runtime

The Owner Hub sends the product's updatedAt as expectedUpdatedAt on edit. The Worker checks that version and guards the database update against changes during validation. Product edits and bulk mutations advance the timestamp by at least one millisecond. A conflict returns 409 and leaves the draft in the editor. Listing checks do not change the edit version.

- React 19, React Router, Vite 8, Tailwind 4; Bebas Neue and Archivo are bundled locally via @fontsource.
- Cloudflare Worker serves static assets and the Hono API, and renders the public pages (see below). PostgreSQL is reached through Hyperdrive. On a lost connection, GET /api/auth/state can open one fresh client to retry only its setup and profile reads. Session updates, rate limits and transactions are never replayed by this handler. The owner bundle and Recharts load on owner routes.
- `src/lib/api.ts` is the HTTP boundary; shared types and Zod schemas live in `shared/`. The server remains authoritative for validation and authorization.
- `src/pages/Storefront.tsx` is the home page; `Browse.tsx`, `Rooms.tsx`, `Setups.tsx`, `Finder.tsx` and `Find.tsx` are the browsing pages. `src/lib/useCatalog.ts` holds one catalog for all of them. `src/components/ProductCard.tsx` is the catalog card; `ProductImage.tsx` provides stable image fallbacks.
- `src/admin/` contains password and passkey sign-in, products/editor, reporting, overview, account/security and audit activity. Existing draft, archive, duplication, bulk operations, account invitations and conversion recording remain supported.
- `Dialog.tsx` and `useDialog.ts` provide labelled modals, initial focus, keyboard containment, inert background, Escape, scroll lock and focus return. Pending writes disable dismissal. Confirmations initially focus Cancel.

## Storage model

| Data | Source of truth | Notes |
| --- | --- | --- |
| Products, affiliate links | Postgres `products` | Edited in the owner hub; visitors get `toPublic` fields only (including the optional `pick_note`, migration 7, and the product facts `brand`, `product_type`, `tier` and `specs`, migration 10). `price_inr` and `price_checked_at` (migration 12) are owner-only; visitors get only the derived `priceBand` |
| Clicks, conversions | Postgres `clicks`, `conversions` | Product snapshot kept; 90-day click retention (daily cron) |
| Owners, passwords, passkeys, sessions, recovery codes, invites, audit log | Postgres | Passwords (migration 6), session and recovery secrets stored only as hashes |
| Collections | Postgres `collections`, `collection_products` (migration 8) | Slug is set from the title at creation and never changes; finds are ordered by `position`; deleting a product removes it from its collections |
| Short storefront copy | Postgres `site_text` (migration 5) | Key/value; a missing row means the default in `shared/siteText.ts` |
| Articles | `content/articles/*.md` in git | Compiled to `shared/generated/articles.ts` (gitignored) by `scripts/articles.ts` |
| Product images | Cloudinary | Signed direct uploads into one folder |
| Mascot art, share image | `public/` | Static assets |

## Public pages (Worker-rendered)

`run_worker_first` in `wrangler.jsonc` sends `/`, `/articles`, `/articles/*`, `/find/*`, `/collections/*`, `/robots.txt` and `/sitemap.xml` to the Worker (`worker/routes/pages.ts`). It reads the built `index.html` through the `ASSETS` binding and fills in the title, description, canonical URL, Open Graph/Twitter tags, JSON-LD, a `<noscript>` text version, and a `<script type="application/json" id="rh-initial">` payload (site text plus the products the page shows). The React app reads that payload (`src/lib/initialData.ts`), so catalogs up to 200 finds render without a catalog request. Larger catalogs and later in-app navigation use the API. In production the rendered HTML is cached in `caches.default` for 60 seconds; a database error still renders the page with defaults, uncached. The home page also carries a `<link rel="preload">` for the hero mascot image (`PageMeta.preloadImage`), and `index.html` preloads the two first-screen fonts, so they start downloading before the scripts run. Outside production, pages are `noindex` and `robots.txt` disallows everything. The site origin is `PASSKEY_ORIGIN` in production and the request origin elsewhere.

HTML responses get the page security headers from `worker/lib/pageHeaders.ts` (identical to `public/_headers`, enforced by a unit test); API responses keep the locked-down API CSP. Local development omits the page CSP because Vite's hot-reload preamble is an inline script.

## Branch previews

Cloudflare Workers Builds uses the Wrangler previews block. With ENVIRONMENT set to preview the Worker serves public assets and an empty catalog. It skips scheduled jobs and rejects writes, redirects and private APIs before opening any database connection. Production configuration is unchanged.

## Catalog pagination

Both product list endpoints accept one-based `page` and `pageSize` (1–1,000, default 1,000) and return arrays. The client requests 250 products per batch until a short page arrives, then filters and sorts the complete list. The catalog order ends with the UUID to break ties. The storefront and owner views render 24 and 50 rows per page respectively. Shared links use a published UUID range lookup beyond the embedded set. The sitemap reads only the fields it needs. Article pages query the referenced IDs directly.

## Shelves, rooms and setups (23 December 2026)

Nothing here is stored: it is all derived from fields the owner already has.

- `shared/shelves.ts`: `typeOf` takes the owner's product type (or an alias), else reads the title, else recognises a mouse or monitor by its facts. The type gives exactly one shelf and any number of rooms; an unknown type goes to "Odd finds", shown only while it has something. `tagsOf`, `factsOf` and `sizeOf` read only what a find says about itself. `displayProduct` fills in the type from the original title, because the short display title may no longer say what the thing is.
- `shared/setups.ts`: nine setups, each with six or seven places that accept certain types. `fillSetup` puts a real find in each place; empty places stay part of the drawing and are listed as "still digging". `readySetups` hides a setup with fewer than three finds.
- `src/lib/roomArt.ts`: original drawings built from constants only, so its markup never contains catalog text. That is what makes inserting it as HTML safe.
- `src/lib/finder.ts`: pure question logic. No answer leads to an empty box (tested over every route).
- A visitor's swaps live in `localStorage` (`araccoon_setups`), validated on read.
- `/browse`, `/finder`, `/rooms`, `/rooms/<room>`, `/setups` and `/setups/<id>` are Worker-rendered with the embedded catalog (`browsingPage` in `worker/routes/pages.ts`, `run_worker_first`). Rooms and setups without enough finds are `noindex` and left out of the sitemap.

## Shareable finds

Each published find has an address `/find/<title-slug>-<first 8 id characters>` (`shared/finds.ts`). Only the id part identifies it, so links survive title edits; the canonical link always names the current address. The Worker renders it with the embedded catalog and the find's title, description (the pick note, else its description), image as the share image, and a noscript block whose Amazon link is the tracked `/r/:id`. An unknown, draft or archived find returns 404 with `noindex`, and the app says the find is gone. In the app it is its own route (`src/pages/Find.tsx`): new pages open at the top and Back restores the scroll and filters (`ScrollRestoration`). Links carry the page they came from in the navigation state, so outbound clicks keep their source. The sitemap lists published finds when the database answers.

## Listing check

`worker/lib/linkCheck.ts` asks Amazon whether a find's listing still exists. It requests only the clean product page built from a validated marketplace and ASIN (never the tagged affiliate URL, so no click is attributed), follows at most two redirects and only to the same product, and records `ok` (page loads), `gone` (HTTP 404) or `unknown` (short links, bot checks, errors, timeouts, redirects elsewhere) in `products.link_status` / `link_checked_at` (migration 9). It runs after the daily maintenance for the 10 published finds checked longest ago, and on demand from `POST /api/admin/products/check-links` (owner, 6 runs an hour, audited). Changing a product's Amazon link clears the result. The result is owner-only (`Product.listing`), shown as a chip in Products and a banner on the Overview; nothing is unpublished automatically. When an Amazon.in page loads (`ok`), the check also reads its selling price from the page it already has (`worker/lib/amazonPrice.ts`) and stores it with the time; a page without a readable price keeps the last known one.

## Price and sentence search

The owner-only `priceInr` (whole rupees, `productInputSchema`, migration 12) comes from the Amazon import (`details.price`, Amazon.in pages only, applied to an empty field), from the owner, or from the listing check. `worker/lib/amazonPrice.ts` is a plain text scan rather than an HTML parser, so the daily check stays inside the Worker CPU budget. It trusts only the "price to pay" block (the struck-out M.R.P. is ignored), with the twister hidden price input as a fallback. Amazon.com pages give no price, because dollar figures would land in the wrong band. `price_checked_at` is set when a price is first saved or changed, not when a full form save resends the same figure. The editor omits an unchanged price on PATCH so a concurrent listing refresh survives an unrelated edit. A duplicate starts without a price. `shared/priceBands.ts` holds the bands (upper limits inclusive), `bandWithin` (a band matches a limit only when all of it fits, so "under ₹1,500" never includes the ₹1,000–2,000 band), `TIER_PRICE_RULES` and `suggestTier` (per product type: where budget ends and premium starts) and `priceIsStale` (30 days). The editor shows the band visitors' search will see, the fetched price, the last-checked date, and "Use the suggestion: <tier>"; it never sets the tier by itself. Visitors receive `priceBand`, never the figure, and no band is displayed on cards.

The storefront search box reads the query as a sentence in the browser (`src/lib/querySearch.ts`; vocabulary in `src/lib/searchVocab.ts`). `parseQuery` recognises prices ("under 2k", "₹1,500", "between 2k and 5k", "5k+", "in 2k budget"; a bare "4k" or "in 4k" is not a price), product types (synonyms plus every product type in the catalog, longest phrase first), named brands and aliases, "good brand" (`STRONG_BRANDS` per product type; a brand can be strong for one type and not another), and tier words (cheap, value for money, premium), which rank but never filter. Compact operators and ranges such as `<2k` and `from 1k to 2k` use the same inclusive bands. Unstructured words must all occur in the public search index, which includes specification names and values. `matchFinds` excludes finds without a band from price searches and counts them, so the page can say so. A find without a product type can still match a type on its title. Understood parts appear as chips that remove their own words from the query, so the address still carries only `?q=`. When nothing matches, the empty state offers to drop one part, with the count each would give. Matching runs locally. The public query is part of the URL and may travel with page requests or shared links.

The Owner Hub product list builds a separate, owner-only index in memory, including affiliate URLs for ASIN lookup. The status and review filters are linkable. Owner search text stays in component state. Review counts follow the status and text filters, and review categories can overlap.

Spelling (`src/lib/spellSuggest.ts`): `buildDictionary` collects product-type names and multi-word synonyms (single-word synonyms such as plurals and slang are left out, because they only crowd the list), brand names, common search words, and the catalog's own words. `suggest` offers completions of the word under the caret first, then corrections by optimal-string-alignment distance: same first letter, at most one slip up to four letters and two beyond, compared both whole and against the same length of the entry. A known word gets only completions. Numbers ("2k") are never spelled. Separately, `parseQuery` reads a misspelt single word as the nearest product type or brand (`nearest`), cautiously: four letters or more, same first letter, one slip up to five letters and two beyond, never a filler word or a word that appears in the catalog. It reports each case in `corrections`, which the page shows as "Read “mosue” as Mouse."

## Product facts

Each find can carry four optional facts (`shared/productFacts.ts`, migration 10): `brand` (60 characters), `productType` (40, narrower than the category, e.g. "Mouse"), `tier` (`budget`, `value` or `premium`: the owner's judgement, never a price) and `specs` (a `jsonb` array of at most 24 `{ name, value }` rows, 60 and 200 characters, each name used once). They are part of `productInputSchema`, public (`PublicProduct`), copied on duplicate and searched by the owner's product search (brand and type). Spec names are compared through `specKey` (case, spacing and punctuation ignored), so "Max DPI" and "max-dpi" are the same row; this is the key the planned compare and alternatives features will match on. `SPEC_TEMPLATES` lists the usual row names for common product types and `mergeSpecs` adds rows without changing or repeating existing ones; the editor uses both ("Add the usual rows for Mouse", "Add n fetched specs" from the Amazon import's specification table, which is never added unasked). The product type is free text, with the template names offered as suggestions. `worker/repo/products.ts` sends `specs` as JSON text because node-postgres would otherwise send a JavaScript array as a Postgres array. The API keys an error inside a spec row by its path (`specs.0.value`); the editor shows it under the specs field. The storefront filters by tier in the browser (`?tier=`), and collection pages compare finds by them (below).

## Compare (collection pages)

The owner groups finds to compare by putting them in a collection (e.g. "Mice"); there is no separate compare setting. `CompareFinds` (`src/components/CompareFinds.tsx`, rendered by `src/pages/Collection.tsx` between the header and the cards) appears when at least two of the collection's finds have specs. The visitor picks up to four (`MAX_COMPARE`); the choice lives in the address as `?compare=<8-character id prefixes joined by dots>` (the same short ids as `/find/` and shared stash lists; `replace` navigation, scroll kept), so it survives a reload and can be shared. `src/lib/compare.ts` is pure: `parseCompare` keeps the address's order and drops unknown, repeated, malformed and spec-less finds; `compareRows` returns Brand and Tier (only when some find has one), then one row per spec name across the picked finds, matched through `specKey`, with rows every find fills first; a row `differs` when the values are not all equal (case and outer spaces ignored, a missing value counts). Everything is computed in the browser from the collection the page already has; no API, no storage, nothing reported. The Worker serves the same page for any `?compare=` value (the query is not part of the rendered content).

## Visitor extras

- Scout (`src/components/Scout.tsx`) shares the storefront's search, filters, results and hero clock. The command parser runs in the browser. The existing query parameter stores the search term. Position, pause, nickname and outfit stay in local storage. The pet profile is validated on read and is never added to searches or analytics. Canvas drawing and pointer handling live in `src/lib/scoutArt.ts` and `src/lib/scoutMotion.ts`.

- **Surprise me** (`pickSurprise` in `src/lib/catalog.ts`): a random find from the filtered list (or the whole catalog when the filters match nothing), never the open one and none twice until all were shown; it opens the find's `/find/` address with `surprise` in the navigation state.
- **More finds** (`relatedFinds` in `src/lib/catalog.ts`): shown on a find's page when no setup offers better partners.
- **Stash lists** (`src/lib/stash.ts`, `src/components/ListPicker.tsx`, `src/pages/Stash.tsx`): named lists of saved find ids in `localStorage` (`araccoon_lists`: `{ lists: [{ id, name, ids }], last }`; at most 20 lists of 100 finds, names plain text up to 60 characters with control and direction-override characters removed, all validated on read). A find can be in several lists; `last` is the list used most recently and receives one-tap saves. The older single stash (`araccoon_stash`) seeds the first list, "Your stash", and is removed at the first change; the keys of the removed return-visit features (`araccoon_last_visit`, `araccoon_recent`) are deleted on first read. Shared between components through `useSyncExternalStore` and between tabs through the `storage` event; `onFindSaved` tells listeners (the nav's stash button) when this tab adds a find to a list (`addedFind`). Deleting a list can be undone from the toast for 8 seconds (`restoreList`: back at its old position, with a unique name; when it was the only list, the empty default that replaced it gives way unless something was saved there meanwhile). Nothing is sent to the server. Entering and leaving `/stash` through in-app links plays the box-flaps transition (`src/lib/stashFlaps.ts`, `src/lib/useStashFlaps.ts`: a document-level click listener in capture phase prevents React Router's own navigation, covers the screen, calls `navigate` and waits for it). `/stash` and `/stash/shared` are client routes served by the static app shell (not Worker-rendered, so link previews show the site's general card and no visitor-written text), `noindex`, and disallowed in the production `robots.txt`.
- **Shared lists** (`src/lib/stashShare.ts`): the link carries the list: `/stash/shared?name=<name>&finds=<8-character id prefixes joined by dots>` (the same short ids as `/find/` addresses, at most 100). It is a snapshot: later edits to the sender's list are not shared. The page matches the prefixes against the published catalog, keeps the sender's order, counts unknown ones, and "Save a copy" creates a list with that name in the recipient's browser. Outbound clicks from these pages are tracked as `stash`/`stash_card` and `shared_list`/`shared_list_card`.
- **Find of the day** (`findOfTheDay`, `siteDay` in `src/lib/catalog.ts`): the day is taken in Asia/Kolkata so every visitor shares it; finds with an image are put in a fixed order by an FNV-1a hash of their id and take turns by day number, so none repeats until all have had a day (adding or removing finds reshuffles the cycle). Computed in the browser; no server state.
- **Journal feed**: `GET /articles/feed.xml` (RSS 2.0, published articles, summaries only), advertised with a `<link rel="alternate">` on journal pages (`PageMeta.feedUrl`).

## Collections

A collection is a titled, ordered list of products (`shared/collections.ts`, `worker/repo/collections.ts`, `worker/routes/collections.ts`). Visitors only ever see a collection that is published **and** has at least one published find; drafts, empty lists and unpublished finds inside a list are filtered in SQL, and responses use `toPublic` like the catalog. `GET /api/collections` lists summaries (title, count, first find's image); `GET /api/collections/:slug` returns one with its finds. Owner routes under `/api/admin/collections` (list, create, patch, delete) are validated with the shared schema, rate-limited and audited; a list naming an unknown product is refused and nothing is written. The Worker renders `/collections/<slug>` with the collection embedded (`InitialData.collection`), its description and first image for link previews, and 404 + `noindex` when it is not visible. The home and find pages embed the summaries (`InitialData.collections`); the storefront shows them as links above the catalog search and hides the block when there are none or they cannot be loaded. Owner hub page: `src/admin/Collections.tsx`.

## Content editing

- Site text: `GET /api/site-text` (public), `GET`/`PUT /api/admin/site-text` (owner, validated, audited; `null` resets a field). Owner hub page `src/admin/SiteText.tsx`, grouped into Announcement, Home page, Footer and Search results; storefront reads it through `useSiteText()`. Fields are defined in `shared/siteText.ts`: the four hero taglines, hero introduction, empty-catalog heading, footer line, search title and description are required (empty is refused; reset restores the default). The announcement and its link are optional (empty hides the bottom banner, `Announcement` in `SiteChrome.tsx`); the link must be a site path or an `https://` address. Rows for removed keys are ignored.
- Articles: Markdown with strict front matter. The compiler escapes raw HTML, requires alt text, rejects `#` headings and direct Amazon links; products are referenced by id and rendered as cards with tracked links (`utm_source=article`). Drafts compile only in dev. It runs before build, typecheck and test, and live in dev through a Vite plugin.

## Invariants

- Visitors never receive affiliate URLs; every outbound click goes through `/api/track` or `/r/:id`.
- Embedded JSON and HTML are escaped (`serializeInitialData`, `escapeHtml`); articles never contain raw HTML.
- The server validates and authorizes everything; client checks are only for feedback.
- Pages must render (with defaults) when the database is down.

## Security boundaries retained

Owner authentication offers email + password and passkeys side by side, with server-side HttpOnly cookie sessions and one-time recovery codes; no browser JWT storage. Passwords are optional per owner, at least 12 characters, and stored only as PBKDF2-SHA256 (100 000 iterations, the Workers maximum) over an HMAC of the password with `RECOVERY_CODE_PEPPER`, with a random salt per password (`worker/lib/password.ts`). Password sign-in requires Turnstile, is rate-limited per IP and per account, and gives the same error and work for unknown emails. Changing a password needs the current one and revokes other sessions. First-owner setup (`OWNER_SETUP_TOKEN`) can create the account with a password or a passkey and closes once any owner has either. Recovery sessions are limited to enrolling a replacement passkey or setting a new password. An owner can remove their last passkey only if they have a password, and their password only if they have a passkey. `npm run owner:password -- --target=dev|prod` resets a password directly in the database when locked out. The development-only token sign-in is shown on the sign-in page with instructions only when `ENVIRONMENT=development` and `DEV_LOGIN_TOKEN` are set. Origin checks, bot checks, rate limits, server validation and trusted Amazon destination policy remain enforced independently of UI controls.

Images use signed direct Cloudinary uploads and the existing server/preset restrictions. Client guidance and preflight checks retain the 8 MB limit and JPG/PNG/WEBP/GIF formats. Upload byte progress is real XHR progress, not elapsed-time estimates. No upload security mechanism was removed.

Outbound actions reserve a tab synchronously, request tracking with a shared click key, and fall back to `/r/:id` after the existing 4-second tracking timeout/error. Server deduplication and owner test-click exclusion remain intact. Visitor-facing data does not expose stored affiliate URLs.

## Reporting contracts

Migration 11 saves the original product ID as the foreign key is cleared on deletion. Reports use that ID for grouping and keep the live product reference nullable. Earlier deletions can only be grouped by stored title. Apply this migration before deploying the updated analytics query.

Reports support 7/30/90-day UI selections backed by server queries, calendar dates in the configured timezone, previous-period comparisons, recorded conversion events and daily anonymous identities. `generatedAt` is report construction time. The response now includes the existing configured `retentionDays`; it adds no new data collection.

The recent table is the latest 50 retained clicks across history, independent of report selection. Conversion management loads the latest 200 records. The dashboard and CSV use the reporting timezone from local midnight through the start of the next day, excluding that end boundary. The client passes the report's final date as through to keep exports consistent across midnight. CSV keeps UTC timestamps, spreadsheet formula protection and the 50,000-row cap. Manual conversions accept either a reportDay at local noon in the configured timezone or an explicit occurredAt timestamp. Omitting both records the current instant.

## Verification tooling

`npm run build` and `npm run dev` use Vite's runner config loader because bundling native Tailwind dependencies failed on Windows with the default loader. `npm test` uses an isolated disposable PostgreSQL cluster and never loads application secrets. `scripts/ui-fixture-preview.mjs` serves built assets and isolated QA responses on loopback port 5174; it has no database or external upload/tracking integration and is not deployed.
