// Preview data. `live: true` finds are the seven products already public on the storefront, with facts copied
// from their own listings there. Every other find is a made-up sample (the brands do not exist).
const AMZ = id => `https://m.media-amazon.com/images/I/${id}`;
const FINDS = [
  { id: 'legion', live: true, stand: 'monitor', title: 'Lenovo Legion R27qe Gen 2', brand: 'Lenovo', type: 'Monitor', photo: AMZ('713+epP-MnL._SL1500_.jpg'), tags: ['Gaming'],
    blurb: 'A 27-inch QHD monitor with a fast panel and a stand that tilts, swivels, pivots and changes height.',
    specs: [['Screen', '27-inch QHD IPS'], ['Refresh rate', '200Hz'], ['Response time', '0.5ms (MPRT)'], ['Stand', 'Tilt, swivel, pivot, height'], ['Colour', '99% sRGB, 90% DCI-P3'], ['Ports', '2x HDMI 2.1 TMDS, 1x DisplayPort 1.4'], ['Adaptive sync', 'FreeSync, VESA, G-SYNC Compatible'], ['Brightness', '400 nits'], ['Aspect ratio', '16:9'], ['Surface', 'Anti-glare'], ['Warranty', '3 years limited']],
    box: ['Monitor with stand', 'DisplayPort cable (1.8 m)', 'Power cable (1.8 m)', 'Quick setup guide', 'Warranty booklet'] },
  { id: 'g304', live: true, stand: 'mouseDark', title: 'Logitech G304 Lightspeed', brand: 'Logitech G', type: 'Mouse', photo: AMZ('51VpABY-b6L._SL1500_.jpg'), tags: ['Gaming', 'Wireless'],
    blurb: 'A light wireless mouse that runs for up to 250 hours on one AA battery and stores its own receiver.',
    specs: [['Connection', 'Lightspeed wireless'], ['Weight', '99 g'], ['Battery life', '250 hours (1 AA)'], ['Sensor', 'HERO optical'], ['Max DPI', '12,000'], ['Buttons', '6, programmable'], ['Report rate', '1 ms'], ['Colour', 'Black']] },
  { id: 'pulsefire', live: true, stand: 'mat', title: 'HyperX Pulsefire Mat', brand: 'HyperX', type: 'Desk mat', photo: AMZ('61YtZH9+TDL._SL1500_.jpg'), tags: ['Gaming'],
    blurb: 'A medium cloth-top mouse mat with stitched edges and a rubber base that stays put.',
    specs: [['Size', 'Medium'], ['Base', 'Non-slip rubber'], ['Edges', 'Flush, anti-fray stitching'], ['Colour', 'Black']] },
  { id: 'cmf', live: true, stand: 'hpDark', title: 'CMF by Nothing Headphone Pro', brand: 'CMF', type: 'Headphones', photo: AMZ('71BJ97yWYgL._SL1500_.jpg'), tags: [],
    blurb: 'Over-ear headphones with a personal sound profile and spatial audio.',
    specs: [['Style', 'Over-ear'], ['Impedance', '16 ohms'], ['Audio', 'Personal profile, spatial'], ['Colour', 'Dark grey']] },
  { id: 'rtx', live: true, stand: 'tower', title: 'ASUS Prime RTX 5080 EVO', brand: 'ASUS', type: 'Graphics card', photo: AMZ('814lQWaeAzL._SL1500_.jpg'), tags: ['Gaming'],
    blurb: 'A 16GB graphics card for people building or upgrading their own PC.',
    specs: [['Memory', '16GB GDDR7'], ['Clock speed', '2685 MHz'], ['Chip', 'GeForce RTX 5080'], ['Ports', '1x HDMI 2.1b, 3x DisplayPort 2.1b']] },
  { id: 'ipad', live: true, stand: 'tablet', title: 'Apple iPad 11″, A16 chip', brand: 'Apple', type: 'Tablet', photo: AMZ('61kMIKm23VL._SL1500_.jpg'), tags: ['Wireless'],
    blurb: 'An 11-inch tablet for reading, notes, video and light work.',
    specs: [['Screen', '11 inches'], ['Storage', '128 GB'], ['Resolution', '2360 x 1640'], ['Chip', 'A16']] },
  { id: 'wallpaper', live: true, stand: 'panel', title: 'Cement Grey Wallpaper', brand: 'Generic', type: 'Walls', photo: AMZ('61pTTfGnF7L._SY355_.jpg'), tags: [],
    blurb: 'Peel-and-stick vinyl with a concrete look for walls, cabinets and backdrops.',
    specs: [['Size', '60 x 300 cm'], ['Material', 'Vinyl'], ['Fixing', 'Self-adhesive'], ['Style', 'Concrete']] },

  { id: 'm1', title: 'Dabba Click M1', brand: 'Dabba', type: 'Mouse', art: 'mouseBasic', tier: 'budget', tags: ['Wireless'], blurb: 'A plain wireless mouse that does the basics and runs for months on one AA cell.',
    specs: [['Connection', '2.4 GHz wireless'], ['Weight', '78 g'], ['Battery life', '12 months (1 AA)'], ['Sensor', 'Optical'], ['Max DPI', '1,600'], ['Buttons', '3']] },
  { id: 's2', title: 'Tanuki Swift S2', brand: 'Tanuki', type: 'Mouse', art: 'mouseValue', tier: 'value', tags: ['Gaming', 'Wireless'], blurb: 'Most of what a pricey gaming mouse offers, without the flagship extras.',
    specs: [['Connection', '2.4 GHz, Bluetooth'], ['Weight', '95 g'], ['Battery life', '250 hours (1 AA)'], ['Sensor', 'Optical, 12K'], ['Max DPI', '12,000'], ['Buttons', '6']] },
  { id: 'apex', title: 'Kestrel Apex Pro', brand: 'Kestrel', type: 'Mouse', art: 'mousePro', tier: 'premium', tags: ['Gaming', 'Wireless'], blurb: 'Very light, very fast and charged by USB-C.',
    specs: [['Connection', '2.4 GHz, Bluetooth, USB-C'], ['Weight', '54 g'], ['Battery life', '90 hours'], ['Sensor', 'Optical, 36K'], ['Max DPI', '36,000'], ['Buttons', '5']] },
  { id: 'k1', title: 'Dabba Type K1', brand: 'Dabba', type: 'Keyboard', art: 'kbFull', tier: 'budget', tags: [], blurb: 'A quiet full-size keyboard with a number pad and nothing to set up.',
    specs: [['Layout', 'Full size, 104 keys'], ['Switches', 'Membrane'], ['Connection', 'USB-A cable'], ['Backlight', 'None'], ['Weight', '480 g'], ['Hot-swappable', 'No']] },
  { id: 'tappy', title: 'Tanuki Tappy 75', brand: 'Tanuki', type: 'Keyboard', art: 'kb75', tier: 'value', tags: ['Wireless', 'Compact'], blurb: 'A compact mechanical board with switches you can swap yourself.',
    specs: [['Layout', '75%, 82 keys'], ['Switches', 'Linear, red'], ['Connection', 'USB-C, Bluetooth'], ['Backlight', 'White'], ['Weight', '760 g'], ['Hot-swappable', 'Yes']] },
  { id: 'forge', title: 'Kestrel Forge 65', brand: 'Kestrel', type: 'Keyboard', art: 'kb65', tier: 'premium', tags: ['Wireless', 'Compact'], blurb: 'A heavy aluminium case, pre-lubed switches and a deep, soft sound.',
    specs: [['Layout', '65%, 68 keys'], ['Switches', 'Tactile, pre-lubed'], ['Connection', 'USB-C, Bluetooth, 2.4 GHz'], ['Backlight', 'RGB, per key'], ['Weight', '1,450 g'], ['Hot-swappable', 'Yes']] },
  { id: 'h1', title: 'Dabba Tune H1', brand: 'Dabba', type: 'Headphones', art: 'hpWired', tier: 'budget', tags: ['Compact'], blurb: 'Light wired headphones for calls and classes, with a microphone on the cable.',
    specs: [['Style', 'On-ear'], ['Connection', '3.5 mm cable'], ['Noise cancelling', 'No'], ['Microphone', 'On the cable'], ['Weight', '140 g'], ['Battery life', 'Not needed']] },
  { id: 'q30', title: 'Tanuki Hush Q30', brand: 'Tanuki', type: 'Headphones', art: 'hpValue', tier: 'value', tags: ['Wireless'], blurb: 'Noise cancelling and two days of battery without the flagship extras.',
    specs: [['Style', 'Over-ear'], ['Connection', 'Bluetooth 5.3, 3.5 mm'], ['Noise cancelling', 'Yes'], ['Microphone', 'Built in'], ['Weight', '255 g'], ['Battery life', '50 hours']] },
  { id: 'aria', title: 'Kestrel Aria X', brand: 'Kestrel', type: 'Headphones', art: 'hpPro', tier: 'premium', tags: ['Wireless'], blurb: 'The quietest of the three, with eight microphones and a fold-flat case.',
    specs: [['Style', 'Over-ear'], ['Connection', 'Bluetooth 5.4, USB-C, 3.5 mm'], ['Noise cancelling', 'Yes, adaptive'], ['Microphone', 'Built in, 8 mics'], ['Weight', '250 g'], ['Battery life', '30 hours']] },
  { id: 'plant', title: 'Levitating Desk Plant Pot', brand: null, type: 'Plants', art: 'plant', tags: [], blurb: 'A tiny plant that floats above its base.', specs: [['Floats by', 'Magnets'], ['Goes on', 'Any flat desk']] },
  { id: 'tray', title: 'Under-Desk Cable Tray', brand: null, type: 'Cable care', art: 'tray', tags: [], blurb: 'Hides the spaghetti and keeps your power strip off the floor.', specs: [['Fits', 'Under the desk'], ['Holds', 'Cables, power strip']] },
  { id: 'bandit', title: 'Raccoon Cable Organiser', brand: null, type: 'Cable care', art: 'bandit', tags: ['Compact'], blurb: 'A small masked bandit that guards your charging cables.', specs: [['Holds', 'Charging cables'], ['Shape', 'Raccoon']] },
  { id: 'putty', title: 'Keyboard Cleaning Putty', brand: null, type: 'Cleaning', art: 'putty', tags: ['Compact'], blurb: 'Squishes into every gap and lifts out the crumbs.', specs: [['Use on', 'Keyboards'], ['Works by', 'Press and lift']] },
  { id: 'sunrise', title: 'Sunrise Alarm Clock Lamp', brand: null, type: 'Lamp', art: 'lamp', tags: [], blurb: 'Wakes you with a slow, warm glow instead of a jolt.', specs: [['Wakes with', 'Light'], ['Goes on', 'Bedside table']] },
  { id: 'retro', title: 'Pocket Retro Console', brand: null, type: 'Games', art: 'handheld', tags: ['Gaming', 'Compact'], blurb: 'Classic games in something smaller than a phone.', specs: [['Size', 'Pocket'], ['Games', 'Classics']] },

  // Home. `size` is width and height in centimetres, used for the size drawing on the find page.
  { id: 'l1', title: 'Dabba Glow L1', brand: 'Dabba', type: 'Lamp', art: 'lampBasic', tags: ['Compact'], size: [22,34], tier: 'budget', blurb: 'A plain bedside lamp with a fabric shade and one switch.',
    specs: [['Height','34 cm'],['Power','Plug-in'],['Light','Warm white'],['Dimming','No'],['Bulb','E27, not included'],['Weight','900 g']] },
  { id: 'l2', title: 'Tanuki Dusk L2', brand: 'Tanuki', type: 'Lamp', art: 'lampDome', tags: ['Wireless','Compact'], size: [24,28], tier: 'value', blurb: 'A dome lamp you can carry from the sofa to the bedside.',
    specs: [['Height','28 cm'],['Power','USB-C, 12 hours'],['Light','Warm to cool white'],['Dimming','Tap, 3 steps'],['Bulb','Built in'],['Weight','780 g']] },
  { id: 'l3', title: 'Kestrel Halo L3', brand: 'Kestrel', type: 'Lamp', art: 'lampRing', tags: [], size: [30,41], tier: 'premium', blurb: 'A ring of light that fades through the evening by itself.',
    specs: [['Height','41 cm'],['Power','Plug-in'],['Light','White and colour'],['Dimming','Smooth, by app'],['Bulb','Built in'],['Weight','1,600 g']] },
  { id: 'floor', title: 'Reach-Over Floor Lamp', brand: null, type: 'Floor lamp', art: 'floorLamp', tags: ['No drilling'], size: [90,178], blurb: 'Leans over the sofa, so there is no need for a ceiling light.',
    specs: [['Height','178 cm'],['Reach','90 cm'],['Power','Plug-in']] },
  { id: 'strip', title: 'Stick-On Light Strip', brand: null, type: 'Light strip', art: 'strip', tags: ['Gaming','No drilling'], size: null, stand: 'stripOn', blurb: 'Hides behind a screen or under a shelf and lights the wall instead of your eyes.',
    specs: [['Length','3 m'],['Fixing','Self-adhesive'],['Power','USB-A']] },
  { id: 'cushion', title: 'Checked Cushion Cover', brand: null, type: 'Textiles', art: 'cushion', tags: ['No drilling'], size: [45,45], rooms: ['living', 'bedroom'], blurb: 'One loud square for a quiet sofa.',
    specs: [['Size','45 x 45 cm'],['Material','Cotton'],['Care','Machine wash']] },
  { id: 'rug', title: 'Striped Flatweave Rug', brand: null, type: 'Textiles', art: 'rug', tags: ['No drilling'], size: [230,160], blurb: 'Flat enough for a door to pass over, and it hides crumbs well.',
    specs: [['Size','160 x 230 cm'],['Material','Cotton'],['Care','Shake or vacuum']] },
  { id: 'vase', title: 'Ribbed Table Vase', brand: null, type: 'Vases', art: 'vase', tags: ['Compact'], size: [14,32], blurb: 'Looks finished with three dry stems and nothing else.',
    specs: [['Size','14 x 32 cm'],['Material','Stoneware'],['Holds water','Yes']] },
  { id: 'mirror', title: 'Round Wall Mirror', brand: null, type: 'Walls', art: 'mirror', tags: [], size: [60,60], rooms: ['living', 'bedroom', 'hall'], blurb: 'Sends window light back across the room.',
    specs: [['Size','60 cm across'],['Frame','Metal'],['Fixing','One screw']] },
  { id: 'basket', title: 'Rope Storage Basket', brand: null, type: 'Storage boxes', art: 'basket', tags: ['No drilling'], size: [38,32], rooms: ['living', 'bedroom', 'hall'], blurb: 'For blankets, toys and anything you want off the floor in ten seconds.',
    specs: [['Size','38 x 32 cm'],['Material','Cotton rope'],['Handles','Two']] },
  { id: 'box', title: 'Stacking Drawer Box', brand: null, type: 'Storage boxes', art: 'drawers', tags: ['Compact','No drilling'], size: [24,30], rooms: ['hall', 'desk'], blurb: 'Three small drawers for keys, post and spare batteries.',
    specs: [['Size','24 x 30 cm'],['Drawers','3'],['Stacks','Yes']] },
  { id: 'hooks', title: 'Five-Hook Rail', brand: null, type: 'Hooks', art: 'hooks', tags: [], size: [70,12], blurb: 'Coats, bags and an umbrella on one line.',
    specs: [['Size','70 x 12 cm'],['Hooks','5'],['Fixing','Two screws']] },
  { id: 'shoes', title: 'Two-Tier Shoe Rack', brand: null, type: 'Shoe racks', art: 'shoeRack', tags: ['No drilling'], size: [68,38], blurb: 'Six pairs in the space of a doormat.',
    specs: [['Size','68 x 38 cm'],['Holds','6 pairs'],['Material','Steel']] },
  { id: 'jars', title: 'Stacking Glass Jars', brand: null, type: 'Jars', art: 'jars', tags: ['Compact'], size: [30,18], blurb: 'See what is running out before you go shopping.',
    specs: [['Set of','3'],['Material','Glass, steel lids'],['Dishwasher','Jars only']] },
  { id: 'mugs', title: 'Two-Tone Mugs', brand: null, type: 'Mugs', art: 'mugs', tags: [], size: [22,10], blurb: 'A pair that looks good left out on a shelf.',
    specs: [['Set of','2'],['Holds','320 ml'],['Material','Stoneware']] },
  { id: 'dish', title: 'Fold-Flat Dish Rack', brand: null, type: 'Dish racks', art: 'dishRack', tags: ['No drilling'], size: [42,24], blurb: 'Dries the plates, then folds away and gives the counter back.',
    specs: [['Size','42 x 24 cm'],['Folded','4 cm thick'],['Material','Steel']] },
  { id: 'boards', title: 'Leaning Chopping Boards', brand: null, type: 'Boards', art: 'boards', tags: [], size: [26,38], blurb: 'Two boards that stand against the wall instead of filling a drawer.',
    specs: [['Set of','2'],['Size','26 x 38 cm'],['Material','Wood']] },
];

