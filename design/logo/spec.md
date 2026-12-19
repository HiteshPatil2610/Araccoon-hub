# Raccoon Hub logo: final construction spec

**Final design: eyelid eyes with the gaze system, looking right**, chosen by the owner on 19 December 2026. The two O's of RACCOON are a pair of eyes. A flat lid covers the top half of each opening. The whole inner opening (socket) shifts toward where the eyes look, and the pupils follow.

- Source of truth: `design/logo/final.mjs`. Change the numbers there and rerun `node design/logo/final.mjs`; never edit the exports by hand.
- Drawing: `spec/construction.svg` (and `.png`). Exact numbers: `spec/sizes.json`.
- Masters: `final/svg/`. Exports: `final/png/`.
- All nine gaze directions: `gaze-shift-preview.png` (generator `gaze-shift.mjs`).

## 1. Unit

**u**: one eye is 100u wide.

## 2. One eye, looking right (the logo)

| Part | Value | Notes |
|---|---|---|
| Outer box | 100u × **270u** | A stadium shape |
| Outer end curves | **R50u**, full semicircles | Centres at (50, 50) and (50, 220) |
| Straight sides | 170u | |
| Left wall | **37.33u** | The socket is shifted right by 9.33u |
| Right wall | **18.67u** | Left : right = **4 : 2** |
| Bottom wall | **28u** | |
| Lid (solid top part) | From the top down to the **lid line at 135u**, the eye's vertical middle | A straight, flat edge |
| Window (open part) | 44u wide (x 37.33–81.33), from y 135 to 242: **107u tall** | |
| Window bottom curve | **R22u** | Centre at (59.33, 220) |

## 3. The gaze rule (for every direction)

- Each eye has **56u of side wall** in total (28 + 28 when looking straight).
- At full gaze the socket moves **9.33u** (56 ÷ 6) toward the gaze, so the walls become **18.67 : 37.33 = 2 : 4**.
- **Up and down:** the bottom wall goes from 28u to 18.67u when looking down, or to 37.33u when looking up.
- **Lid:** at the eye's middle (135u) for level gazes. It moves with the socket, plus 12u more in the gaze direction (lower looking down, higher looking up).
- **Pupil:** at eye level for level and upward gazes, 3u under the lid. It drops to the bottom when looking down. Horizontally it moves 7u toward the gaze. It always stays 3u from every edge.
- Any gaze is two numbers, (gx, gy) from −1 to 1. The logo uses **(1, 0), looking right**, so the rule can animate smoothly (glancing, loading, hover).

## 4. The pair

| Part | Value |
|---|---|
| Gap between the eyes | **14u** |
| Pitch, eye to eye | 114u |
| Overall glyph | **214u × 270u** (ratio 0.793 : 1) |
| Gaze | Both eyes look the same way |

## 5. Pupils (looking right)

| Part | Value |
|---|---|
| Size | **Ø24u (R12u)** |
| Position | Centre at **(66.33, 150)** in each eye: 7u right of the window centre, 3u under the lid |
| Second pupil | (180.33, 150) |
| Clearance | 3u to the lid, 3u to the right wall, 17u to the left wall |
| Colour | **The same as the eyes**: white on the crimson icon, crimson on the dark icon. The window shows the tile colour. |

## 6. App icon tile

| Part | Tile = 100 | At 1024 px |
|---|---|---|
| Tile | 100 × 100 | 1024 × 1024 |
| Corner radius | **22.5** | 230.4 px |
| Glyph height | **80** (80% of the tile), centred | 819.2 px |
| Glyph width | 63.41 | 649.3 px |
| Margin top and bottom | 10 | 102.4 px |
| Margin left and right | 18.30 | 187.4 px |
| 1u | 0.2963 | 3.03 px |

- **iOS:** upload `icon-ios-1024.png`, which is square with no corners and no rim.
- **Android maskable:** `icon-maskable-512.png` puts the glyph at 60% so it stays inside the safe circle.

## 7. Small sizes: nano drawing, used at 24 px and below

This is redrawn, not shrunk. The glyph fills **88%** of the tile and follows the same gaze rule.

| Part | Standard | Nano |
|---|---|---|
| Total side wall | 56u (37.33 : 18.67) | **44u (29.33 : 14.67)** |
| Window | 44u, R22u | **56u, R28u** |
| Lid line | 135u | 135u |
| Gap | 14u | **16u** |
| Pupil | R12u at (66.33, 150) | **R15u at (67.33, 153)** |

