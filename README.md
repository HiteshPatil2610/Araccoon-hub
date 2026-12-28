<div align="center">

<a href="https://araccoon-hub.raccoon-26-io-2oo5.workers.dev/">
  <img src="public/brand/icon.svg" alt="Raccoon Hub eyes" width="96" height="96">
</a>

# RACCOON HUB

**We dig. You find.**

Hand-picked desk gear, everyday tech and useful home finds.

**Find it. Stash it. Shop it.**

[![Live site](https://img.shields.io/badge/LIVE_SITE-browse_finds-C8202F?style=for-the-badge&labelColor=0A0A0A)](https://araccoon-hub.raccoon-26-io-2oo5.workers.dev/)
[![CI](https://img.shields.io/github/actions/workflow/status/HiteshPatil2610/Araccoon-hub/ci.yml?branch=main&style=for-the-badge&label=CI&labelColor=0A0A0A&color=E8394A)](https://github.com/HiteshPatil2610/Araccoon-hub/actions/workflows/ci.yml)
[![Version](https://img.shields.io/badge/VERSION-0.1.0-FFFFFF?style=for-the-badge&labelColor=0A0A0A)](CHANGELOG.md)
[![License](https://img.shields.io/badge/REUSE-written_permission-B51A29?style=for-the-badge&labelColor=0A0A0A)](LICENSE)

<a href="https://araccoon-hub.raccoon-26-io-2oo5.workers.dev/">
  <img src="public/og-image.jpg" alt="Raccoon Hub: the raccoon mascot beside the RACCOON HUB wordmark on a near-black background" width="100%">
</a>

[Product search](#product-search) ·
[Owner Hub](#owner-hub) ·
[Quick start](#-quick-start) ·
[Local development](#-local-development) ·
[Editing content](#-editing-content) ·
[Pages and search](#-pages-search-and-sharing) ·
[Deployment](#-first-deployment) ·
[Security](#-security-design) ·
[Layout](#-project-layout) ·
[Contributing](#-contributing-and-security) ·
[License](#-license)

</div>

---

## ◉◉ Less searching. More finding.

Raccoon Hub is a curated Amazon affiliate storefront. Start with what you need, compare a few picks, then keep the ones worth coming back to.

| Find it | Stash it | Shop it |
| --- | --- | --- |
| Search in your own words, or browse by shelf, room or themed setup. | Save finds to named lists in your browser and share a shortlist. | Compare specs, open a find's page and check the current price on Amazon. |

### Product search

Try **“wireless mouse under 2k”**. Remove the budget chip to widen the search while keeping the other words.

| Try typing | What the catalog checks |
| --- | --- |
| `bluetooth mouse` | Product type plus text, including specification names and values |
| `headphones from 2k to 5k` | Headphones in price bands that fit entirely within the range |
| `mouse <2k good brand` | Budget and the curated brand list for mice |
| `budget keyboard` | Budget picks first, with other matching keyboards still included |

The browser searches the public catalog. Exact prices stay in the Owner Hub. Products without a price band are left out of budget-limit searches. Results depend on the current catalog.

### Owner Hub

In **Products**, search by title, brand, spec or Amazon ASIN. Choose **Live**, **Drafts** or **Archived**, then use **Review** to find missing brands or types, missing or stale prices, and listings that need a check. Counts follow your search and status. **Clear filters** returns to the full list.

The private hub also manages collections, site copy, analytics and account security.

> [!IMPORTANT]
> **Reuse requires written permission.** Read the [software terms](LICENSE) and the [artwork policy](LICENSE-ART.md) before using any project material. They keep earlier grants and third-party rights in place.

### Cine Daily brand identity

| | |
|---|---|
| **Palette** | ![](https://img.shields.io/badge/-%230A0A0A-0A0A0A?style=flat-square) near-black · ![](https://img.shields.io/badge/-%23FFFFFF-FFFFFF?style=flat-square) white · ![](https://img.shields.io/badge/-%23C8202F-C8202F?style=flat-square) signature crimson |
| **Type** | **Bebas Neue** for display, **Archivo** for text |
| **Logo** | The two O’s in RACCOON form the eyes. The app icon uses a crimson gradient (`#E8394A` → `#B51A29` → `#650A13`) |
| **Motion** | The hero eyes blink, settle into the wordmark and follow the pointer. Reduced motion shows the finished hero immediately. |
| **Themes** | Light and dark, chosen by the visitor |

The full design rules are in [`context/ui-context.md`](context/ui-context.md) and the published icons are in [`public/brand/`](public/brand/).

### The stack

| Part | Technology |
| --- | --- |
| Website and API | Cloudflare Workers with static React assets and a Hono API |
| Database | Neon Postgres via Cloudflare Hyperdrive |
| Product images | Cloudinary with signed uploads through the Worker |
| Catalog caching, rate limits and bot checks | Upstash Redis and Cloudflare Turnstile |
| Owner sign-in | Email and password or WebAuthn passkeys, with one-time recovery codes |

React 19 · TypeScript · Tailwind CSS 4 · Vite · Hono · zod · Motion · Recharts

---

## ▶ Quick start

> [!NOTE]
> These instructions are for contributors with written permission to work on this project.

No accounts or API keys needed. You need **Node 24+** and **PostgreSQL** (its `bin` folder on `PATH`, or `PG_BIN` set).

```bash
git clone https://github.com/<your-username>/Araccoon-hub.git
cd Araccoon-hub
npm install
cp .env.example .env
echo "ENVIRONMENT=development" > .env.local
npm run db:local
npm run db:migrate -- --target=dev
npm run db:seed
npm run dev
```

Open **http://localhost:5173**. Before a pull request, run `npm run typecheck`, `npm test` and `npm run build`. New here? Look for issues labelled [good first issue](https://github.com/HiteshPatil2610/Araccoon-hub/labels/good%20first%20issue).

## ▶ Local development

No paid accounts are needed: copy `.env.example` to `.env`, leave the service keys empty and use the local database.

```bash
npm install
npm run db:local                      # start a local Postgres in .localdb/ (skip if DATABASE_URL_DEV is set)
npm run db:migrate -- --target=dev
npm run db:seed                       # sample products and collections (dev databases only)
npm run dev                           # http://localhost:5173
```

- Secrets live in `.env` (see `.env.example`); local overrides go in `.env.local` (both gitignored).
- `.env.local` should contain `ENVIRONMENT=development`. Optionally add `DEV_LOGIN_TOKEN=<random>` to get a development-only sign-in box on `/admin/login`. The server refuses it unless `ENVIRONMENT=development` (production ignores the token, and a test checks this).
- **Owner Hub:** `http://localhost:5173/admin`. Sign in with email + password or a passkey (passkeys work on `localhost` in modern browsers). With `DEV_LOGIN_TOKEN` set, the sign-in page also shows a **Developer sign-in** box: paste that token to get in, then set a password under **Account**.
- **Locked out?** `npm run owner:password -- --target=dev` (or `--target=prod`) sets a new password at a hidden prompt and signs out every session.

### Commands

| Command | What it does |
|---|---|
| `npm run dev` | Vite + the Worker in the real `workerd` runtime, pointed at the dev database |
| `npm run typecheck` | Strict TypeScript for client, Worker and tests |
| `npm test` | Unit and integration tests against a throwaway Postgres cluster (never `.env`); visibly skips integration suites if PostgreSQL is unavailable |
| `npm run test:email` | Rehearse a staff invite and recovery-code regeneration in disposable PostgreSQL. Prints simulator payloads without sending. See [email testing](docs/reliability.md#email-testing). |
| `npm run test:security` | Full suite including adversarial security tests; fails if PostgreSQL integration tests cannot run |
| `npm run test:password-runtime` | Build and exercise password setup, login, rotation and legacy upgrades through local Wrangler, the Durable Object and disposable Postgres |
| `npm run test:responsive` | Build, then test the storefront and Owner Hub at six viewport sizes, and shelves, rooms, setups and the finder on desktop and phone. Needs PostgreSQL and Chrome (or `CHROME_CHANNEL=msedge`). Uses only disposable test data |
| `npm run check:publication` | Check Git's index for private paths and common credential patterns |
| `npm run check:assets` | Check public assets and browser output after building |
| `npm run build` | Type-check, build for production and check browser output |
| `npm run db:migrate -- --target=dev\|prod` | Apply versioned migrations. On configured Windows machines, `LOCAL_RECOVERY_CHECK=1` requires a successful private backup drill before production migration. |
| `npm run articles` | Compile `content/articles/*.md` (also runs before build, typecheck and test, and during dev) |
| `npm run deploy` | Type-check, database tests, build, publish and verify with [automatic rollback](docs/reliability.md) |

<details>
<summary><b>UI verification preview (QA fixtures)</b></summary>

<br>

`npm run build` uses Vite's runner config loader to avoid native plugin bundling issues on Windows. After building, `node scripts/ui-fixture-preview.mjs` serves **isolated QA fixtures** at `http://127.0.0.1:5174`. This test server has no database, does not upload to Cloudinary, and deliberately fails product writes. Its product labels and zero activity are test data, never real catalog or business records. It is not part of the Worker deployment. See the [progress tracker](context/progress-tracker.md) for screenshot coverage and remaining manual checks.

</details>

---

## ✎ Editing content

| What | Where | How it reaches the site |
|---|---|---|
| Products | Owner Hub → **Products** | Database; live within a minute |
| Setups (room photos with their finds) | Owner Hub → **Setups** | Database; live within a minute once published with at least one published find |
| Home page order, page headings, shelf and room names | Owner Hub → **Pages & text** | Database; live within a minute |
| Collections (themed lists of finds) | Owner Hub → **Collections** | Database; live within a minute once published with at least one published find |
| Short storefront text (hero introduction, pet greeting and prompt, announcement, footer, search title and description) | Owner Hub → **Pages & text** | Database; live within a minute. Reset any field to its original text |
| Articles | Markdown files in [`content/articles/`](content/articles/README.md) | Compiled at build; publish by committing and deploying |
| Product prices (owner-only; search uses only the price band) | Owner Hub → **Products** → Compare details; read from Amazon.in at import and refreshed by the listing check | Database; live within a minute |
| Search words: product-type synonyms, strong brands per type, brand aliases | [`src/lib/searchVocab.ts`](src/lib/searchVocab.ts) | Compiled at build; commit and deploy |
| Where Budget / Value for money / Premium start for each product type (tier suggestions) | `TIER_PRICE_RULES` in [`shared/priceBands.ts`](shared/priceBands.ts) | Compiled at build; commit and deploy |

Article rules (front matter, alt text, no direct store links: list product ids instead) are in [content/articles/README.md](content/articles/README.md). The build stops and names the file if something is wrong.

## ⌕ Pages, search and sharing

The Worker serves `/`, `/articles`, `/articles/<slug>`, each find's share link `/find/<slug>` and each collection page `/collections/<slug>` itself (`worker/routes/pages.ts`). It fills the built `index.html` with:

- the page's title, description and canonical link
- Open Graph / Twitter share tags (image: `public/og-image.jpg`) and JSON-LD
- a `<noscript>` text version
- the page's data (site text and products), so small catalogs render without another API call

Direct Browse visits load 24 finds at a time. Global filters and owner review use batches of 100. Both product list APIs accept one-based `page` and `pageSize` (1 to 1,000, default 24 public and 50 owner) and return `X-Has-More`. Rendered pages are cached at the edge for 60 seconds in production. Public list responses use a 30-second edge cache backed by the existing Upstash Redis credentials. Public HTML and JSON use Worker Brotli negotiation. Responsive Cloudinary and unsigned Unsplash photos request WebP without modifying originals. The Worker also serves `/robots.txt` and `/sitemap.xml`; outside production, pages and robots.txt tell search engines to stay away.

---

## ☁ First deployment

<details>
<summary><b>Step-by-step: Cloudflare, Neon and secrets</b></summary>

<br>

1. Fill in `.env` (all values from the setup guide) and run `npx wrangler login`.
2. Create the database connection: `npx wrangler hyperdrive create araccoon-hub-db --connection-string="<DATABASE_URL>"` and paste the returned id into `wrangler.jsonc` → `hyperdrive[0].id`.
3. [Provision the work and dead-letter queues](docs/reliability.md#scaling-and-job-rollout) before publishing. Migration 15 adds shared idempotency receipts. Wrangler provisions the SQLite-backed `PasswordCoordinator` Durable Object through migration `v1` on deployment. This uses the Workers Free Durable Objects allowance for Argon2id and legacy password checks. The object stores no data. If unavailable, password operations return 503 and passkeys remain usable. Keep the existing recovery pepper and a working passkey. Migration 14 changes staff permissions, so review the earliest active account and coordinate the API update with the migration. Migrate production: `npm run db:migrate -- --target=prod`. Run it again after updates that add migrations (including migration 11 for deleted-product analytics) before deploying.
4. Upload secrets one at a time with `npx wrangler secret put <NAME>`, pasting each value when prompted:

   ```
   SESSION_SECRET  RECOVERY_CODE_PEPPER  OWNER_EMAIL  OWNER_SETUP_TOKEN
   PASSKEY_RP_ID  PASSKEY_ORIGIN  TURNSTILE_SITE_KEY  TURNSTILE_SECRET_KEY
   CLOUDINARY_CLOUD_NAME  CLOUDINARY_API_KEY  CLOUDINARY_API_SECRET  CLOUDINARY_UPLOAD_PRESET
   UPSTASH_REDIS_REST_URL  UPSTASH_REDIS_REST_TOKEN  AMAZON_ASSOCIATE_TAG
   ```

   For production, `PASSKEY_RP_ID` is your host (for example `araccoon-hub.<you>.workers.dev`) and `PASSKEY_ORIGIN` is `https://` + that host. Add the same host to the Turnstile widget.
5. Set `DEPLOY_ORIGIN` and follow the [release, queue, monitoring and encrypted backup setup](docs/reliability.md). For the initial release run `npm run deploy -- --initial`, open `https://<host>/admin/login` → **First-time setup** → your email + setup token → choose a password (or create a passkey) → save the recovery codes. Setup closes once the account has a sign-in method; then delete the `OWNER_SETUP_TOKEN` secret.
6. Under **Account**, optionally add a passkey on each device as well as your password.

</details>

## ⛨ Security design

| Area | How it's handled |
|---|---|
| **Owner sign-in** | Email + password (12+ characters, Argon2id in a private Durable Object with per-password salt and server pepper, Turnstile, per-IP and per-account rate limits) and/or phishing-resistant passkeys |
| **Sessions** | Server-side, in an HttpOnly, Secure, SameSite=Strict cookie; only a SHA-256 of the token is stored. Sign-out, sign-out-everywhere and disabling an owner take effect on the next request |
| **Staff access** | Migration 14 promotes the earliest active owner with a sign-in method to admin. Others become editors. Admins invite editors or read-only report viewers and can promote staff after enrollment in Account. |
| **Owner setup** | First owner needs `OWNER_EMAIL` + `OWNER_SETUP_TOKEN`; setup closes once any owner has a sign-in method. Further owners join by single-use 48-hour invites |
| **Recovery** | One-time codes stored as keyed HMACs; a recovery session can only add a passkey or set a new password |
| **CSRF** | SameSite=Strict cookies plus an exact `Origin` check on every state-changing call |
| **Trusted links** | Product links must be `https` on `AFFILIATE_ALLOWED_HOSTS`, re-checked on every redirect. Visitors never see raw affiliate URLs; per-store tags are added automatically |
| **Validation** | Shared zod schemas (unknown fields rejected), parameterized SQL, database CHECK constraints |
| **Abuse limits** | Upstash-backed rate limits (sensitive routes fail closed if Redis is down), Turnstile on sign-in and recovery, 100 KB JSON request bodies, 8 MiB authenticated photo uploads |
| **Analytics privacy** | Anonymous visitors; a keyed daily hash counts visitor-days, so no IP is stored. Owner test clicks are excluded. Clicks are kept for 90 days |
| **Audit** | Append-only activity log of every sign-in and change (owner ids only, no secrets) |
| **Headers** | Strict CSP (no inline scripts), HSTS, `frame-ancestors 'none'`, nosniff (see `public/_headers`) |

Found a vulnerability? Report it privately as described in [SECURITY.md](SECURITY.md), never in a public issue.

## ▦ Project layout

```
shared/     types, zod schemas, URL policy, CSV (used by client and server)
worker/     Hono API: routes/, auth/, repo/, db/ (migrations), lib/ (rate limit, Turnstile, Cloudinary, crypto)
src/        React app: pages/ (storefront), admin/ (Owner Hub), components/, lib/
scripts/    dev, local database, migrations, seed, article compiler
content/    articles as Markdown (content/articles/)
public/     published assets: brand/ (logo, favicons), og-image.jpg, _headers
tests/      unit + integration (virtual passkey authenticator, throwaway Postgres)
context/    product, architecture, UI, standards and progress notes
```

The public build uses only the published assets in `public/`. Editable artwork, design files and media production folders are maintained separately.

Deeper reading: [project overview](context/project-overview.md) · [architecture](context/architecture.md) · [UI context](context/ui-context.md) · [progress tracker](context/progress-tracker.md)

---

## ✦ Contributing and security

The repository is public. The owner asks automated agents to avoid bulk collection, AI training and reproduction of the storefront. Review the [publication safeguards](SECURITY.md#public-repository-boundary) and the [software terms](LICENSE) before using project material.

| | |
|---|---|
| How to contribute | [CONTRIBUTING.md](CONTRIBUTING.md) |
| Community rules | [CODE_OF_CONDUCT.md](CODE_OF_CONDUCT.md) |
| Reporting a vulnerability | [SECURITY.md](SECURITY.md) |
| What changed | [CHANGELOG.md](CHANGELOG.md) |
| Maintainer's public-repo checklist | [docs/OPEN_SOURCE_CHECKLIST.md](docs/OPEN_SOURCE_CHECKLIST.md) |

### Reuse

Contact [Hitesh Patil](https://github.com/HiteshPatil2610) with a description of the material and intended use. Written permission is required to use covered code or assets to build a duplicate storefront, including for noncommercial projects. Public visibility and GitHub forks do not grant a general licence.

## © License

Copyright © 2026 Hitesh Patil. All rights reserved for original material under the [software terms](LICENSE) and [artwork policy](LICENSE-ART.md). Earlier versions retain the rights granted with them, including prior MIT, PolyForm Noncommercial and CC BY-NC grants. Third-party material keeps its own terms.

---

<div align="center">

<img src="public/brand/icon.svg" alt="" width="36" height="36">

<sub><b>RACCOON HUB</b> · We dig. You find.</sub>

<sub>As an Amazon Associate I earn from qualifying purchases.</sub>

</div>