// Every type belongs to one shelf, so a find is never counted twice. Shelves sit in two aisles of four.
const AISLES = { desk: 'Desk & gaming', home: 'Around the home' };
const DEPTS = {
  screens: { aisle: 'desk', name: 'Screens & play', line: 'Monitors, tablets, games and what drives them.', art: 'monitor', types: ['Monitor', 'Tablet', 'Graphics card', 'Games'] },
  keys: { aisle: 'desk', name: 'Keys & mice', line: 'What your hands are on all day.', art: 'kb75', types: ['Mouse', 'Keyboard', 'Desk mat'] },
  sound: { aisle: 'desk', name: 'Sound', line: 'For music, calls and shutting out the room.', art: 'hpValue', types: ['Headphones'] },
  tidy: { aisle: 'desk', name: 'Tidy desk', line: 'For cables, crumbs and clutter.', art: 'tray', types: ['Cable care', 'Cleaning'] },
  light: { aisle: 'home', name: 'Light', line: 'Lamps and glow, for any room.', art: 'lampDome', types: ['Lamp', 'Floor lamp', 'Light strip'] },
  decor: { aisle: 'home', name: 'Decor', line: 'Green, texture and one loud thing.', art: 'vase', types: ['Plants', 'Walls', 'Textiles', 'Vases'] },
  storage: { aisle: 'home', name: 'Storage', line: 'A place for the things on the floor.', art: 'basket', types: ['Storage boxes', 'Hooks', 'Shoe racks'] },
  kitchen: { aisle: 'home', name: 'Kitchen', line: 'Good enough to leave out on the counter.', art: 'jars', types: ['Jars', 'Mugs', 'Dish racks', 'Boards'] },
};
const inAisle = a => Object.entries(DEPTS).filter(([, d]) => d.aisle === a);
// Rooms are a second way in. They never sort finds: the type says which rooms a find suits, and `rooms` on a find overrides it.
const PLACES = {
  desk: { name: 'Desk', line: 'Work by day, games by night.', of: 'the desk' }, living: { name: 'Living room', line: 'Where everyone ends up.', of: 'the living room' }, bedroom: { name: 'Bedroom', line: 'Low light and nothing on the floor.', of: 'the bedroom' },
  kitchen: { name: 'Kitchen', line: 'Everything in reach, nothing in the way.', of: 'the kitchen' }, hall: { name: 'Hallway', line: 'Shoes, keys, coat, out.', of: 'the hallway' },
};
const TYPE_ROOMS = { Tablet: ['desk', 'living', 'bedroom'], Games: ['desk', 'living'], Headphones: ['desk', 'living'], Lamp: ['desk', 'living', 'bedroom', 'hall'], 'Floor lamp': ['living', 'bedroom'], 'Light strip': ['desk', 'living', 'kitchen'], Plants: ['desk', 'living', 'bedroom', 'kitchen'], Walls: ['desk', 'living', 'bedroom'], Textiles: ['living', 'bedroom', 'hall'], Vases: ['living', 'bedroom', 'kitchen'], Hooks: ['hall'], 'Shoe racks': ['hall'], Jars: ['kitchen'], Mugs: ['kitchen'], 'Dish racks': ['kitchen'], Boards: ['kitchen'] };
const roomsOf = f => f.rooms ?? TYPE_ROOMS[f.type] ?? ['desk'];
const inPlace = k => FINDS.filter(f => roomsOf(f).includes(k));
const TAGS = ['Gaming', 'Wireless', 'Compact', 'No drilling'];
const TYPE_NAMES = { Monitor: 'Monitors', Tablet: 'Tablets', 'Graphics card': 'Graphics cards', Mouse: 'Mice', Keyboard: 'Keyboards', 'Desk mat': 'Desk mats', Lamp: 'Lamps', 'Floor lamp': 'Floor lamps', 'Light strip': 'Light strips', Textiles: 'Rugs & cushions' };
const TIERS = { budget: 'Budget', value: 'Value for money', premium: 'Premium' };
const TIER_SHORT = { budget: 'Budget', value: 'Value', premium: 'Premium' };
const byId = id => FINDS.find(f => f.id === id);
const deptOf = f => Object.keys(DEPTS).find(k => DEPTS[k].types.includes(f.type));
const inDept = k => FINDS.filter(f => deptOf(f) === k);
const typeName = t => TYPE_NAMES[t] ?? t;

