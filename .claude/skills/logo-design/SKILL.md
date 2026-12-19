---
name: logo-design
description: Strategy-first logo design playbook distilled from premium identity practice (Rand, Chermayeff & Geismar & Haviv, Pentagram/Bierut, DesignStudio, Collins) and logo research (Henderson & Cote, Jiang et al., Luffarelli, Romaniuk). Use when asked to design, redesign, critique or evaluate a logo, brand mark, favicon, app icon or wordmark, for Araccoon Hub or any other idea. Produces a written brief, a scored concept exploration, a refined SVG logo system (symbol, lockups, favicon, mono and reversed versions) and a test sheet.
---

# Logo design — from brief to tested logo system

A logo **identifies**; it does not explain or sell (Rand). Its meaning comes from the thing it stands for and builds up over years of use: a logo is a vessel that the brand fills (Bierut). So the job is not to cram the whole story into a picture. It is to make a mark that is **appropriate, distinctive and simple** (Haviv), that the brand can own and repeat consistently (Romaniuk).

Follow the phases in order. Do not draw before Phase 2 is written down.

## Phase 1 — Audit what already exists

1. **Collect every current brand asset**: logo, mascot or character, colours, typefaces, recurring shapes, motion, tone of voice, name. In this repo, read `context/ui-context.md`, `context/project-overview.md`, `src/index.css` tokens, `src/components/BrandLogo.tsx`, `public/favicon.png` and `public/art/`.
2. **Score each asset on fame × uniqueness** (Romaniuk's distinctive-asset grid):
   - *Fame*: would the audience link it to this brand? *Uniqueness*: does it point only to this brand and not to competitors?
   - High on both: **protect**, and build the new logo out of it.
   - High uniqueness, low fame: **invest**. This is a normal start for a young brand.
   - Low uniqueness: **drop or rebuild**. It helps competitors as much as you.
3. **Decide what equity a change would destroy.** Gap (2010) and Tropicana (2009) reversed redesigns because they threw away recognised assets with no story behind the change. For a young brand there is little logo equity, but the colours and character may already be working. Keep what works.

## Phase 2 — Write the brief (one page, in a file)

Answer each of these in one or two sentences:

| Question | Why it matters |
|---|---|
| What does the brand do, in eight words? | Appropriateness is judged against this. |
| Who is it for? Name two or three audience types (see the matrix below). | Different users read different cues. |
| Three personality words, plus three it must **not** be | This filters the shapes, type and colour. |
| One idea or truth only this brand can claim | This is the seed of distinctiveness. |
| Competitors and category clichés (collect 6–10 marks) | You need to know what *not* to look like. |
| Where will it live? List the sizes and media, smallest first. | Usually the favicon, avatar, app icon and nav bar decide the design. |
| Which existing assets must carry over? (from Phase 1) | Consistency builds memory. |
| Name length and shape | Short and distinctive names suit a wordmark. Long names need a symbol or monogram. |

### Audience and idea matrix: what the logo should carry

| Brand type / audience | Usually carries | Logo type that fits | Watch out |
|---|---|---|---|
| Luxury, premium fashion, hospitality | Restraint, heritage, craft; serif or fine wide‑tracked type; monograms; lots of negative space; one or two colours | Wordmark, monogram, emblem | Simplicity alone is not luxury. Spacing and type craft carry it. |
| Tech, SaaS, developer tools | Clarity, motion, precision; geometric sans; abstract symbol; works as an app icon | Abstract mark + wordmark | Generic gradient blobs that look like every competitor |
| Consumer, retail, curated shops, D2C | Warmth, a story, approachability; character or friendly symbol; one ownable colour | Combination mark, simplified mascot | Too much detail. Mascots need a simplified small-size version (Mailchimp's Freddie, 2018). |
| Kids, games, community | Playfulness; rounded shapes; a character; bold colour | Mascot, pictorial | Becoming childish when adults are also buyers |
| Finance, health, legal, government | Trust, stability; strong sans or serif; symmetrical, solid forms | Wordmark, emblem, abstract | Being so cautious it is forgettable |
| Food and drink | Appetite, origin, sensory cues; hand-made or heritage type | Emblem, wordmark, mascot | Packaging redesigns that break recognition (Tropicana) |
| Local services, trades | What you do, and where; a descriptive symbol | Combination mark | Clip-art clichés (houses, wrenches, leaves) |

Research cues to apply on purpose, not by default:

- **Round vs angular shapes**: round marks read as soft and comfortable, angular ones as hard and durable. The effect is stronger when the shape agrees with the message (Jiang, Gorn, Galli & Chattopadhyay, JCR 2016).
- **Descriptiveness**: a logo that hints at what the brand offers is easier to process, feels more authentic and can lift evaluations, especially for unfamiliar brands (Luffarelli, Mukesh & Mahmood, JMR 2019). Young brands benefit from a hint of what they sell.
- **Recognition**: logos that are fairly natural (a recognisable object or organic forms), harmonious (balanced, symmetric) and *moderately* elaborate are recognised best and liked most (Henderson & Cote, J. Marketing 1998). A logo that is too plain is forgotten; one that is too busy fails when small.
- **Characters** are among the strongest distinctive assets in practitioner research (Ipsos, brandgym via WARC), but only when they are used consistently and simplified.

## Phase 3 — Strategy: pick the logo architecture

Decide, and write down why:

1. **Logo type**: wordmark, lettermark/monogram, pictorial, abstract, mascot, emblem or combination.
2. **The system** (responsive logo), from biggest to smallest:
   - **Full lockup**: symbol + name (horizontal, and stacked if needed).
   - **Wordmark** on its own.
   - **Symbol** on its own (avatar, app icon).
   - **Favicon/micro version**: redrawn rather than just shrunk, with thicker strokes, wider gaps and fewer details.
3. **Colour roles**: the primary colour, ink, paper, and a one-colour version. Design in **black and white first**. Colour can hide a weak shape.
4. **Typeface** for the name: reuse the brand's display face unless there is a strong reason not to. Tune the tracking and the joins.

### Symbol-only marks (the Apple / Discord / Instagram / Twitter / Mastercard route)

Use this when the owner wants a mark that *becomes* the name, with no letters in it. What those brands actually did:

- **One colour, one silhouette, features in negative space.** Discord's Clyde is a face reduced to a solid shape with eye holes. Instagram's glyph is a rounded square, a circle and a dot. Twitter's bird was built from overlapping circles. There are no outlines, no shading and no second ink inside the glyph. If the mark needs three colours to make sense, it isn't a glyph yet.
- **Colour lives in the container, not the glyph.** On phones the icon is a rounded square: the brand colour fills the tile and the glyph is white (Instagram's gradient, Discord's blurple). Design the glyph in solid black first, then place it on the brand tile.
- **Build it from geometry.** A few circles and straight lines with consistent radii make it crisp at 16 px and redrawable from memory (Grasser's circle construction for Twitter).
- **Find the one feature that tells it apart.** Janoff added Apple's bite so that the apple would not read as a cherry when small. Ask: what single cut or bump stops this from reading as the generic version (cat, fox, bear, apple, camera)?
- **Abstract, but connected.** Instagram's Ian Spalter framed it as a tension. Abstract it too far and it loses the soul of the brand; keep it too literal and it is not worth changing. His test: have people draw the old icon from memory in 5 seconds, and keep what they draw.
- **Friendly versus sharp is controlled by rounding and symmetry.** Discord made Clyde rounder and more symmetrical to read as friendlier.
- **Standing alone is earned, not declared.** Mastercard dropped its name only after research showed over 80% recognised the circles by themselves, and Twitter's bird went wordless after years of use. For a new brand, design the symbol *so that* it can stand alone (app icon, favicon, avatar). Keep the name next to it where people meet the brand for the first time (the site header, the share image) until it is famous.

**Premium app-icon treatment** (when the owner wants depth, not flat): keep the *glyph* flat and geometric, and put the richness in the *rendering*. That means a tile gradient within the brand colour (lighter at the top left, deeper at the bottom right), a soft radial highlight at the top, a glyph with a faint top-to-bottom tone shift, and a small soft drop shadow under the glyph. Always ship the flat one-colour version alongside it: depth is a rendering layer, not the logo. A "too cartoonish" complaint means removing faces and limbs and going to geometry. A "too plain" complaint usually means the rendering and proportion lack craft, not that the shape needs more detail.

**Ask early when taste is unclear.** If the owner rejects two rounds, stop guessing. Ask what felt wrong (cartoonish, plain, rough, colours), which direction excites them (abstract, letter, silhouette, hidden idea, rich icon), the feeling they want, colour freedom, and reference logos they love. Show small preview tiles with the questions.

Score symbol-only routes with one extra question: **"Would it still be ours if the name were never shown?"**

**Eyes and characters with a gaze:** the direction only reads if the pupil has room to move. Keep the pupil at about 50–60% of the opening's width, so it has at least 25% of the width to travel on each side. Shorten any empty space with a lid (a dot at the end of a long empty slot reads as a thermometer). Turn both pupils slightly inward so the gaze has a target. Check the direction at 32 px. Even better than moving the pupil: move the **whole socket** (the inner opening) toward the gaze, thinning the wall on that side to about 1 : 2. It is a bigger, more readable movement, and it can be parameterised as (gx, gy) for animation.

## Phase 4 — Explore wide, then converge

1. **Concept routes**: write 6–10 *ideas* (a sentence each) before drawing, each from a different angle: the name, the product, the audience's moment, a brand asset, a metaphor, a letter.
2. **Draw thumbnails** for every route as small SVGs on a shared grid (e.g. 100×100 viewBox). Use flat shapes only.
3. **Score each route** from 1 to 5 on the scorecard. Drop anything that scores 2 or less on appropriate, distinctive or simple.

| Criterion | Question |
|---|---|
| Appropriate | Does it feel like *this* brand's personality? (It does not need to show the product literally.) |
| Distinctive | Would it be confused with a competitor or a stock icon? Is it ownable? |
| Simple | Could a child draw it from memory after a 5‑second look? (Bierut, DesignStudio's "anyone can draw" aim for Airbnb) |
| Memorable | Is there one clear idea and one focal point? |
| Scalable | Does it survive at 16 px and in one colour? |
| Consistent | Does it reuse and strengthen existing assets? |
| Story | Is there an idea behind it that the owner can tell in one sentence? |

4. Take the **top 2–3** to refinement and show them to the owner with the one-sentence rationale. The owner chooses.

## Phase 5 — Refine like a craftsperson

- Build on a **grid of circles and simple angles**. Use as few distinct radii as possible, and make them consistent.
- **Optical corrections**: round shapes overshoot by about 2–3% to look the same size as square ones. Centre things by eye, not by bounding box (balance the visual mass). Thin horizontals should be slightly thinner than verticals to look equal.
- **Negative space has to be intentional**. Check the counters and gaps at 32 px.
- **Few details**: every shape has to earn its place. Remove one element and check whether the idea survives. If it does, keep it removed.
- **Type**: spacing in the lockup is sized from the symbol (e.g. the gap = the width of one letter's stem × 2). Define the clear space as a unit taken from the mark.
- Make a **micro version** for ≤32 px: merge small pieces, thicken lines (≥2 px at 16 px), and drop secondary details.

## Phase 6 — Test (all must pass)

Render a test sheet (`review.html`) and look at it at real size, not zoomed:

1. **16 / 24 / 32 / 48 px** favicon sizes on light and dark: is it still recognisable?
2. **One colour**: solid black on white, solid white on black.
3. **Reversal**: the full-colour version on a dark background. Do not just invert it; make a dark-mode version if needed.
4. **Silhouette**: fill everything in one colour. Is the outline alone recognisable?
5. **Blur/squint**: apply a 2–3 px blur. Is the focal point still clear?
6. **Symbol test** (the symbol without the name) and **wordmark test** (the name without the symbol).
7. **Competitor line-up**: put it next to 6–10 category marks. Does it stand out?
8. **In context**: the browser tab, the site nav bar, a social avatar crop (circle), an app icon (rounded square with a safe zone of about 10–15%).
9. **5‑second recall**: describe it from memory. That description should be the core idea.

Write down the pass/fail result for each check, fix the failures, then test again.

## Phase 7 — Deliver

- Clean SVG masters (no strokes where fills will do, outlined text, `viewBox` tight to the artwork plus defined clear space, no hidden layers). Include: the symbol, the micro symbol, a horizontal lockup and a stacked lockup, each in colour / one-colour black / one-colour white.
- Raster exports where needed: favicon 32/48 PNG, 180 Apple touch, 192/512 app icons, a 1200×630 social card if asked.
- A short **usage note**: clear space, minimum sizes, colour values, don'ts (no stretching, recolouring, effects or outlines).
- Record the rationale (the brief, the scores and why it won) next to the assets.

## In this repo (Araccoon Hub)

- The design system wins: the palette is near-black `#0A0A0A`, white and crimson `#C8202F`; the display face is Bebas Neue; the hero uses a crimson disc and a raccoon mascot. Do not add colours or fonts without the owner's OK.
- Keep design work in `design/logo/` (brief, SVG masters, `review.html`). The site uses `src/components/BrandLogo.tsx` and `public/favicon.*`. Wire a new logo in only after the owner picks it.
- Show options to the owner before building (see the owner-choice rule in `context/ai-workflow-rules.md`). After wiring it in, update `context/ui-context.md`, `context/progress-tracker.md` and `CHANGELOG.md`.

Sources and fuller notes: `references/research-notes.md`.
