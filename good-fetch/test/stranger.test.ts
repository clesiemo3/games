import test from 'node:test';
import assert from 'node:assert/strict';
import { planted } from '../../scripts/planted.ts';
import { checkFeats } from '../../scripts/feats-check.ts';
import { plain, type Merge } from '../../shared/merges.ts';
import { FEATS } from '../src/feats.ts';
import { fetch } from '../src/merge.ts';
import { KEY, blank, opened, read } from '../src/store.ts';
const full = () => ({ ...blank(), stars: Object.fromEntries(Array.from({ length: 60 }, (_, i) => [i + 1, 3])), misses: { 7: 2 }, full: [1, 2, 3, 4, 5], skip: [9], days: { '2026-12-25': 2 }, best: 12, run: { seed: 5, n: 2, balls: 7 }, lit: 900, fetched: 25, cats: { midna: 3, toby: 1, lene: 1, chego: 1, cassian: 1, triscuit: 2 }, seen: ['place-0'], feats: ['garland', 'truce'] });
test('a save from a stranger cannot bring code along', () => { const s = full(); assert.deepEqual(read(JSON.stringify(s)), s); planted(s, read); assert.deepEqual(read('{{'), blank()); assert.deepEqual(read(null), blank()); assert.equal(opened(read('{"stars":{"1":3,"2":1},"skip":[3]}')), 4); });
test('achievements keep to the rules', () => { assert.equal(FEATS.key, KEY); checkFeats(FEATS, blank(), full()); });
test('two copies of a save become one, whichever side asks', () => {
  const base = { ...blank(), stars: { 1: 2 }, lit: 100, fetched: 4, cats: { midna: 1 }, run: { seed: 1, n: 1, balls: 5 } }, m = { ...base, stars: { 1: 3, 2: 1 }, lit: 150, fetched: 6, cats: { midna: 2 }, full: [2], seen: ['cat-toby'] }, t = { ...base, stars: { 1: 1, 3: 2 }, lit: 120, cats: { midna: 1, toby: 1 }, days: { '2026-12-26': 1 }, run: null, skip: [2] };
  const a = (fetch as Merge)(base, m, t), b = fetch(base, t, m); assert.deepEqual(a.stars, { 1: 3, 2: 1, 3: 2 }); assert.equal(a.lit, 170); assert.equal(a.fetched, 6); assert.deepEqual(a.cats, { midna: 2, toby: 1 }); assert.equal(a.run, null); assert.deepEqual([a.full, a.skip, a.seen], [[2], [2], ['cat-toby']]);
  assert.equal(plain(a), plain(b)); assert.equal(plain(fetch(a, a, a)), plain(a)); assert.deepEqual(read(JSON.stringify(a)), a); fetch(null, blank(), t);
});