// Themed setups. A slot is one place in the room: which finds can go there (the first shown is `on`), when it is
// added (step 1 to 3), why it is there, where it is drawn [x, y, scale, vertical scale] and where its number sits.
const KEYS = { s: 'keys', n: 'Keyboard', picks: ['k1', 'tappy', 'forge'], at: [525, 546, 1.75, .9], p: [549, 604] };
const MOUSE = { s: 'mouse', n: 'Mouse', picks: ['m1', 'g304', 's2', 'apex'], at: [975, 592, .55, .42], p: [1082, 612] };
const MAT = { s: 'mat', n: 'Desk mat', picks: ['pulsefire'], on: 0, at: [905, 511, 1.25, 1.25], p: [935, 664] };
const SCREEN = { s: 'screen', n: 'Screen', picks: ['legion'], on: 0, at: [580, 225, 2.2, 2.2], p: [985, 312] };
const TRAY = { s: 'tray', n: 'Cable care', picks: ['tray'], on: 0, at: [670, 674, 1.3, .8], p: [800, 752] };
const SETUPS = [
  { id: 'clean', room: 'desk', title: 'The clean desk', line: 'Daylight, one screen, no visible cables.', mood: ['Calm', 'Work'], rules: [['One odd thing', 'A single plant gets noticed. Five small things look like clutter.'], ['Off the surface', 'Headphones hang and cables go under, so the desk stays free.'], ['Short keyboard', 'No number pad means the mouse sits closer to you.']],
    slots: [{ ...SCREEN, step: 1, why: 'Everything else is placed around the screen, so it goes in first.' }, { ...KEYS, on: 1, step: 1, why: 'A shorter board leaves room for your mouse hand.' }, { ...MOUSE, on: 0, step: 1, why: 'No cable to drag across an empty desk.' },
      { ...TRAY, step: 2, why: 'The part nobody sees that makes the rest look tidy.' }, { s: 'sound', n: 'Headphones', picks: ['h1', 'q30', 'cmf', 'aria'], on: 1, step: 2, at: [1180, 262, 1, 1], p: [1356, 330], why: 'Hang them up and the desk stays empty.' },
      { ...MAT, step: 3, why: 'Marks the mouse area and stops it sliding.' }, { s: 'plant', n: 'Plant', picks: ['plant'], on: 0, step: 3, at: [355, 396, 1.15, 1.15], p: [542, 446], why: 'The one thing on the desk that does nothing. Keep it.' }] },
  { id: 'heist', room: 'desk', title: 'Midnight heist', line: 'City lights, a red glow and a fast machine.', mood: ['Gaming', 'Night'], rules: [['Light from behind', 'A glow behind the screen is easier on your eyes than a dark wall.'], ['One colour of light', 'Red everywhere looks planned. Every colour at once looks like a shop window.'], ['Show the machine', 'With a good graphics card, the case earns its place on the desk.']],
    slots: [{ ...SCREEN, step: 1, why: 'A 200Hz panel, so fast movement stays clear.' }, { s: 'tower', n: 'Graphics card', picks: ['rtx'], on: 0, step: 1, at: [300, 367, 1.35, 1.35], p: [528, 400], why: 'The part that decides how games look and run.' }, { ...MOUSE, on: 3, step: 1, why: 'The lighter it is, the less your hand works in a long session.' },
      { ...KEYS, on: 2, step: 2, why: 'Heavy enough to stay put when things get tense.' }, { s: 'sound', n: 'Headphones', picks: ['h1', 'q30', 'cmf', 'aria'], on: 3, step: 2, at: [1180, 421, 1.05, 1.05], p: [1374, 480], why: 'Quiet for you, and quiet for everyone asleep.' },
      { ...MAT, step: 3, why: 'Stitched edges, so late nights do not fray it.' }, { ...TRAY, step: 3, why: 'More power means more cables. Hide them.' }] },
  { id: 'arcade', room: 'desk', title: 'Red arcade', line: 'Bright red, big pixels, no serious business.', mood: ['Retro', 'Fun'], rules: [['Paint does the work', 'One strong wall and black gear. Nothing else has to shout.'], ['Keep a toy in reach', 'A console on the desk gets played. One in a drawer does not.'], ['Repeat the red', 'Red keys and red switches tie small things to the wall.']],
    slots: [{ s: 'game', n: 'Console', picks: ['retro'], on: 0, step: 1, at: [380, 437, .95, .95], p: [522, 470], why: 'The reason the room exists.' }, { ...SCREEN, step: 1, why: 'Big, sharp and good with anything you plug in.' }, { ...KEYS, on: 1, step: 1, why: 'Red accent keys that match the wall.' },
      { ...MOUSE, on: 2, step: 2, why: 'Six buttons for less than the flagship.' }, { s: 'sound', n: 'Headphones', picks: ['h1', 'q30', 'cmf', 'aria'], on: 1, step: 2, at: [1180, 180, 1.05, 1.05], p: [1378, 250], why: 'They look good on a hook against the red.' },
      { ...MAT, step: 3, why: 'A black block that keeps the desk grounded.' }, { s: 'clip', n: 'Cable care', picks: ['bandit'], on: 0, step: 3, at: [1230, 471, .75, .75], p: [1372, 508], why: 'A masked bandit to guard the chargers.' }] },
  { id: 'den', room: 'desk', title: 'The raccoon den', line: 'Concrete, soft light and somewhere to read.', mood: ['Cosy', 'Study'], rules: [['Texture before things', 'A rough wall makes a room feel finished with very little in it.'], ['Low light, two places', 'One lamp at eye level and one string above beat a ceiling light.'], ['Smaller screen', 'A tablet folds away, so the desk can go back to being a desk.']],
    slots: [{ s: 'wall', n: 'Wall', picks: ['wallpaper'], on: 0, step: 1, at: [420, 40, 3.8, 2.6], p: [1130, 104], why: 'Peel, stick, done. It changes the room more than anything else here.' }, { s: 'light', n: 'Lamp', picks: ['sunrise', 'l1', 'l2', 'l3'], on: 0, step: 1, at: [1150, 408, 1.15, 1.15], p: [1352, 470], why: 'Warm light at eye level, and a gentle way to wake up.' }, { s: 'screen', n: 'Screen', picks: ['ipad'], on: 0, step: 1, at: [630, 314, 1.7, 1.7], p: [934, 392], why: 'Enough for reading, notes and a film.' },
      { ...KEYS, on: 0, step: 2, why: 'Quiet keys for a quiet room.' }, { s: 'sound', n: 'Headphones', picks: ['h1', 'q30', 'cmf', 'aria'], on: 0, step: 2, at: [1230, 170, .95, .95], p: [1408, 236], why: 'Light enough to forget during long classes.' },
      { s: 'plant', n: 'Plant', picks: ['plant'], on: 0, step: 3, at: [345, 396, 1.15, 1.15], p: [532, 446], why: 'Something green against all that grey.' }, { s: 'clip', n: 'Cable care', picks: ['bandit'], on: 0, step: 3, at: [1010, 640, .62, .62], p: [1132, 672], why: 'Every den needs a raccoon.' }] },

  { id: 'sunday', room: 'living', title: 'Slow Sunday', line: 'Window light, one lamp and nowhere to be.', mood: ['Calm', 'Daylight'], rules: [['Light at three heights', 'A window, a tall lamp and something low. The room feels bigger for it.'], ['One pattern', 'The cushion is loud, so the sofa and the walls stay plain.'], ['A basket within reach', 'Tidying up should take ten seconds, not ten minutes.']],
    slots: [{ s: 'rug', n: 'Rug', picks: ['rug'], on: 0, step: 1, at: [200, 494, 6, 2.8], p: [330, 830], why: 'It pulls the sofa and the table together, so it goes down first.' }, { s: 'floor', n: 'Floor lamp', picks: ['floor'], on: 0, step: 1, at: [60, 150, 2.8, 2.8], p: [398, 338], why: 'Reaches over the arm, so you can read without the ceiling light.' }, { s: 'soft', n: 'Cushion', picks: ['cushion'], on: 0, step: 1, at: [552, 408, 1.05, 1.05], p: [657, 513], why: 'The only red thing on the sofa. That is why it works.' },
      { s: 'basket', n: 'Basket', picks: ['basket'], on: 0, step: 2, at: [1200, 571, 1.1, 1.1], p: [1310, 716], why: 'Blankets go in here when people come over.' }, { s: 'table', n: 'Table top', picks: ['vase', 'l2'], on: 0, step: 2, at: [700, 597, 1, 1], p: [876, 700], why: 'Tall and thin, so you can still see each other across the table.' },
      { s: 'plant', n: 'Plant', picks: ['plant'], on: 0, step: 3, at: [1215, 372, .95, .95], p: [1398, 470], why: 'Put it where the sun lands.' }] },
  { id: 'film', room: 'living', title: 'Film night', line: 'Lights down, screen up, phone away.', mood: ['Night', 'Gaming'], rules: [['Light the wall, not the room', 'A strip behind the screen is easier on your eyes than full dark.'], ['One small lamp', 'Enough to find the snacks. Not enough to reach the screen.'], ['A seat on the floor', 'Cushions turn a two-seat sofa into a room for six.']],
    slots: [{ s: 'strip', n: 'Light strip', picks: ['strip'], on: 0, step: 1, at: [510, 155, 2.9, 1.9], p: [800, 172], why: 'It sticks to the back of the screen, so all you see is the glow.' }, { s: 'light', n: 'Lamp', picks: ['l1', 'l2', 'l3', 'sunrise'], on: 1, step: 1, at: [352, 402, 1.08, 1.08], p: [460, 398], why: 'No cable, so it goes back to the bedroom afterwards.' }, { s: 'rug', n: 'Rug', picks: ['rug'], on: 0, step: 1, at: [200, 530, 6, 2.6], p: [330, 838], why: 'Half the seats are on the floor. Make it a soft one.' },
      { s: 'game', n: 'Console', picks: ['retro'], on: 0, step: 2, at: [1052, 446, .81, .81], p: [1208, 520], why: 'For the part after the film.' }, { s: 'sound', n: 'Headphones', picks: ['h1', 'q30', 'cmf', 'aria'], on: 1, step: 2, at: [1240, 190, .95, .95], p: [1410, 268], why: 'For the second film, when everyone else is asleep.' },
      { s: 'soft', n: 'Cushion', picks: ['cushion'], on: 0, step: 3, at: [1090, 612, 1.2, 1.1], p: [1210, 722], why: 'The best seat in the room.' }] },
  { id: 'dusk', room: 'bedroom', title: 'Lights out', line: 'Soft light, clear floor, early night.', mood: ['Calm', 'Night'], rules: [['One lamp, low down', 'Light below eye level tells you the day is over.'], ['Nothing on the floor', 'If it has a basket, it is not a mess.'], ['Bounce the window', 'A mirror facing the light makes mornings easier.']],
    slots: [{ s: 'light', n: 'Lamp', picks: ['sunrise', 'l1', 'l2', 'l3'], on: 2, step: 1, at: [315, 386, 1, 1], p: [492, 474], why: 'Tap it down in steps until you are ready to sleep.' }, { s: 'soft', n: 'Cushion', picks: ['cushion'], on: 0, step: 1, at: [810, 428, 1, 1], p: [910, 528], why: 'Makes the bed look made, even when it nearly is.' }, { s: 'rug', n: 'Rug', picks: ['rug'], on: 0, step: 2, at: [140, 552, 6.6, 2.35], p: [300, 830], why: 'The first thing your feet meet in the morning.' },
      { s: 'mirror', n: 'Mirror', picks: ['mirror'], on: 0, step: 2, at: [70, 100, 1.25, 1.25], p: [195, 225], why: 'It faces the window and hands the light back.' }, { s: 'basket', n: 'Basket', picks: ['basket'], on: 0, step: 3, at: [1318, 566, 1.25, 1.25], p: [1443, 726], why: 'For the clothes that live on the chair.' }, { s: 'plant', n: 'On the sill', picks: ['plant', 'vase'], on: 0, step: 3, at: [1330, 226, .87, .87], p: [1500, 318], why: 'One thing on the sill. Not five.' }] },
  { id: 'shelf', room: 'kitchen', title: 'The open shelf', line: 'Everything in sight, and it still looks tidy.', mood: ['Bright', 'Tidy'], rules: [['Show the good ones', 'Jars and mugs on the shelf. Everything odd goes behind a door.'], ['Give the counter back', 'If it folds or leans, it does not take up space.'], ['Light under the shelf', 'You need it on the chopping board, not on the ceiling.']],
    slots: [{ s: 'jars', n: 'Jars', picks: ['jars'], on: 0, step: 1, at: [470, 126, 1.2, 1.2], p: [590, 256], why: 'Same lids, different insides. That is the whole trick.' }, { s: 'dish', n: 'Dish rack', picks: ['dish'], on: 0, step: 1, at: [960, 373, 1.35, 1.35], p: [1095, 510], why: 'Out when you need it, flat when you do not.' }, { s: 'mugs', n: 'Mugs', picks: ['mugs'], on: 0, step: 2, at: [820, 144, 1.1, 1.1], p: [932, 262], why: 'The two you always use, where you always reach.' },
      { s: 'boards', n: 'Boards', picks: ['boards'], on: 0, step: 2, at: [420, 366, 1.35, 1.35], p: [555, 500], why: 'Leaning, not lying down.' }, { s: 'strip', n: 'Light strip', picks: ['strip'], on: 0, step: 3, at: [440, 346, 3.6, .08], p: [790, 356], why: 'It sticks to the underside, so no holes in the wall.' }, { s: 'plant', n: 'By the window', picks: ['plant', 'vase'], on: 0, step: 3, at: [168, 396, 1.15, 1.15], p: [360, 492], why: 'The one thing here that is not useful.' }] },
  { id: 'out', room: 'hall', title: 'Out the door', line: 'Shoes, keys, coat, gone.', mood: ['Quick', 'Tidy'], rules: [['A home for every hand', 'Coat, bag, keys, shoes. Four things, four places.'], ['Low and open', 'If you have to lift a lid, the shoes stay on the floor.'], ['A last look', 'A mirror by the door saves a trip back upstairs.']],
    slots: [{ s: 'hooks', n: 'Hooks', picks: ['hooks'], on: 0, step: 1, at: [560, 120, 2.3, 2.3], p: [1000, 262], why: 'At shoulder height, where your arm already is.' }, { s: 'shoes', n: 'Shoe rack', picks: ['shoes'], on: 0, step: 1, at: [610, 442, 1.75, 1.75], p: [964, 690], why: 'Open at the front, so shoes get put away.' }, { s: 'rug', n: 'Rug', picks: ['rug'], on: 0, step: 2, at: [60, 610, 3.6, 1.9], p: [420, 802], why: 'Catches the rain before the floor does.' },
      { s: 'mirror', n: 'Mirror', picks: ['mirror'], on: 0, step: 2, at: [1120, 74, 1.55, 1.55], p: [1275, 229], why: 'Teeth, hair, collar. Go.' }, { s: 'box', n: 'Drawers', picks: ['box'], on: 0, step: 3, at: [1300, 353, .95, .95], p: [1395, 444], why: 'Keys in the top one, always.' }, { s: 'light', n: 'Lamp', picks: ['sunrise', 'l1', 'l2', 'l3'], on: 1, step: 3, at: [1070, 351, .97, .97], p: [1108, 494], why: 'Left on low, so you never come home to the dark.' }] },
];
const setupsIn = k => SETUPS.filter(s => s.room === k);
const STEPS = ['Start', 'Settle in', 'The lot'];
const setupById = id => SETUPS.find(s => s.id === id);
const setupsWith = f => SETUPS.filter(s => s.slots.some(x => x.picks.includes(f.id)));
const setupFor = k => ({ screens: 'heist', keys: 'clean', sound: 'arcade', tidy: 'den', light: 'film', decor: 'sunday', storage: 'out', kitchen: 'shelf' })[k];

