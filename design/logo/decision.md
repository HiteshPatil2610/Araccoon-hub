# Raccoon Hub logo: test results and recommendation

Phases 4–6 of the `logo-design` skill, 19 December 2026. To rebuild everything, run `node design/logo/build.mjs`. Open `review.html` to see the sheet.

## Exploration (8 routes, scored 1–5 on 7 criteria)

| Route | Total /35 | Outcome |
|---|---|---|
| The spotter | 32 | Refined (A) |
| Mask disc | 28 | Its idea was folded into A: the badge *is* the hero disc |
| Find in the box | 28 | Refined (C) |
| Desk-side DJ | 28 | Refined (B) |
| Ear tab | 28 | Not taken forward: strong icon but weak story, and it repeats A's ears and mask |
| Mask wordmark | 25 | Dropped: scalable 2 (it needs a second mark for icons) |
| R lettermark | 22 | Dropped: weak story, and the R says nothing about raccoons |
| Ringed tail hub | 20 | Dropped: appropriate and distinctive both 2 (it reads as a generic donut chart) |

## Refinement rounds (what the tests caught)

1. The first badge read as a **cat**: pointed ears, a level mask, and a silhouette that was just a circle with ears. The fix: rounded ears with white rims, cheek tufts that break the circle (the raccoon tell), and a mask that sweeps down at the sides with a forehead stripe.
2. The mask spilled past the face into the red, leaving jagged slivers. Fixed by clipping the mask to the face.
3. In the one-colour white version the ears met in a bow-tie. Fixed with a separate ear shape and knocked-out inner ears.
4. At 16 px the eyes and pupils blurred into grey. Fixed with a **nano** drawing that has a thicker band, two white eyes, no pupils, no nose and no forehead stripe.

## Test results (after fixes)

| Test | A · Spotter | B · Desk-side DJ | C · Find in the box |
|---|---|---|---|
| 1 Sizes 16–48 | Pass | Pass, but the headphones disappear below 32 px | Pass, but the box reads as a black chin at 16 px |
| 2 One colour | Pass (both) | Pass | **Fail**: the box merges with the badge and the paws read as teeth |
| 3 Reversal | Pass | Pass | Pass |
| 4 Silhouette | Pass: round head, ears and cheek tufts | Pass: cups add bumps | Pass |
| 5 Blur | Pass: the mask stays the focal point | Pass | Weak: two dark focal areas (mask and box) |
| 6 Symbol and wordmark alone | Pass | Pass | Pass |
| 7 Line-up with clichés | Stands out: the only face | Stands out | Stands out |
| 8 In context (tab, nav, avatar, app icon) | Pass | Pass, but crowded in the circle avatar | Pass |
| 9 Five-second recall | "Red raccoon head with a bandit mask, looking sideways" | "Raccoon in headphones" | "Raccoon in a box" (people may not recall it as one idea) |

## Recommendation: A · The spotter

It is the only candidate that passes every test. It is the simplest (a face, a mask, two eyes, a nose), and it carries every protected asset: the crimson disc, the mascot, the three-colour palette and Bebas Neue. Its story fits in one sentence: *the raccoon spots the find so you don't have to.* The sideways glance gives it the mascot's sly confidence without the old logo's aggression.

B works best as a **seasonal or secondary** variant (for a "desk setup" collection, say) rather than the main mark, because its extra detail falls away at small sizes. C is not recommended.

## Next, once the owner approves

Final masters go into `public/brand/`: the symbol, micro, nano, one-colour black and white, and the horizontal and stacked lockups. Raster exports: favicon 32/48 PNG and `.svg`, 180 Apple touch icon, 192/512 icons. Then wire them into `BrandLogo.tsx`, `index.html` and the theme curtain and footer where the wordmark appears, check the dev site in both themes at desktop and 375 px, and update `ui-context.md`, `progress-tracker.md` and `CHANGELOG.md`.

## Round 2, 19 December 2026: a symbol-only glyph

The owner rejected all three badges and asked for a mark that works like Apple, Discord or Instagram. Generator: `node design/logo/glyphs.mjs` → `glyphs/*.svg`, `glyphs-preview.png`.

| Glyph | Verdict |
|---|---|
| Bandit (pointed ears) | Reads as a cat. Rounded ears fix that (see below). |
| Spotter (pointed ears) | Good personality, but it has the same cat problem. |
| Peek (head over a box rim) | Too many parts. It reads as a crab or a space invader. Dropped. |
| Night eyes (mask only) | The crispest at 16 px and the simplest. The risk is that it reads as a generic masquerade mask. |
| Ringed curl (tail loop) | Reads as a loading spinner. Dropped. |
| Picker's hand | Turns into a blob at 16 px and reads as a generic hand. Dropped. |
| **Spotter, round ears** | **Finalist.** Rounded raccoon ears with cut-out inner ears, a mask and glancing eyes. Unmistakably a raccoon, and its silhouette is ownable. |
| **Night eyes** | **Finalist.** The purest glyph, and it ties to the hero's "eyes in the dark" opening. |
| **Night eyes, stripe and glance** | **Finalist.** The forehead stripe is the "bite" that says raccoon rather than masquerade. Some may read it as a beak. |

