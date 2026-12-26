import { test } from 'node:test';
import assert from 'node:assert/strict';
import { smallerCopies } from '../../src/lib/imageSizes';
import { sectionFor } from '../../src/lib/searchSection';
import { buildVocab, parseQuery } from '../../src/lib/querySearch';
import type { PublicProduct } from '../../shared/types';

test('photos offer smaller copies where the address allows it, never larger ones', () => {
  const amazon = smallerCopies('https://m.media-amazon.com/images/I/51V-b6L._SL500_.jpg')!;
  assert.equal(amazon, [160, 320, 480, 500].map(w => `https://m.media-amazon.com/images/I/51V-b6L._SL${w}_.jpg ${w}w`).join(', '));
  assert.match(smallerCopies('https://res.cloudinary.com/x/image/upload/f_auto,q_auto,c_limit,w_1200/araccoon-hub/products/a')!, /c_limit,w_160\/araccoon-hub\/products\/a 160w/);
  assert.match(smallerCopies('https://images.unsplash.com/photo-1?w=900&q=80')!, /\?w=160&q=80&fm=webp 160w/);
  for (const url of ['', 'broken', 'https://example.com/a.jpg?w=900', 'https://m.media-amazon.com/images/I/51V.jpg', 'https://evil.example/m.media-amazon.com/a._SL500_.jpg']) assert.equal(smallerCopies(url), undefined, url);
});

test('a search for one kind of thing has its own section', () => {
  const find = (title: string, productType: string) => ({ id: title, title, productType, description: '', category: 'Tech & Gadgets', brand: 'Acme', tier: null, specs: [], priceBand: null }) as unknown as PublicProduct;
  const finds = [find('Swift', 'Mouse'), find('Mat', 'Mouse pad'), find('Tappy', 'Keyboard'), find('Hush', 'Headphones')];
  const vocab = buildVocab(finds);
  const to = (q: string) => sectionFor(parseQuery(q, vocab), finds);
  for (const q of ['mouse', 'mice', 'Mouse', ' MICE ']) assert.equal(to(q), '/browse?shelf=mice', q);
  assert.equal(to('keyboards'), '/browse?shelf=keys');
  assert.equal(to('mouse pad'), '/browse?shelf=mice&type=Mouse%20pad');
  assert.equal(to('headphones'), '/browse?shelf=sound&type=Headphones');
  for (const q of ['', 'mouse under 2k', 'cheap mouse', 'acme mouse', 'swift', 'mouse and keyboard']) assert.equal(to(q), null, q);
});
test('responsive photos use WebP only on supported image services', () => {
  const photo = 'https://res.cloudinary.com/x/image/upload/f_auto,q_auto,c_limit,w_1200/araccoon-hub/products/a';
  assert.ok(smallerCopies(photo)!.split(', ').every(candidate => candidate.includes('/f_webp,')));
  assert.match(smallerCopies('https://images.unsplash.com/photo?w=800&auto=format')!, /fm=webp/);
  assert.equal(smallerCopies('https://images.unsplash.com/photo?w=800&s=signature'), undefined);
  assert.equal(smallerCopies('https://example.com/photo?w=800'), undefined);
});
