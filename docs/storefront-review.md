# Raccoon Hub storefront review

**27 December 2026 · Design research**

Start with the Desk and Living Room covers. Then test whether seeing a product in a real setup makes it easier to choose. The following proposals are independent design ideas for an affiliate catalog.

## Evidence

Read-only review using the [REA](https://github.com/morluto/rea) evidence method. The middle column records public page content returned during the review. The last column is a proposal. Follow each site link to inspect the named section. Campaigns, locales and inventory can change. Confidence is high for the observed text and link structure. Visual quality across devices, actual conversion, live interactions and backend behavior were not measured. The Fictioo product and Freedom Tree collection pages were unavailable, so their observations use the homepages only.

| Storefront | Observed on the public page | Application to Raccoon Hub |
|---|---|---|
| [Keychron](https://www.keychron.com/) | Type links include compact, ergonomic and hot-swappable keyboards. | Put two useful, populated attributes beside keyboard filters. |
| [Razer](https://www.razer.com/) | [Mouse results](https://www.razer.com/shop/mice/gaming-mice) expose compare checkboxes and describe moving focus into the comparison area. | Let visitors select two mice directly in Browse and view differences. |
| [Higround](https://higround.co/) | The Basecamp feature pairs a model with one concrete benefit of its function row. | Give the featured setup one reason to explore it. |
| [Starforge Systems](https://starforgesystems.com/) | Search suggestions combine model, graphics, processor and memory. | Use the same short spec order for every result of one type. |
| [Fictioo](https://fictioo.com/) | Categories name specific accessories such as controller holders, desk mats and headphone stands. | Use product nouns inside Tidy Desk so visitors can tell what belongs there. |
| [SCUF](https://www.scufgaming.com/ww/en) | Controller promotions identify their target platform alongside the model. | Show verified compatibility before opening a find when it affects fit. |
| [XOTIC PC](https://xoticpc.com/) | PC and laptop menus each offer relevant guided help. | Open Help me choose with the current category already selected. |
| [DailyObjects](https://www.dailyobjects.com/) | The category area groups Tech, Bags and Work Essentials before individual accessory types. | Keep broad groups inside Browse and show concrete examples under each. |
| [Joseph Joseph](https://www.josephjoseph.com/) | Product names describe functions such as folding handles and expandable racks. | Write a short practical benefit for a home find when supported by its facts. |
| [Govee](https://us.govee.com/) | The page includes lighting by use, including room ambience and home theater. | Offer a goal such as softer TV lighting alongside product types when matching finds exist. |
| [Philips Hue India](https://www.philips-hue.com/en-in/products/all-products) | The catalog includes a buying guide with Alexa and Google Home questions. | Add a short compatibility note near smart lights only where verified. |
| [Nestasia](https://nestasia.in/) | The homepage includes a Shop by Video section. | Test discovery through a marked still photo first. Video would need its own performance and editorial budget. |
| [Freedom Tree](https://freedomtree.in/) | Named seasonal and home collections appear in navigation. | Give related finds a shared setup name and a consistent photo treatment. |
| [IKEA India](https://www.ikea.com/in/en/) | Essentials bundles and customer looks present products in context. | Connect a room scene to individual pieces and the existing Save all action. |

## Suggested first release

### 1. Make Rooms feel like one collection

[RoomPhoto](../src/pages/Rooms.tsx#L52) falls back to a product collage when no setup is available. This explains why Desk and Living Room look unrelated in the preview. Publish one Living Room setup with a wide, warm interior photo, using owned or licensed photography. Match the existing 4:3 Desk crop and caption alignment. Keep product count secondary. If photography is unavailable, use a deliberate still life on a single neutral background. Keep the current single header.

### 2. Let visitors explore Midnight Heist from home

Move the existing [featured setup](../src/components/HomeSetups.tsx#L26) directly after the hero using the [home section order](../src/pages/Storefront.tsx#L63). Keep the hero’s Browse shortcut. Show up to three numbered markers linked to three matching product names. Reuse the [setup detail interaction](../src/pages/Setups.tsx#L106). On mobile, tapping a marker highlights its row below the photo. Keyboard users can reach the same products by name. Keep the full setup link and existing save flow. If markers are missing, show the ordinary linked photo.

### 3. Make Browse useful for decisions

[Card summaries](../src/lib/discovery.ts#L43) take the first two short values. Pick consistent facts per product type, for example connection and weight for mice. Omit missing values. Keep one product per row and place a Compare action near the title, separate from Save. Reuse [CompareFinds](../src/components/CompareFinds.tsx#L13) for two to four comparable products and its differences filter. Preserve filters and scroll on return. Hide comparison when fewer than two compatible finds have specs.

## How to decide whether to keep it

Try two tasks on phone and desktop with the current and proposed layouts. Ask visitors to find a lamp for a living room and to pick between two mice. Record whether they finish without hints, their first click, and where they backtrack. Test one change at a time with the same products. Check that keyboard focus, the mascot and sticky controls never obscure an action. Measure outbound clicks separately from saves. Neither proves a purchase.
