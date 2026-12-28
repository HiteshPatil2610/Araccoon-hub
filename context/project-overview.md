# Project overview — Araccoon Hub

Updated 27 December 2026.

## What it is

Raccoon Hub ("Desk gear, everyday tech and useful home finds") is a curated Amazon affiliate storefront. Visitors browse hand-picked products and open them on Amazon in a new tab; the site earns through the Amazon Associates program. A private owner hub manages the catalog, the site's short copy, analytics and account security. The raccoon mascot and the Cine Daily look (near-black, white, one crimson) are the brand.

The owner chose to keep the GitHub repository public on 27 December 2026. Assume every committed source file, test, feature description and design note can be read by automated clients. Reuse of newly covered owner-authored code and artwork requires prior written permission under LICENSE and LICENSE-ART.md. Earlier grants remain in effect under their original terms. Keep private production files and credentials outside Git.

## Goals

- A fast, distinctive storefront that makes finds easy to browse and open on Amazon.
- Honest affiliate behaviour: every outbound click is tracked, tagged and disclosed; no fake prices, ratings, stock or urgency.
- An owner hub one person can run without a CMS or paid editor.
- Secure by default (hashed passwords or passkeys, strict CSP, rate limits) and free-tier friendly to host.
- Search-engine and link-preview friendly public pages.

## Users

- **Visitors**: anonymous, no accounts. They browse, search, filter, open and share finds, read articles and go to Amazon.
- **Staff** sign in with a password or passkey. Admins manage the site, staff and reports. Editors manage content. Viewers read the analytics dashboard.
- **Writers**: anyone with repo access who adds Markdown articles in `content/articles/`.

## Features in scope

Raccoon is a draggable pixel raccoon on the public storefront. Its search panel uses the catalog sentence parser, filters, spelling corrections and suggestions for broadening a search. Visitors can choose a local nickname and one of six outfits with its own replayable action, pause movement or continue using the regular catalog search.

| Area | Features |
| --- | --- |
| Home (`/`) | Hero, then sections the owner orders or hides: search and shelves, setups, collections, one kind at each tier, finder start, latest articles |
| Browse (`/browse`) | Every find by shelf, with sentence search (product type, a price limit, named brands, "good brand", cheap/premium wording; understood parts shown as removable chips), filters for room, kind, level and tags, sort, grid or list |
| Setups and rooms (`/setups`, `/rooms`) | Owner-made setups: a photo with points on its finds, a list beside it, save them all. Rooms gather their setups and every find that suits them |
| Finder (`/finder`) | Up to four questions; answers live in the address |
| Journal (`/articles`, `/articles/<slug>`) | Markdown articles with cover image, reading time, and cards for listed products |
| Outbound links | `/r/:id` redirect and `/api/track` beacon; Associates tag rules; trusted Amazon hosts only |
| Owner hub (`/admin`) | Email + password or passkey sign-in, recovery codes, invites; Products (create, import from an Amazon link, edit, bulk, duplicate, images, and optional brand, product type, tier, comparable specs and Amazon price, with a tier suggested from the price per product type), search by ASIN or specs and review missing details, missing or stale prices, and listing health; Collections (create, order finds, publish); listing check (daily and on demand: flags finds whose Amazon listing returns "not found"); Site text; Analytics, CSV export, conversions; Activity log; Account and sessions |
| Discovery extras | "Surprise me" random find with the mascot; the raccoon's find of the day; "Your stash": named lists of saved finds, a find in several lists, each list shareable as a link (browser only, `/stash`, `/stash/shared`); journal RSS feed (`/articles/feed.xml`) |
| Collections (`/collections/<slug>`) | Owner-made themed lists of finds, each with its own page, linked from the storefront above the catalog and listed in the sitemap. A collection is also the group visitors compare within: its page has a Compare section (pick two to four finds, see brand, tier and specs side by side) when at least two of its finds have specs |
| Finds (`/find/<slug>`) | A page per find: facts, the owner's optional "Why we picked it" note, details, level comparison, size, rooms it fits, questions and related finds; Share button (device share sheet or copy link); Worker-rendered title, description and the find's image for link previews; listed in the sitemap |
| Search and sharing | Worker-rendered titles, descriptions, canonical links, Open Graph/Twitter tags, JSON-LD, `robots.txt`, `sitemap.xml`, share image |

## Out of scope (deliberately)

- Cart, checkout, payments, prices, discounts, stock, visitor accounts, server-side wishlists or lists that sync between devices, newsletters, testimonials. (Since 10 November 2026 visitors can save finds to a "stash" kept only in their own browser: no account, nothing stored or reported on the server. Since 12 November 2026 the stash holds named lists that can be shared as links; the link itself carries the list, so a list lives on one device.)
- Live Amazon ratings, and showing any price (ratings and review counts are owner-supplied and not shown publicly). The tier on a find (since 14 November 2026) is the owner's judgement of where it sits. Since 20 December 2026 (owner's decision) a find can carry its Amazon.in price, read when the product is imported and refreshed by the daily listing check. The price stays owner-only: it suggests the tier, and visitors' search gets only its band (under ₹1,000, ₹1,000–2,000, ₹2,000–5,000, ₹5,000–10,000, over ₹10,000) so "under 2k" can be answered. No rupee figure is shown. The owner is to confirm this use against the current Amazon Associates Operating Agreement.
- A CMS such as WordPress (evaluated and declined in November 2026: the owner hub plus Markdown articles cover the need).
- (Changed 23 December 2026 at the owner's request: finds now have their own pages at `/find/<title>-<id>`, replacing Quick View. Prices, stock and buying stay on Amazon.)

## Planned next (agreed with the owner, 14 November 2026)

Built on the product facts (brand, product type, tier, specs) added on 14 November 2026. Done the same day: comparing finds side by side, inside a collection (the owner's decision: a collection such as "Mice" is the group to compare, not the product type). Still to do, in this order: links to stores other than Amazon (one find, several store links), and "alternatives" (a cheaper, branded or step-up find) with a visitor request box. Price bands were decided on 20 December 2026 (search only, see Out of scope). Also agreed then: an aggregated record of searches that found nothing, for the owner's Analytics (no visitor identity, 90-day retention; not built yet). Open decision: how to earn from other stores (an affiliate network, or plain links). Update this file when each one is built.

## Hosting and services

Resend is used only for explicitly triggered staff invitation and account security previews with disposable accounts. The production invitation link and recovery flows remain unchanged. No marketing, inbound mail or delivery to real staff is enabled.

Cloudflare Workers (static React assets + Hono API), Neon Postgres via Hyperdrive, Cloudinary (product images), Upstash Redis (rate limits and short-lived public catalog caching), Cloudflare Turnstile (bot checks). A private SQLite-backed Durable Object handles password work on Workers Free. The v3 checkout also targets Cloudflare Queues for listing checks and image cleanup, Analytics Engine for latency and private R2 for encrypted database snapshots. See [operations](../docs/reliability.md) for provisioning and recovery.

## Status

The current v3 work is locally verified. Public repository visibility and a deployed storefront do not establish which v3 changes are live. The application records affiliate clicks and conversions. Amazon handles purchases.

Live at https://araccoon-hub.raccoon-26-io-2oo5.workers.dev/ (Cloudflare Workers; the address answered with HTTP 200 on 14 November 2026). See [progress-tracker.md](progress-tracker.md).
