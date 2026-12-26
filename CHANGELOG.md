# Changelog

Notable changes to Araccoon Hub. The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/) and versions follow [Semantic Versioning](https://semver.org/).

## [Unreleased]

### Rights and privacy

- Added local publication checks for private files, credentials and browser source maps. Repository visibility remains public.

### Operations and interface

- Added queue-backed listing checks and image cleanup, write receipts, provider circuit breakers, request tracing, latency reporting, release checks and backup tooling. See the [rollout guide](docs/reliability.md).
- Added route and content skeletons, reduced-motion-aware navigation, actionable empty states and optimistic feature controls. Shared layouts adapt to narrow screens.

- Require written permission for reuse of newly covered code and artwork. Preserve prior grants and exclude private production files from Git.

### Added

- Shelves and rooms: every find sits on one of nine shelves, read from its product type (or its title when that is empty), and shows in the rooms it suits. `/browse` filters by room, kind, level and what a find is good for, and `/rooms` shows each room as a photo.
- Setups (`/setups`), made in the owner hub: upload a room photo, click where each find is, write the words, set the order and publish. Visitors see the photo with numbered points beside the list of finds. Without a photo, the finds' own photos stand in (migration 13).
- Pages & text in the owner hub: reorder or hide the home page's sections, and change every page heading, shelf name and room name.
- A product photo can fill its frame (photo of a scene) or be shown whole (white background).
- Help me choose (`/finder`): up to four questions, a box that empties as you answer, and Back to undo one.
- A menu with every shelf and room, and product type hints in the product editor.
- The pet comes in five versions (Normal, Robot, Ghost, Red panda, Dragon) with three skins each, and has two new outfits (Astronaut, Wizard).
- Naming a kind of thing in search ("mouse", "mice") opens its shelf.
- Sentence search: visitors type what they want ("mouse under 2k but good brand") and the catalog shows only matching finds. It understands product types, price limits, named brands, "good brand" (strong brands per product type) and cheap/premium wording. Understood parts appear as removable chips; when nothing matches, it offers to drop one part. Runs entirely in the browser.
- Search prompt: the search box is a prompt-style panel with an example-typing placeholder, a crimson focus ring, a send button and "Try" examples built from the catalog. While visitors type, completions and spelling fixes appear above the line (arrow keys, Enter, Tab, Escape or the pointer), and a misspelt type or brand is read as the real one ("mosue" → Mouse).
- Owner-only Amazon price on products (migration 12): read from Amazon.in at import, refreshed by the daily listing check, and used to suggest the tier from per-type price limits. Visitors receive only a price band, for search.
- New brand logo: two half-closed eyes made from the hero's tall O letters, looking right, on a crimson gradient tile. It appears in the header and owner hub (`BrandLogo`), as favicons (16, 32, 48) and as the Apple touch icon. Published icons are in `public/brand/`. The design sources are maintained privately.
- The hero eyes look up and down as well as sideways, and each eye now aims at the pointer itself (measured on screen), so they converge on it and stay level when it is level. While idle they drift up and down as the wave sweeps.
- New hero entrance: only the OO eyes open the hero, round on screen and blinking once in the dark. Then RACC and N HUB slide in from both sides and squeeze the eyes into the tall OO while they turn to look right, before the dot, disc and mascot reveal. The mascot's own glowing-eyes layer is removed. Returning visitors and reduced motion still see the finished hero at once.
- The hero wordmark's OO are now the logo's eyes: a flat lid at the O's rest middle, a pupil at eye level, and each socket shifting 2 : 4 toward the gaze. The eyes look right at rest and for reduced motion, follow the idle wave and the pointer, and open wider as the letters stretch.
- `public/favicon.svg`, which the Organization structured data and the QA fixtures already linked to, so it no longer returns 404.

### Fixed

- Owner Hub now detects conflicting product saves, keeps listing checks for unchanged links, preserves unrelated drafts during site text resets and uses the report calendar for manual conversions and CSV exports.

- R and B now reach the same maximum depth on portrait phones while continuing to move independently.

### Changed

- The home page's opening is under a second instead of nearly eight: the disc swells, the raccoon rises and the letters ripple in together. It still plays once per visit and is skipped with reduced motion.
- Privacy page (`/privacy`) listing what is recorded, for how long and who else is involved, with an optional contact email set in the Owner Hub.
- PC parts is its own shelf; graphics cards moved there from Screens & play.
- `/r/` links now let Amazon see which site sent the visitor.
- Updated `es-toolkit`, and replaced `cheerio` in the product import with `htmlparser2` and `css-select`, which clears all known package warnings.
- New nav bar on every page, in the site's poster lettering: Browse, Setups, Rooms, Help me choose and a search box with instant results, above a strip with every shelf, the open one in crimson. The strip steps aside over the opening screen. On phones and tablets it swipes and folds away while scrolling down.
- Every page now follows one set of screen sizes (640, 768, 1024, 1280, 1800). Tablets get side-by-side layouts instead of a stretched phone page, the footer holds together on small laptops, and content stops growing at 1600px on large monitors.
- The pet's panel is redesigned as a speech bubble: search first, then matching finds you can open, shelves with counts, and quieter pet settings.
- The pet stands still while the site is being used and stirs after eight quiet seconds. It starts in the bottom corner and is smaller on phones.
- Phones download photos at the size they are shown, more setups swipe sideways, and no label is smaller than 12px.
- Finds open on their own page instead of Quick View, with four facts first, all details, level comparison, size beside a sheet of A4, and the rooms they fit. Old home page links with a search or filter lead to Browse.
- Added a pause and resume control for the wordmark, refined interrupted grid transitions and animated the native Quick View disclosure where supported.
- Smoother product filtering, Quick View, saves and Stash navigation, with reduced-motion support. The hero wave resumes after a swipe.

- Shorter hero entrance, streamlined navigation, compact product grid with inline daily picks, mobile filters and expandable product details.
- Added All saved, one-tap card saves with Undo, list comparisons and grouped owner navigation. Added publishing checks and removed the default category on new finds.

### Changed (storefront simplification, 17 November 2026)

- Removed the Picks carousel and Story sections so the hero now leads directly into the catalog.
- Removed their section links, carousel and story-only reveal code, and section-specific styles while keeping the hero scroll effect and catalog discovery features.

### Added (compare in collections, 14 November 2026)

- **Compare on collection pages:** when a collection has at least two finds with specs, visitors can pick two to four of them and see brand, tier and specs side by side. Rows that differ are marked, "Only show what differs" hides the rest, and the choice is kept in the address (`?compare=`), so a comparison can be shared. A collection such as "Mice" is how the owner decides what can be compared.
- `npm run db:seed` adds nine invented sample finds (mice, keyboards, headphones, one per tier) and a sample collection for each type to dev databases.

### Added (product facts, 14 November 2026)

- **Brand, product type, tier and specs** on each find (all optional; migration 10). The tier (Budget, Value for money, Premium) is the owner's judgement, not a price. Specs are name and value rows, with the usual row names offered for common product types so finds of one type can be lined up later.
- **Tier filter** on the storefront (shown once any find has a tier, kept in the address as `?tier=`), and the tier, brand and product type shown in Quick View. Search also matches brand and product type.
- The product editor has a **Compare details** section, and can add specification rows fetched from an Amazon page.

### Changed (UI/UX polish, 13 November 2026)

- **Phones:** finds show two to a row in compact cards, and the category filters are one row you can swipe sideways, so the first finds appear much sooner.
- **Easier to find your way:** the nav marks the Journal and Stash pages you are on; section links and "Browse the finds" from other pages go straight to that part of the storefront without reloading; the 404 page and the end of an article offer next steps.
- **Search:** your search stays in the address (reload or share it), the phone keyboard closes on Enter, and there is one clear button instead of two.
- **Feedback:** messages slide in gently and stay while you point at or focus them, and deleting a stash list can be undone.
- **Accessibility and finish:** a visible focus ring on the sort control, keyboard focus kept clear of the fixed nav, a quieter result count for screen readers, no stuck hover colours after a tap, a phone browser bar that matches the theme, evenly wrapped headings, and the owner's badge in Quick View.
- Added a project skill, `.claude/skills/ui-ux-polish`, with the checklist used for this pass.

### Changed (colour balance)

- **Theme switch:** the new theme now bleeds out from the toggle like ink in water, replacing the expanding circle.
- **Menu button:** on phones it stays in place and its two lines fold into a cross.
- **Product cards:** simpler cards that open Quick View first. A click anywhere on a card opens its Quick View, where the Amazon button now lives; the card's save button moved to the image's top-right; the "Pick" sticker, number badges and the card's Amazon button were removed.
- **Colour balance:** about 60% page colour, 30% its opposite and 10% crimson in both themes. In light mode the hero, picks and footer are now white; in dark mode product cards and the story section are white; the footer wordmark sits on a crimson band.

### Changed (licence)

- **Code licence changed from MIT to PolyForm Noncommercial 1.0.0.** Commercial use now needs a licence from the author. Copies taken before this change (up to commit `75551df`) remain under MIT. Contributors grant the author the right to use their contributions commercially (see CONTRIBUTING.md).

### Added

- **Stash button in the nav:** a bookmark beside the theme toggle with the number of saved finds leads to Your lists; saving a find makes it flash crimson, flip its bookmark and roll the count up (just the count under reduced motion). It replaces the "Your stash n" pill beside Surprise me. On Your lists it turns into a home button that goes back to the page the visitor came from.
- **Box flaps into and out of Your lists:** two crimson flaps close from the top and bottom with YOUR STASH across the seam while the page changes, then open again; the same on the way out.
- **Find of the day:** the raccoon's pick at the top of the catalog, the same find for everyone, a new one daily. ("New since last visit" and "Pick up where you left off" were added and removed again the same day.)
- **Stash lists:** visitors can keep several named lists of finds ("Gift ideas", "Desk setup"…), put a find in more than one, and share a list as a link; the recipient can save a copy. All kept only in the visitor's browser (`/stash`, `/stash/shared`).
- **Browse inside Quick View:** previous/next arrows on the photo, arrow keys and swipes step through the finds the page shows, with a count, and a "More like this" row of up to four other finds (same category first) opens them in place.
- **Surprise me:** a random find with the mascot, plus mascot art on the empty-search panel and the 404 page.
- **Your stash:** visitors can save finds; the list is kept only in their browser.
- **Journal RSS feed** at `/articles/feed.xml`.
- **Listing check:** a daily (and on-demand) check that flags finds whose Amazon listing returns "not found" in the owner hub (migration 9).
- **Collections:** owner-made themed lists of finds with their own pages (`/collections/<slug>`), managed in a new owner hub page, linked from the storefront and listed in the sitemap (migration 8).
- **Shareable finds:** every find has its own link (`/find/<title>-<id>`) that opens its quick view, with its own title, description and preview image, a Share button, and an entry in the sitemap.
- **Why we picked it:** an optional owner note (up to 280 characters) on each find, edited in the product editor and shown at the top of Quick View (migration 7, `products.pick_note`).
- The home page preloads the hero mascot image and the two first-screen fonts.
- Code of conduct, issue and pull request templates, CODEOWNERS, Dependabot config and this changelog.
- [Public-repo checklist](docs/OPEN_SOURCE_CHECKLIST.md) with the maintainer's remaining manual steps.

### Changed

- Blender and poster art scripts find their folders relative to the repo instead of a fixed local path, and fall back to bundled fonts when Windows fonts are missing.

### Removed

- Blender render logs (they held local paths) from version control; they are now ignored.
- The promo video's design-system handoff folder (`video/araccoon-promo/design-system/`) from the repository; it is kept private.

## [0.1.0] - 2026-11-03

First public release.

### Added

- Storefront with hero, featured picks, story section, catalog search, category filter, sort and quick view.
- Tracked, tagged outbound Amazon links (`/r/:id`, `/api/track`) limited to trusted Amazon hosts.
- Owner hub: passkey sign-in, recovery codes, invites; products (create, import from an Amazon link, edit, bulk actions, images); analytics with CSV export and conversions; activity log; account and sessions.
- Editable site text stored in the database and edited in the owner hub.
- Markdown articles in `content/articles/`, compiled at build into journal pages.
- Worker-rendered pages with embedded data, share tags, JSON-LD, `robots.txt`, `sitemap.xml` and a share image.
- MIT licence for code, CC BY-NC 4.0 for the mascot and artwork; contributing guide and security policy.
- CI: typecheck, tests, build and `npm audit` on every push and pull request.

[Unreleased]: https://github.com/HiteshPatil2610/Araccoon-hub/compare/v0.1.0...HEAD
[0.1.0]: https://github.com/HiteshPatil2610/Araccoon-hub/releases/tag/v0.1.0