All three finalists are one colour with negative-space features, sit on the crimson tile, and stay recognisable at 16 px.

## Round 3, 19 December 2026: abstract, premium app icons

This round follows the owner's answers: not cartoonish, not plain, abstract and geometric, rich icons with depth, premium, techy and cinematic, in crimson, black and white only. Generator: `node design/logo/glyphs-premium.mjs` → `premium/*.svg` (`-flat`, `-crimson`, `-black`) and `premium-preview.png`.

Premium treatment: a crimson gradient tile (#E8394A → #B51A29 → #650A13) or a charcoal-to-black tile, a soft radial highlight at the top left, a hairline rim, a glyph with a slight top-to-bottom tone shift (one continuous gradient across all of its parts), and a soft shadow. Each mark also has a flat one-colour master.

| Mark | Verdict |
|---|---|
| Lens (ring and glint) | Looks like any camera or record icon. Dropped. |
| Find box (isometric cube) | Reads as a generic box or AR icon. Dropped. |
| Spotlight (beam and dot) | Reads as a lamp or a restroom sign. Dropped. |
| **Visor** | **Finalist.** A widescreen band with two perfect lenses: the raccoon mask without the cartoon. Crisp at 16 px. |
| **R mark** | **Finalist.** A geometric R whose counter is a single perfect eye. The boldest and most techy, and it links to the name. |
| **Rings** | **Finalist.** A sphere cut by narrowing bands: the ringed tail as a cinematic sunset. The bands merge below 24 px, but the disc still reads. |

## Round 4, 19 December 2026: the owner's direction, "OO" eyes

The owner liked the round 3 **Lens** (a ring with a glint) and asked for two eyes shaped like the tall "OO" of the hero wordmark. Generator: `node design/logo/glyphs-eyes.mjs` → `eyes/*.svg` (`-flat`, `-crimson`, `-black`, `-nano`) and `eyes-preview.png`.

- **Geometry:** the hero's own O from `src/lib/heroLetters.ts` at rest height 233. It is a 100-wide stadium with 34-unit walls and a 32-wide counter, and the letters sit 102 apart (a 2-unit gap). The logo and the hero wordmark therefore share one letterform. The two O's of RACCOON *are* the raccoon's eyes.
- **Story:** the name is hidden inside the symbol. Like Apple's bite, the pupils are the one cut that turns "00" into eyes looking up at a find.
- **Refinements:** the first pupils (r11, low in the counter) almost disappeared in the gradient tiles. They now fill the top of each counter (r12.5–14), so the eyes look up. The 16 px **nano** version is redrawn rather than shrunk: 27-unit walls, a 46-wide counter and r17 pupils.
- **Variants offered:** Glance (pupils up and right), Look up (centred, wide-eyed), Glint (a smaller dot, closest to the Lens), Tall glance (stretched like the moving hero letters), Open gap (more space between the eyes).
- **Risks to watch:** without the pupils it reads as "00" or a pause button, so pupils are mandatory at every size. The counters are narrow, so the icon needs at least 16 px.

**Spec pass (19 December 2026):** measuring for `spec.md` showed that the round-4 pupils had −0.04 to 1u of clearance (Glance overlapped the wall). They are now set with at least 2u clearance: Glance R11 at (52, 51), Look up R13 at (50, 51), Glint R8 at (54, 54), nano R17 at (51, 52). The full construction spec is in `spec.md` and `spec/construction.svg`.

## Round 5, 19 December 2026: the owner's Illustrator sketch, eyelids

The owner sketched the OO eyes in Illustrator with an **eyelid** (the upper part of each counter filled to a flat line), a wider gap, taller O's with a heavier top wall, and the pupil below the lid. Generator: `node design/logo/glyphs-lids.mjs` → `lids/*.svg` and `lids-preview.png`.

- **Measured from the sketch** (1 O = 100u): about 100 × 272 O, side walls about 29u, top 41u, bottom 28u, counter about 45u, gap about 15u, lid at about 135u (the vertical middle), pupil about R13.5 sitting about 35u under the lid, and the glyph at about 80% of the tile height.
- **Clean numbers:** a 100 × 270 O; side and bottom walls 28u; top wall 40u; counter 44u (R22); gap 14u; lid at 135u; pupil R13, 2u right of centre; glyph at 80% of the tile.
- **What the clean redraw showed:** filled solid, the walls and lid make each O mostly a solid pill with a small window. With the lid at mid-height and a small pupil, the pair reads as two capsules or a pause button. Raising the lid to 112u and enlarging the pupil (R16–17) brings back the eye reading.
- **Best of the round:** *Peeking, open* (lid 112u, R17 pupil partly behind the lid: the slyest, most cinematic) and *Tucked, open* (lid 112u, R16 pupil 3u under the lid). At 16 px the pupils get lost, so a nano redraw is still needed once one is chosen.
- **Colour rule, owner's decision:** pupils are **always black** (`#0A0A0A`). On the **dark icon** the open part of each eye (the window under the lid) is **white** (`#FFFFFF`), with the eyes themselves in crimson. On the **crimson icon** the eyes are white and the window shows the crimson tile. Pupils are clipped to the window, so a pupil that slides under the lid is hidden behind it, never drawn on top.
- **Reverted the same day:** the owner judged the black pupils and white window "not nice". Pupils match the eyes again (white on crimson, crimson on dark), and the window shows the tile.

## Final choice, 19 December 2026: Tucked, open

The owner chose **Tucked, open** (round 5, earlier colours). The final masters, exports and spec come from `design/logo/final.mjs`. See `spec.md`.

## Round 6, 19 December 2026: making "Looking down at the finds" readable

The owner wants **looking down at the finds** as the default expression, but found the gaze direction unreadable. Cause: a Ø32u pupil in a 44u window has only 6u of travel on each side, so every position looks the same, and a dot at the bottom of a long empty window reads as a thermometer or a test tube. Generator: `node design/logo/gaze.mjs` → `gaze-preview.png`.

| Option | Change | Travel | Read |
|---|---|---|---|
| Now | Ø32 pupil, 44 window, lid 112 | 6u | Ambiguous, thermometer-like |
| A | Ø24 pupil | 10u | Slightly better; still a long empty window |
| B | Window widened to 56 (walls 22u), Ø26 pupil low in the bottom curve | 15u | Clearer "down" |
| C | B, with pupils turned **inward** (focusing on one point) | 15u | The gaze has a target: looking at a find |
| **D** | C, with the lid lowered to 146 | 15u | **Clear, focused, friendly** |
| E | B, with the lid lowered to 146 | 15u | Calm, but less directed |
| **F** | Lid 172, Ø28 pupils turned inward | 14u | **The strongest gaze: sly, half-lidded, cinematic** |
| G | Lid 172, Ø30 pupils centred low | 13u | Sleepy, less directed |

Lessons, also added to the skill: give pupils at least 25–30% of the window width of travel; shorten the empty space with the lid; and turn the pupils inward to give the gaze a target.

## Round 7, 19 December 2026: the owner's gaze system, a shifting socket

The owner sketched the fix: move the **whole inner O (socket)** toward the gaze, so the wall on that side becomes thinner at a **2 : 4** ratio. It works for left and right, and for up and down. Generator: `node design/logo/gaze-shift.mjs` → `gaze-shift-preview.png`.

- **Rule:** each eye has 56u of side wall in total (28 + 28 looking straight). At full gaze the socket shifts 9.33u (56 ÷ 6), so the walls become **18.67 : 37.33 = 2 : 4**. Vertically the bottom wall goes from 28u to 18.67u looking down, or 37.33u looking up.
- **The lid follows the gaze:** it moves with the socket, plus 12u extra (lower looking down, higher looking up), like a real eyelid.
- **Pupil:** R12, moving toward the gaze inside the window while staying 3u from every edge, and clamped inside the bottom curve.
- **Default "looking down at the finds":** gaze down (gy = 1), plus both sockets turned inward (converge 0.55), with the pupils resting low.
- **Why it works:** the socket shift is about 9u of visible movement at the scale of the whole eye, so the direction reads even at 32 px, where pupil movement alone did not. Any gaze is just two numbers (gx, gy), so it can also be **animated** smoothly for loading, hover or glancing around.

## Final, 19 December 2026: looking right

The owner set two rules on the gaze system. For level gazes (straight, left, right), the **lid sits at the marking**: the eye's middle, 135u. The **pupils rest at eye level** just under it. And **looking right** is the default logo. `final.mjs` now builds every file from the gaze geometry (`resolve(spec, [gx, gy])`, gaze (1, 0)). Right eye walls: 37.33 : 18.67; window 44u from 135 to 242; pupil R12 at (66.33, 150). The nano version uses the same rule (walls 29.33 : 14.67, window 56u, pupil R15). The spec is rewritten in `spec.md`.
