import test from 'node:test';
import assert from 'node:assert/strict';
import { planted } from '../../scripts/planted.ts';
import { checkFeats } from '../../scripts/feats-check.ts';
import { plain } from '../../shared/merges.ts';
import { FEATS } from '../src/feats.ts';
import { seat } from '../src/merge.ts';
import { COUNT } from '../src/windows.ts';
import { KEY, RULES, blank, isOpen, read, upNext } from '../src/store.ts';
const full = () => ({ ...blank(), stars: Object.fromEntries(Array.from({ length: COUNT }, (_, i) => [i + 1, 3])), days: Object.fromEntries([1, 2, 3, 4, 5].map(d => [`2026-12-2${d}`, 2])), best: 12, bestCats: 300, left: 1500, warmed: 9, run: { seed: 5, moves: '000123', v: RULES }, at: { id: '7', moves: '011', v: RULES }, seen: ['light', 'plants'], feats: ['cross', 'first'] });
test('a save from a stranger cannot bring code along, and a damaged one opens', () => { const s = full(); assert.deepEqual(read(JSON.stringify(s)), s); planted(s, read); for (const bad of ['{{', 'null', '[]', '7']) assert.deepEqual(read(bad), blank()); assert.equal(read(`{"run":{"seed":5,"moves":"0998","v":${RULES}}}`).run, null); });
test('achievements keep to the rules', () => { assert.equal(FEATS.key, KEY); checkFeats(FEATS, blank(), full()); });
test('three windows are open at a time', () => { const s = blank(); assert.deepEqual([1, 2, 3, 4].map(n => isOpen(n, s)), [true, true, true, false]); s.stars = { 2: 1, 3: 2 }; assert.equal(upNext(s), 1); assert.ok(isOpen(5, s)); assert.ok(!isOpen(6, s)); });
test('two copies of a save become one, whichever side asks', () => {
  const base = { ...blank(), stars: { 1: 2 }, left: 100, run: { seed: 1, moves: '000', v: RULES } }, m = { ...base, stars: { 1: 3, 2: 1 }, left: 150, best: 4, seen: ['light'] }, t = { ...base, stars: { 1: 1, 3: 2 }, left: 120, days: { '2026-12-26': 1 }, run: null };
  const a = seat(base, m, t), b = seat(base, t, m); assert.deepEqual(a.stars, { 1: 3, 2: 1, 3: 2 }); assert.equal(a.left, 170); assert.equal(a.run, null); assert.equal(a.best, 4); assert.equal(plain(a), plain(b)); assert.equal(plain(seat(a, a, a)), plain(a)); assert.deepEqual(read(JSON.stringify(a)), a); seat(null, blank(), t);
});
test('a half-played game from older rules is dropped, and everything earned stays', () => { const s = full() as any, old = structuredClone(s); delete old.run.v; old.at.v = 1; assert.deepEqual(read(JSON.stringify(old)), { ...s, run: null, at: null }); });
