# Storefront study: fourteen shops, and what Raccoon Hub can use

Studied in December 2026: [Keychron](https://www.keychron.com/), [Razer](https://www.razer.com/), [Higround](https://higround.co/), [Starforge](https://starforgesystems.com/), [Fictioo](https://fictioo.com/), [SCUF](https://www.scufgaming.com/ww/en) and [XOTIC PC](https://xoticpc.com/) for gaming, then [DailyObjects](https://www.dailyobjects.com/), [Joseph Joseph](https://www.josephjoseph.com/), [Govee](https://us.govee.com/), [Philips Hue](https://www.philips-hue.com/en-in/products/all-products), [Nestasia](https://nestasia.in/), [Freedom Tree](https://freedomtree.in/) and [IKEA](https://www.ikea.com/in/en/) for the home.

The goal is a storefront that feels less cluttered and makes finds easier to reach. This document records how each shop shows products, arranges content and moves, then says what to use, change or skip. The [previews](previews/) show the chosen ideas on Raccoon Hub, with gaming setups and home finds in one site.

- [What to do first](#what-to-do-first)
- [How finds are organised](#how-finds-are-organised)
- [What the shops have in common](#what-the-shops-have-in-common)
- [Site by site](#site-by-site)
- [Motion](#motion)
- [Use, change or skip](#use-change-or-skip)
- [How each idea fits the current code](#how-each-idea-fits-the-current-code)
- [The preview pages](#the-preview-pages)
- [How this was measured](#how-this-was-measured)

> **Built on 23 December 2026** (branch `v3`). The site differs from the previews in three ways: only real finds are shown, a room stays hidden until three of its places have a find, and types are split a little finer (rugs and cushions, wallpaper and mirrors).

> **Changed on 24 December 2026.** The drawn rooms are replaced by the owner's photos. What the second look added: scene photos fill their frame, products sit beside the photo, and controls stay few. Sources: [Baymard on inspirational images](https://baymard.com/blog/inspirational-product-images-links) (people expect to reach every product they see in a room photo; phones need a visible marker because they have no hover), and [Google Research on first impressions](https://research.google/blog/users-love-simple-and-familiar-designs-why-websites-need-to-make-a-great-first-impression/) (simple, familiar pages are judged more attractive within a fraction of a second).

## What to do first

The live catalogue has seven finds, and none of them has a product type, level or structured specs filled in. Most ideas here help people sort through many products, so adding them all today would create clutter.

| When | Build | Why then |
| --- | --- | --- |
| Now | Facts on card hover, four facts first on a find, action bar that follows the page | Useful with seven finds |
| Now, by the owner | Fill in type, level and specs for each find | Every other idea reads these fields |
| At about 20 finds | Shelves on Home and Browse, short filter chips for each shelf | Below that, the plain grid is quicker. Show a shelf once it holds three finds |
| At about 5 finds for a room | Room pages and the room filter | An almost empty room looks unfinished |
| With home finds | Size next to an A4 sheet | Only useful for things that have to fit |
| With 3 levels of one type | Level switch and level comparison | Needs a budget, value and premium find of the same type |
| At about 30 finds | Finder | With fewer, the answers keep leading to the same finds |

Themed setups need enough finds to fill a room, about six each, and one drawing per theme.

## How finds are organised

There is one list of eight shelves, in two aisles of four. It has the same order in the menu, Home, Browse, the finder and the footer.

| Aisle | Shelf | Types on it |
| --- | --- | --- |
| Desk & gaming | Screens & play | Monitors, tablets, graphics cards, games |
| | Keys & mice | Mice, keyboards, desk mats |
| | Sound | Headphones |
| | Tidy desk | Cable care, cleaning |
| Around the home | Light | Lamps, floor lamps, light strips |
| | Decor | Plants, walls, rugs and cushions, vases |
| | Storage | Storage boxes, hooks, shoe racks |
| | Kitchen | Jars, mugs, dish racks, boards |

Five rooms are the second way in: Desk, Living room, Bedroom, Kitchen and Hallway. A room is a filter, not a shelf. A lamp sits on the Light shelf once and shows up in every room it suits.

- A find's type decides its shelf, so every find is on exactly one.
- A type also decides the rooms, and a single find can override that.
- Level (Budget, Value, Premium) and “good for” (Gaming, Wireless, Compact, No drilling) are filters, never shelves.
- Themed setups cut across shelves. They show finds together and do not sort them.

The live site uses Desk, Tech, Home and Fun. Moving to these shelves means giving each find a type, then mapping types to shelves and rooms.

## What the shops have in common

The seven gaming shops:

1. **A picture-led choice comes early.** Keychron, Higround, Fictioo and XOTIC PC put category pictures near the top. Razer's store page opens with a rail of twelve small category pictures.
2. **Rows have a purpose.** Products sit in groups with a heading, and the better ones add a line saying what the group is for.
3. **One thing is featured at a time.** Razer and Starforge use tabs with thumbnails, so a dozen themed products take the space of one.
4. **Filters stay close.** Keychron and XOTIC PC show counts beside each option. Starforge keeps a strip of chips on screen.
5. **Facts come before the story.** Product pages lead with a short row of specs and leave the long description for later.
6. **The main button follows you.** Keychron, Razer, Higround, Starforge, Fictioo and XOTIC PC all keep a bar with the main action on screen.
7. **Movement is short.** Most transitions last 200–300 ms, usually with the same curve: `cubic-bezier(.4, 0, .2, 1)`.

What makes them feel crowded is also shared: sale banners, chat bubbles, review tabs, stacked announcement bars and slides that move by themselves. Raccoon Hub has none of these, which is worth protecting.

The seven home stores add four more:

1. **Two ways in.** IKEA, Govee and Freedom Tree let you start from a product or from a room. Neither replaces the other.
2. **A small picture beside each kind.** DailyObjects, Joseph Joseph, Nestasia and IKEA put a row of small pictures above a listing, so you choose by looking.
3. **Products shown in use.** IKEA, Freedom Tree and Nestasia photograph them in rooms, which answers “how big is it?” and “what does it go with?”.
4. **Size is a main fact.** Freedom Tree puts material and measurements on the card and adds a drawing. IKEA has a Measurements section.

They share the same clutter: offer badges, coupon boxes, chat buttons and moving announcement bars.

## Site by site

### Keychron

| | |
| --- | --- |
| **Products** | Cards show a row of feature icons inside the photo. Hovering fades to a second photo. Listings can switch between grid and list. |
| **Content** | Slideshow, ten category pictures, a keyboard finder banner, one product row, customer setups, alternating picture and text rows, three blog cards. |
| **Finding things** | The strongest of the seven. The Keyboards menu pairs each series with its features. Listings have size chips on top, filters with counts on the left, and “Showing 12 of 35” with a Show more button. |
| **Motion** | 500 ms photo fade, 400 ms for most entrances, a 40-second logo loop and a 4-second slide timer. |
| **Works** | You can start from a shape, a feature or a series and reach the same product. |
| **Clutters** | A long home page (7,396 px), a sale bar and a chat button. |

### Razer

| | |
| --- | --- |
| **Products** | Picture, name, a short feature list and one button. |
| **Content** | One large slide at a time, a tabbed area for themed collections, tall story tiles and three guide tiles. The shortest home page measured (4,117 px). |
| **Finding things** | The store page opens with a rail of category pictures, then rows with a heading and one line of explanation. The next card always peeks in. |
| **Motion** | Very little: 200–500 ms. The slideshow has a visible pause button. |
| **Works** | Tabs with thumbnails show four themed collections in one space. |
| **Clutters** | Gift labels on most cards in a row, so none of them stands out. |

### Higround

| | |
| --- | --- |
| **Products** | Square framed cards, four in a row, with a layout label and a quick-add button. |
| **Content** | Full-width opening slides, one line of numbers, product row, five category pictures, story tiles, creator videos. |
| **Finding things** | The menu puts links on the left and pictures on the right. Filter and sort bars start closed, which keeps listings calm. |
| **Motion** | The fastest hover: a 150 ms fade. Opening slides run on 8–12 second timers with progress bars. |
| **Works** | One strict card frame lets very colourful products sit together. |
| **Clutters** | Twelve videos and more than 7 MB of images on the home page. |

### Starforge

| | |
| --- | --- |
| **Products** | The best feature area of the seven. A large product overlaps its panel, with a name, a short story and two buttons. Thumbnails below switch between 18 themes. |
| **Content** | Featured bundles, three series, press quotes, accessories, reviews and numbered questions. |
| **Finding things** | A strip of filter chips stays on screen. Core, Pro and Elite tabs swap the specs inside one card. |
| **Motion** | The outgoing panel hides in 250 ms while the picture changes over 300 ms with `cubic-bezier(.8, 0, .6, 1)`. |
| **Works** | Numbered points on a product photo explain the parts. A “New to PCs?” section helps beginners. |
| **Clutters** | Eighteen tabs are too many to scan. Tiny monospaced labels are hard to read. |

### Fictioo

| | |
| --- | --- |
| **Products** | Large cards, three in a row, with buttons to change how many fit. |
| **Content** | Category pictures, bestsellers with tabs, short videos, new arrivals, customer desks and free tools such as a desk planner. |
| **Finding things** | Bestseller tabs replace several rows. Product pages suggest items that complete the set. |
| **Motion** | Each section slides in over 600 ms as you scroll, with blinking and bobbing loops. |
| **Works** | The tools give people a reason to return that is not a sale. |
| **Clutters** | Scroll effects left blank and half-faded areas in the captures. Text over busy photos is hard to read. |

### SCUF

| | |
| --- | --- |
| **Products** | Tall dark tiles with the name on top and the controller at the bottom, three and a bit per view. |
| **Content** | Products first, then two large story tiles over three smaller ones, then one wide “customise” banner. |
| **Finding things** | Grouped by the console you own, which is the first thing a buyer knows. |
| **Motion** | 200–300 ms colour and opacity changes. No reduced-motion rules were found. |
| **Works** | The two-over-three tile layout gives stories a clear order of importance. |
| **Clutters** | The PS5 page has two screens of banners before any product, then a sale pop-up over the content. |

### XOTIC PC

| | |
| --- | --- |
| **Products** | Cards four in a row with a quick view button. Hovering changes the photo and grows it by 3%. |
| **Content** | One product centred between two short blocks of text, category cut-outs, how it is made, reviews, articles. |
| **Finding things** | Filters include the games you play. A “Not sure? Find my PC” link sits at the top of listings. |
| **Motion** | 250–300 ms on cards. Glint effects loop every 3–5 seconds. |
| **Works** | A quick specs panel, then a sticky row of section links on a very long product page. |
| **Clutters** | The heaviest pages: a 13,706 px product page with a review tab, chat button and stock pulses. |

### DailyObjects

| | |
| --- | --- |
| **Products** | Four per row with colour dots. The product page keeps the photos in place while the facts scroll. |
| **Content** | “Shop by category” is three small tabs over one row of four pictures. Collection cards carry a name and one line. |
| **Finding things** | The menu puts a picture above each group with three or four links and “View all”. Work Essentials is only six round pictures. Listings start with sub-type pictures, and one Filters button stays on screen. |
| **Motion** | Tabs change colour in 150–300 ms. The filter column slides in over 225 ms while the cards shrink. Sections rise over 1,000 ms on scroll. |
| **Works** | A wide range never looks wide, because only four things show at once. |
| **Clutters** | A gift banner, holiday badges and an 80-second moving line of text. Scroll entrances left blank areas in the captures. No reduced-motion rules were found. |

### Joseph Joseph

| | |
| --- | --- |
| **Products** | Four per row on light grey with colour dots. |
| **Content** | A centred title, two lines of text with “Read more”, then the products. |
| **Finding things** | Menu names are household jobs: Laundry, Cookware, Cleaning & Washing Up, Storage & Organisation. Storage is then split by place, with round pictures for Wardrobe, Shoe racks, Cupboard and Drawer. |
| **Motion** | 150–600 ms, some with a springy curve, `cubic-bezier(.175, .885, .32, 1.275)`. 87 reduced-motion rules. |
| **Works** | You look for the job, not for the product name. |
| **Clutters** | A sale bar, discount badges, a sale tile inside the grid, chat and rewards buttons, and a shipping pop-up over the whole page. |

### Govee

| | |
| --- | --- |
| **Products** | Dark cards with a room photo. Pointing at one grows the photo to 1.1 times over 220 ms. |
| **Content** | “Make Every Part of Your Home Feel Special” is one tall room picture beside three smaller ones. |
| **Finding things** | The Shop By Room menu has eight room pictures. A room page asks “Which moment are you lighting up?” and its tabs change a large scene and the products in it together. Picture chips for each kind follow, for people who already know. |
| **Motion** | 150 ms on tabs, then a 500–1,000 ms fade after the tap. 16 reduced-motion rules. |
| **Works** | A mood such as “After Dark” is easier to answer than a product type. |
| **Clutters** | Countdowns, discount badges, sold-out items and an 18,148 px product page. |

### Philips Hue

| | |
| --- | --- |
| **Products** | Only eight, in a calm list with short text and Compare boxes. |
| **Content** | Products first, folded guide questions below them. The shortest page of the fourteen (2,140 px). |
| **Finding things** | Filters show counts and include “Placement” by room. A ticked filter appears at the top as a tag you can remove, with “Clear all”. |
| **Motion** | 200–500 ms. Old cards dim while new ones load. 6 reduced-motion rules. |
| **Works** | A small catalogue that looks complete. The closest to Raccoon Hub in size. |
| **Clutters** | Very little. A long filter column for eight products is more than it needs. |

### Nestasia

| | |
| --- | --- |
| **Products** | Four per row, photographed in use. Styles are small pictures, not a drop-down. |
| **Content** | Large slide, a line of ten simple two-colour icons, then full-width scenes. |
| **Finding things** | Round sub-category pictures above the list. Folded filters include Shape, Style and Occasion. |
| **Motion** | 125–500 ms, with `cubic-bezier(.32, .72, 0, 1)`. 2 reduced-motion rules. |
| **Works** | One icon style makes ten categories read as one set. |
| **Clutters** | A coupon box, discount badges, codes in the banner, “NEW” on many menu links and two floating buttons. |

### Freedom Tree

| | |
| --- | --- |
| **Products** | Tall room photos, four per row, with material and size on the card. |
| **Content** | Style pages read like articles, with one large room picture. |
| **Finding things** | Menus are plain text columns with one picture. Furniture adds “Shop by room” and “Shop by style”. A sticky bar holds Filters and two or three quick chips. |
| **Motion** | 350 ms photo slide on hover, 200 ms for quick buttons. 84 reduced-motion rules. |
| **Works** | Sizes are rows with measurements and a drawing, so nothing is left to guess. |
| **Clutters** | A newsletter pop-up, a chat button and a 40-second moving announcement. |

### IKEA

| | |
| --- | --- |
| **Products** | Plain cut-out photo first. Hovering swaps to the same product in a room, in 200 ms. |
| **Content** | “Design inspiration” is a wall of room photos with one row of room names to filter it. |
| **Finding things** | Products and Rooms are separate menus. A room page starts with small pictures of each kind, then shows styled rooms with points on the photos and the products in them below. |
| **Motion** | Mostly 200 ms. Panels take 250 ms to open and 100 ms to close. 300 reduced-motion rules. |
| **Works** | Points on a room photo sell a whole idea and still lead to single products. |
| **Clutters** | Sale tiles, a chat button and very long pages (living room 13,747 px). |

## Motion

| Movement | Measured there | Used in the previews |
| --- | --- | --- |
| Card hover | Second photo fades in: Higround 150 ms, XOTIC PC 300 ms, Keychron 500 ms | Three facts rise over the photo, 200 ms |
| Tab or step change | Starforge: 250 ms out, 300 ms picture | New content slides 18 px from the side you chose, 240 ms |
| Level switch | Not measured | Marker slides 240 ms, facts swap with it |
| Room items | Not measured | Added, removed or swapped items drop in or lift out, 240 ms |
| Room lights | Govee: 500–1,000 ms fades | Glow fades up when you point at a room, 320 ms |
| Filtering | Not measured | Cards glide to their new place, 320 ms; new cards fade in, 200 ms |
| Questions | Not measured | Opens in 240 ms |
| Phone filters | Not measured | Sheet rises in 320 ms |
| Save | No equivalent | Counter hops once, 320 ms |
| Point label | IKEA has labels on its room photos; timing not measured | Name slides out beside the point, 160 ms |
| In its room | IKEA: 200 ms on hover; Freedom Tree: 350 ms | One switch fades every card, 200 ms |
| Aisle and room change | DailyObjects: 150–300 ms; Govee: 150 ms, then a 500–1,000 ms fade | New content slides 18 px, 240 ms |
| Section entrance | Fictioo: 600 ms on scroll; DailyObjects: 1,000 ms | Not used |
| Timed slides and moving text | Keychron 4 s, DailyObjects 5 s, Higround 8–12 s; moving lines of 40–80 s | Not used |

All preview timings use the site's own easing: `--ease-out` for movement and `--ease-pop` for the save counter and map points. 240 ms is new. It sits between `--dur-fast` (160 ms) and `--dur-base` (320 ms) and is an estimate to judge by eye on the Motion page. Add it as a token if these are built.

Rules to keep:

- Movement answers a tap, hover or key. Nothing starts by itself.
- Only position, scale and opacity change. The question fold is the one exception.
- With reduced motion on, everything changes at once.

## Use, change or skip

| Idea | From | Decision | On Raccoon Hub |
| --- | --- | --- | --- |
| Category pictures after the opening | Keychron, Higround, Fictioo | Use | Four shelf tiles that also work as tabs |
| Small tabs over one row of four | DailyObjects | Use | Desk & gaming or Around the home |
| Rooms beside products | IKEA, Govee, Freedom Tree | Use | A Rooms page, a room filter and the first finder question |
| Points on a room picture | IKEA | Use | On Home and Rooms. The list beside it lights up with the point |
| Mood tabs for a room | Govee | Use | Slow Sunday or Film night for the living room |
| Picture beside each kind | Joseph Joseph, DailyObjects, Nestasia, IKEA | Change | Small pictures inside the type chips of an open shelf |
| Room photo on hover | IKEA, Freedom Tree | Change | One switch for the whole list, which also works on phones |
| Size drawing | Freedom Tree, IKEA | Change | To scale beside a sheet of A4 |
| Menu named after jobs | Joseph Joseph | Change | One line under each shelf says what it is for |
| Shop by style | Freedom Tree | Later | Needs a style for each find |
| Compare boxes on every card | Philips Hue, IKEA | Skip | Level comparison already covers this |
| Themed setups | Razer, Starforge, Fictioo | Use | Nine drawn setups with their own area, menu entry and pages |
| Rows with one line of purpose | Razer | Use | Browse shows a row for each shelf |
| Rail of small category pictures | Razer | Change | Shelf names stay on screen as tabs |
| Sticky filter chips | Starforge | Change | One row of chips that belongs to the open shelf |
| Filters with counts | Keychron, XOTIC PC | Use | Options with no matches switch off |
| Progress with Show more | Keychron | Use | On long lists only, in place of page numbers |
| Second photo on hover | Keychron, Higround, XOTIC PC | Change | Three facts, because each find has one photo |
| Level tabs inside one card | Starforge | Change | Budget, Value for money, Premium |
| Numbered points on a photo | Starforge | Change | Numbered points in a drawn room |
| Changing parts before you buy | SCUF, Starforge | Change | Swap an item and see it on the desk |
| Quick specs, then section links | XOTIC PC | Use | Four facts, then sticky links |
| Bar that follows the page | Six of the seven | Change | View on Amazon and Save, with no price |
| Finder | Keychron, XOTIC PC | Change | A box of finds that empties as you answer. No answer leads to nothing |
| Numbered questions | Starforge | Use | Closed by default |
| Two-over-three story tiles | SCUF | Later | Needs more journal articles |
| Search by favourite game | XOTIC PC | Skip | Does not fit a mixed catalogue |
| Slides on a timer, scroll entrances, glints, moving text | Several | Skip | Distracting, and scroll entrances were already removed here |
| Prices, discounts, stock labels, star ratings | Most | Skip | Out of scope in `context/project-overview.md` |
| Videos, chat, pop-ups, sign-up forms | Several | Skip | The main source of clutter |

## How each idea fits the current code

| Idea | Where | Data needed | Size |
| --- | --- | --- | --- |
| Facts on card hover | `ProductCard.tsx`, `src/index.css` | `specs` | Small |
| Shelf tabs and chips | `Storefront.tsx`, `src/lib/discovery.ts` | `productType`, `tier`, shelf mapping | Medium |
| Show more with progress | `Storefront.tsx`, replaces `Pagination` | None | Small |
| Four facts first, action bar | Quick View | `specs` | Small to medium |
| Counts on every chip | `src/lib/discovery.ts` | `productType`, `tier` | Small |
| Filter glide | `useLayoutMorph` already moves cards on resize | None | Medium |
| Shelf tiles with finds below | New section, uses `shelves()` | One picture per shelf | Medium |
| Room filter | `src/lib/discovery.ts`, `Storefront.tsx` | Types mapped to rooms, with an override for each find | Small to medium |
| Rooms page with points | New route, uses the collections API | A room for each collection, a position for each find | Large |
| Size beside A4 | Quick View | Width and height in cm | Small |
| Themed setups list | New page, uses the collections API | Published collections, one drawing each | Medium |
| Setups on Home | New section, uses the collections API | Published collections | Small |
| Level switch | New section, uses `tier` | Three levels of one type | Medium |
| Browse panel | `SiteChrome.tsx` | Type counts | Medium |
| Finder | New route, or part of Scout | `productType`, `tier`, a few tags | Large |
| One setup: steps, swaps, lights | Collection page | For each place in the room: the finds that fit, step, reason and position | Large |
| Full page for a find | `/find/:slug` opens Quick View today | None | Large, and changes how Back works |

Two choices need the owner. The previews show a find as a full page, while the site opens Quick View. They also put the finder on its own page, while Scout could ask the same questions.

## The preview pages

Open [previews/index.html](previews/index.html) in a browser, or start the `storefront-previews` launch configuration for `http://127.0.0.1:8770/`. **Idea notes** in the top bar shows where each part came from.

| Page | Shows |
| --- | --- |
| [Home](previews/home.html) | Two aisles of four shelves, five rooms with points, finder start, level switch, journal |
| [Browse](previews/browse.html) | A row for each shelf, shelf tabs that stay on screen, chips for the open shelf, grid and list, saved finds |
| [Rooms](previews/room.html) | Five rooms, their moods, a picture and list that point at each other, and everything that suits the room |
| [Setups](previews/setups.html) | Nine themed setups by room, and a table when a room has more than one |
| [One setup](previews/setup.html) | The clean desk. Add the room in three steps, swap items, turn the lights off, save it all. Also [Midnight heist](previews/setup.html?id=heist), [Red arcade](previews/setup.html?id=arcade) [The raccoon den](previews/setup.html?id=den), [Slow Sunday](previews/setup.html?id=sunday), [Film night](previews/setup.html?id=film), [Lights out](previews/setup.html?id=dusk), [The open shelf](previews/setup.html?id=shelf) and [Out the door](previews/setup.html?id=out) |
| [Find](previews/find.html) | Four facts, section links, action bar, the rooms it fits, finds from the same room. [This lamp](previews/find.html?id=l2) also compares levels and shows its size |
| [Finder](previews/finder.html) | Starts with the room. Up to four questions, one main result with reasons, close matches and a room it fits |
| [Motion](previews/motion.html) | Every movement with a Play button |

- The previews are separate from the storefront and change nothing on it.
- Seven finds are the ones already public on the live site, with facts from their listings and photos loaded from Amazon. The other 32 are made-up samples, marked “Sample”.
- 28 samples and the shelf and room signposts use placeholder photos from [Unsplash](https://unsplash.com/license), which are free to use. The pages link to them and nothing is saved here. They show the kind of thing, and some show real branded products, so replace them before anything goes live. The other four samples use drawings.
- The rooms are original drawings. Real finds appear in them as simple stand-ins, not as product pictures.
- Swapped items are remembered in this browser only.
- Filters, saved finds and search work, but saved finds use their own storage. “View on Amazon” does nothing.
- The opening is a still version. The real animated wordmark would stay.
- The pages need `npm ci` to have been run for the fonts, and a connection for the photos. Without one, drawings take their place.

## How this was measured

- **Layout, motion and page length:** a script opened the home, listing and product pages of six shops in Chrome at 1440 × 900, read their styles and running animations, and took screenshots. Phone screens were captured separately.
- **[REA](https://github.com/morluto/rea):** used on the same six home pages to record what loaded. REA is mainly for programs and scripts. It confirmed the pages loaded but did not describe layout or motion, so those findings come from the script and from looking at the pages.
- **SCUF:** returned “not found” to the automated browser, so it was viewed page by page in the Claude app's own browser. Its home, PS5 and customise pages were seen. One controller builder link was broken and another did not finish loading, so the builder is not covered.
- **Menus and finders:** menus were seen on Keychron, Razer, Higround and Starforge. The finders were not completed on any site.
- **Timing:** taken from each site's styles and running animations on those pages. Rows marked “not measured” were seen but not timed.

Home page weight in the first few seconds, counting only files that reported their size. Real totals are higher.

| | Requests | Scripts | Images |
| --- | --- | --- | --- |
| Keychron | 513 | 2.8 MB | 2.7 MB |
| Razer | 194 | 1.6 MB | 2.3 MB |
| Higround | 447 | 2.0 MB | 7.2 MB |
| Starforge | 167 | 1.7 MB | 0.8 MB |
| Fictioo | 335 | 1.8 MB | 1.0 MB |
| XOTIC PC | 490 | 2.9 MB | 2.5 MB |

The home stores, in the second half of the study:

- **Layout, motion and page length:** the same script and window size, on the home, listing and product pages of six stores. REA was run on the same six and again only confirmed what loaded.
- **Nestasia:** blocked the script, so it was viewed in the Claude app's own browser.
- **Joseph Joseph:** a shipping pop-up covered the pages. The home page and one listing were seen; the product page was only partly seen.
- **IKEA:** the points were counted (113 on the living room page), but their labels could not be opened, so that timing is missing.
- **Reduced-motion rules:** counted in the style sheets that could be read. A count shows that a store thought about it, not how well it works.

Only ideas and patterns were taken. No code, pictures, logos, fonts or text from these sites is in this folder, and their screenshots were not added to the repository.
