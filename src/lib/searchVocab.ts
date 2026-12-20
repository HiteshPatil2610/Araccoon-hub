// Words the storefront search understands. The owner edits these lists; the parser
// (querySearch.ts) only reads them. Matching ignores case, spaces and punctuation.

/** Ways visitors name a product type, keyed by the product type the owner sets on finds. */
export const TYPE_SYNONYMS: Record<string, readonly string[]> = {
  Mouse: ['mouse', 'mice', 'mouses'],
  'Mouse pad': ['mouse pad', 'mousepad', 'mouse mat', 'desk mat', 'desk pad'],
  Keyboard: ['keyboard', 'keyboards', 'keeb'],
  Headphones: ['headphone', 'headphones', 'headset', 'headsets'],
  Earbuds: ['earbud', 'earbuds', 'earphone', 'earphones', 'tws', 'buds', 'in ear'],
  Monitor: ['monitor', 'monitors'],
  'Power bank': ['power bank', 'power banks', 'powerbank', 'powerbanks'],
  Charger: ['charger', 'chargers', 'charging adapter', 'charging brick'],
  Speaker: ['speaker', 'speakers'],
  'Desk lamp': ['desk lamp', 'desk lamps', 'lamp', 'lamps', 'table lamp'],
  Webcam: ['webcam', 'webcams', 'web cam', 'web camera'],
};

/**
 * Brands with a strong name for each product type: the ones that come to mind first and make
 * good products of that kind. A brand can be strong for one type and not another. Used only to
 * answer "good brand" searches; never shown on cards. Spell names as they appear on finds.
 */
export const STRONG_BRANDS: Record<string, readonly string[]> = {
  Mouse: ['Logitech', 'Razer', 'ASUS ROG', 'SteelSeries', 'Corsair', 'HyperX', 'Glorious', 'Zowie'],
  'Mouse pad': ['Logitech', 'Razer', 'SteelSeries', 'Corsair', 'HyperX'],
  Keyboard: ['Logitech', 'Razer', 'ASUS ROG', 'Corsair', 'SteelSeries', 'HyperX', 'Keychron'],
  Headphones: ['Sony', 'Bose', 'Sennheiser', 'JBL', 'Audio-Technica', 'Apple', 'Beyerdynamic', 'HyperX', 'SteelSeries'],
  Earbuds: ['Sony', 'Apple', 'Samsung', 'JBL', 'Sennheiser', 'Bose', 'OnePlus', 'Nothing'],
  Monitor: ['Dell', 'LG', 'Samsung', 'BenQ', 'ASUS', 'ViewSonic', 'Lenovo'],
  'Power bank': ['Anker', 'Xiaomi', 'Belkin', 'Baseus', 'UGREEN'],
  Charger: ['Anker', 'Apple', 'Samsung', 'Belkin', 'UGREEN', 'Baseus'],
  Speaker: ['JBL', 'Sony', 'Bose', 'Marshall', 'Ultimate Ears'],
  'Desk lamp': ['Philips', 'BenQ', 'Xiaomi'],
  Webcam: ['Logitech', 'Razer', 'Elgato', 'Microsoft'],
};

/** Other names a brand goes by, on finds or in searches. */
export const BRAND_ALIASES: Record<string, readonly string[]> = {
  'ASUS ROG': ['ROG', 'Republic of Gamers'],
  Xiaomi: ['Mi', 'Redmi'],
  'Ultimate Ears': ['UE'],
  'Audio-Technica': ['Audio Technica'],
};
