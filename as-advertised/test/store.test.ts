import test from 'node:test';
import assert from 'node:assert/strict';
import { blank, clean, read } from '../src/store.ts';
test('damaged saves still open', () => {
  for (const bad of [null, '', '{', 'null', '[]', '7', '"x"', '{"up":5,"won":"no","coins":"many"}', '{"won":{"0":4}}']) assert.deepEqual(read(bad), blank());
});
test('the good parts of a damaged save are kept', () => {
  const s = clean({ coins: 55.7, up: { start: 99, damage: -4, rate: 2, other: 3 }, won: [12, null, 'x', 1e99, ...Array(40).fill(1)], best: NaN, sound: false });
  assert.equal(s.coins, 55); assert.deepEqual(s.up, { start: 5, damage: 0, rate: 2, gates: 0 }); assert.equal(s.won.length, 16); assert.deepEqual(s.won.slice(0, 4), [12, 0, 0, 9999]); assert.equal(s.best, 0); assert.equal(s.sound, false); assert.equal(s.taught, true);
});
test('a save from before a field existed opens with the default', () => { const s = clean({ v: 1, coins: 9 }); assert.equal(s.sound, true); assert.equal(s.best, 0); });
test('a full save survives a round trip', () => { const s = { ...blank(), coins: 120, won: [20, 31], best: 812, taught: true }; assert.deepEqual(read(JSON.stringify(s)), s); });
