import { test } from 'node:test';
import assert from 'node:assert/strict';
import { ANY, MAX_ANSWERS, answerLabel, applyAnswers, nextQuestion, parseAnswers, type Answer } from '../../src/lib/finder';
import type { PublicProduct } from '../../shared/types';
import type { Tier } from '../../shared/productFacts';

const find = (id: string, productType: string, tier: Tier | null = null, title = id): PublicProduct => ({
  id, title, description: '', category: 'Tech & Gadgets', rating: 0, reviewCount: 0, imageFit: 'contain', imageUrl: '', featured: false, badge: null, pickNote: null,
  brand: null, productType, tier, specs: [], priceBand: null, store: 'amazon.in', createdAt: '2026-12-01T00:00:00Z',
});
const finds = [
  find('m1', 'Mouse', 'budget', 'Wireless mouse'), find('m2', 'Mouse', 'premium', 'Gaming mouse'), find('k1', 'Keyboard'), find('hp', 'Headphones'),
  find('l1', 'Lamp', 'budget'), find('l2', 'Lamp', 'value'), find('rug', 'Rug'), find('mug', 'Mug'), find('mon', 'Monitor'),
];

test('no route through the questions ever empties the box', () => {
  let ends = 0;
  const walk = (answers: Answer[]) => {
    assert.ok(applyAnswers(finds, answers).length, JSON.stringify(answers));
    assert.ok(answers.length <= MAX_ANSWERS);
    const q = nextQuestion(finds, answers);
    if (!q) { ends++; return; }
    assert.ok(q.options.length && q.options.every(o => o.count > 0));
    for (const value of [...q.options.map(o => o.value), ANY]) walk([...answers, { key: q.key, value }]);
  };
  walk([]);
  assert.ok(ends > 20);
});

test('it starts with the room, and an answer that fits everything stays on offer', () => {
  const desk = [find('m1', 'Mouse'), find('tab', 'Tablet'), find('mon', 'Monitor')];
  const q = nextQuestion(desk, [])!;
  assert.equal(q.key, 'room');
  assert.deepEqual(q.options.map(o => [o.value, o.count]), [['desk', 3], ['living', 1], ['bedroom', 1]]);
});

test('questions that would not narrow anything are skipped', () => {
  assert.equal(nextQuestion([find('m1', 'Mouse'), find('m2', 'Mouse')], []), null);
  assert.equal(nextQuestion(finds, [{ key: 'room', value: 'kitchen' }]), null);
  assert.notEqual(nextQuestion(finds, [{ key: 'room', value: ANY }, { key: 'shelf', value: ANY }])?.key, 'type');
});

test('answers in an address are checked, kept in order and never empty the box', () => {
  const parse = (q: string) => parseAnswers(new URLSearchParams(q), finds).map(a => `${a.key}=${a.value}`);
  assert.deepEqual(parse('room=living&shelf=light'), ['room=living', 'shelf=light']);
  assert.deepEqual(parse('room=castle&shelf=keys&shelf=light&x=1'), ['shelf=keys']);
  assert.deepEqual(parse('room=kitchen&type=Mouse'), ['room=kitchen'], 'no mice in the kitchen');
  assert.equal(answerLabel({ key: 'type', value: 'Mouse' }), 'Mice');
  assert.equal(answerLabel({ key: 'room', value: ANY }), 'Anywhere');
});
