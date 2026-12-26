import test from 'node:test';
import assert from 'node:assert/strict';
import { cleanFeats, earned, points, type FeatList } from './feats.ts';
import { withFeats } from './merges.ts';
const L: FeatList = { game: 'x', title: 'X', key: 'x', list: [
  { id: 'one', name: 'One', how: '', points: 10, when: s => s.won.length > 0 },
  { id: 'ten', name: 'Ten', how: '', points: 20, count: s => [s.won.length, 10] },
  { id: 'odd', name: 'Odd', how: '', points: 30, special: true },
] };
test('achievements come from the save and from what was earned before', () => {
  assert.equal(earned(L, {}).size, 0); assert.equal(earned(L, null).size, 0);
  assert.deepEqual([...earned(L, { won: Array(10).fill(1), feats: ['odd'] })], ['one', 'ten', 'odd']);
  assert.equal(points(L, earned(L, { won: [1], feats: ['odd', 'newer'] })), 40);
  assert.deepEqual(cleanFeats(['b', 'a', 'b', 4, '<img>']), ['a', 'b']);
});
test('joining two saves never loses an achievement, and settles', () => {
  const m = withFeats({ coins: 1, feats: ['b'] }, { feats: ['b'] }, { feats: ['a'] });
  assert.deepEqual(m, { coins: 1, feats: ['a', 'b'] });
  assert.deepEqual(withFeats(m, m, m), m);
  assert.deepEqual(withFeats({ coins: 1 }, {}, {}), { coins: 1 });
});
