import test from 'node:test';
import assert from 'node:assert/strict';
import { read } from '../src/store.ts';
import { FIRST_ORDER, LEVELS } from '../src/levels.ts';
test('a save by number is read as ids: each number means what it meant in the first version', () => {
  const s = read(JSON.stringify({ done: [1, 2, 11, 40, 41, 0, 2.5, null], sound: false, best: { 1: 1550, 11: 1590.7, 40: 'x' }, seen: { toby: true, nobody: true }, turned: true }));
  assert.deepEqual(s, { done: ['one-dog-one-pillow', 'first-roof', 'saucepan', 'fort-under-roof'], sound: false, best: { 'one-dog-one-pillow': 1550, saucepan: 1590 }, seen: { toby: true }, taught: true, turned: true, feats: [] });
});
test('saving and reading again changes nothing, and ids from a later version are kept', () => { const s = read(JSON.stringify({ done: ['saucepan', 'some-later-fort', 'saucepan'], best: { saucepan: 1700, 'some-later-fort': 9 } })); assert.deepEqual(s.done, ['saucepan', 'some-later-fort']); assert.deepEqual(read(JSON.stringify(s)), s); });
test('damaged saves open', () => { for (const t of [null, '', '{', '[]', '7', 'null', '{"done":7,"best":3}', '{"done":["__proto__",{}],"best":null,"seen":4}']) assert.deepEqual(read(t).done, [], String(t)); });
test('ids: one for each level, all of the first forty still there', () => { const ids = LEVELS.map(l => l.id); assert.equal(new Set(ids).size, ids.length); assert.equal(FIRST_ORDER.length, 40); for (const id of FIRST_ORDER) assert.ok(ids.includes(id), id); });
test('a full save from the version with 40 levels opens with everything in it, and level 41 comes next', () => {
  const best = Object.fromEntries(LEVELS.slice(0, 40).map((l, i) => [l.id, 1500 + i])), old = JSON.stringify({ done: LEVELS.slice(0, 40).map(l => l.id), sound: true, best, seen: { toby: true, chego: true, midna: true, cassian: true }, taught: true, turned: true }), s = read(old);
  assert.equal(s.done.length, 40); assert.deepEqual(s.best, best); assert.equal(LEVELS.findIndex(l => !s.done.includes(l.id)), 40); assert.equal(LEVELS.length, 50); assert.ok(FIRST_ORDER.every(id => LEVELS.slice(0, 40).some(l => l.id === id)));
});