// Placeholder photos for the sample finds. They are linked from Unsplash (free licence), never saved in this public repo.
// They show the kind of thing, not a product Raccoon Hub has picked. Samples without a fair match keep their drawing.
const UNS = (id, w = 900) => `https://images.unsplash.com/photo-${id}?auto=format&fit=crop&w=${w}&q=70`;
const STOCK = {
  m1: '1527864550417-7fd91fc51a46', s2: '1658070429465-848c0796abf3', apex: '1615663245857-ac93bb7c39e7',
  k1: '1541140532154-b024d705b90a', tappy: '1589578228447-e1a4e481c6c8', forge: '1618384887929-16ec33fab9ef',
  h1: '1583394838336-acd977736f90', q30: '1618366712010-f4ae9c647dcb', aria: '1599669454699-248893623440',
  bandit: '1760348213270-7cd00b8c3405', sunrise: '1585128719715-46776b56a0d1',
  l1: '1570974802254-4b0ad1a755f5', l2: '1786325835316-6af65bd31231', l3: '1693763824929-bd6b4b959e2b', floor: '1675767528117-963ce219b52a', strip: '1618403323851-ac3d38029495',
  cushion: '1575276510120-92a4f77b9e28', rug: '1762356317094-5826049a3641', vase: '1597385326531-bfbf6c51c800', mirror: '1619378396304-7ef156537d7e',
  basket: '1777869779118-2389f6c951eb', box: '1783099780079-35fef232e686', hooks: '1785185219165-5864bed2ec8a', shoes: '1502238074616-a146498d5158',
  jars: '1559837957-bab8edc53c85', mugs: '1536936812504-0e77dc3f0b40', dish: '1780930425732-6fe2d9de072f', boards: '1610659591961-e392e0901cd1',
};
for (const f of FINDS) if (STOCK[f.id]) { f.photo = UNS(STOCK[f.id]); f.stock = true; }
// One photo per shelf and per room, for the big signposts.
const DEPT_PHOTO = { screens: '1614179924047-e1ab49a0a0cf', keys: '1618384887929-16ec33fab9ef', sound: '1505740106531-4243f3831c78', tidy: '1760348213270-7cd00b8c3405', light: '1570974802254-4b0ad1a755f5', decor: '1613424777445-f93a2a48e285', storage: '1777869779118-2389f6c951eb', kitchen: '1565620731358-e8c038abc8d1' };
const PLACE_PHOTO = { desk: '1616588589676-62b3bd4ff6d2', living: '1583847268964-b28dc8f51f92', bedroom: '1532344214108-1b6d425db572', kitchen: '1556910602-38f53e68e15d', hall: '1618220252344-8ec99ec624b1' };