## 8. Pixel sizes for each export

| Export | Drawing | Corner R | Glyph h × w | Margin top / side | Wall L / R | Window | Gap | Pupil Ø |
|---|---|---|---|---|---|---|---|---|
| 1024 (store, master) | standard | 230.4 | 819.2 × 649.3 | 102.4 / 187.4 | 113.3 / 56.6 | 133.5 | 42.5 | 72.8 |
| 512 (PWA) | standard | 115.2 | 409.6 × 324.7 | 51.2 / 93.7 | 56.6 / 28.3 | 66.8 | 21.2 | 36.4 |
| 192 (Android) | standard | 43.2 | 153.6 × 121.7 | 19.2 / 35.1 | 21.2 / 10.6 | 25.0 | 8.0 | 13.7 |
| 180 (Apple touch) | standard | 40.5 | 144 × 114.1 | 18 / 32.9 | 19.9 / 10.0 | 23.5 | 7.5 | 12.8 |
| 64 | standard | 14.4 | 51.2 × 40.6 | 6.4 / 11.7 | 7.1 / 3.5 | 8.3 | 2.7 | 4.6 |
| 48 | standard | 10.8 | 38.4 × 30.4 | 4.8 / 8.8 | 5.3 / 2.7 | 6.3 | 2.0 | 3.4 |
| 32 (favicon) | standard | 7.2 | 25.6 × 20.3 | 3.2 / 5.9 | 3.5 / 1.8 | 4.2 | 1.3 | 2.3 |
| 24 | nano | 5.4 | 21.1 × 16.9 | 1.4 / 3.6 | 2.3 / 1.2 | 4.4 | 1.3 | 2.4 |
| 16 (favicon) | nano | 3.6 | 14.1 × 11.3 | 1.0 / 2.4 | 1.5 / 0.8 | 2.9 | 0.8 | 1.6 |

All values are in px.

## 9. Colour and depth

| Layer | Light icon (crimson) | Dark icon |
|---|---|---|
| Tile gradient (top left → bottom right, stops 0 / 55 / 100%) | `#E8394A` → `#B51A29` → `#650A13` | `#2E2E2E` → `#111111` → `#000000` |
| Top highlight (radial, centred 30% across the top edge, radius 90%) | white 30% → 0% | white 14% → 0% |
| Rim | 1-unit white stroke at 12% opacity, inset 0.5 (not on the iOS or maskable art) | same |
| Eyes and pupils | `#FFFFFF` → `#F1E3E4`, one gradient across the whole glyph | `#F0404E` → `#A3121F` |
| Glyph shadow (tile = 100) | blur 2.4, y-offset 2.6, black 38% | same |

**Flat versions** (no effects):
- `icon-flat-crimson.svg`: white on `#C8202F`.
- `icon-flat-black.svg`: crimson on `#0A0A0A`.
- `mark-ink.svg`, `mark-white.svg`, `mark-crimson.svg`: the bare glyph on a transparent background.

## 10. Files

| File | Use |
|---|---|
| `final/svg/icon-light.svg`, `icon-dark.svg` | Premium icon masters |
| `final/svg/icon-light-nano.svg`, `icon-dark-nano.svg` | 24 px and below |
| `final/png/icon-light-16/24/32/48.png` | Favicons |
| `final/png/icon-light-180.png` | `apple-touch-icon` |
| `final/png/icon-light-192/512.png`, `icon-maskable-512.png` | Web app manifest |
| `final/png/icon-ios-1024.png` | iOS App Store |
| `final/png/icon-dark-*.png` | Dark-mode contexts |

## 11. Usage

- **Clear space:** at least **28u** around the bare glyph on every side.
- **Minimum size:** the icon works down to 16 px with the nano drawing. The bare glyph should be at least 14 px tall.
- **Header lockup:** icon height = 1.35 × the wordmark's cap height; gap to the wordmark = 0.3 × the icon height.
- **Other gazes** (left, up, down, and so on) are for motion and expressive states only. The logo itself always looks **right**.
- **Don't:** stretch or squash it, move the lid or pupils off the gaze rule, change the pupil colour, outline it, use colours outside crimson, black and white, add effects to the flat versions, or rotate it.
