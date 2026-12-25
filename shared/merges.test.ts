import test from 'node:test';
import assert from 'node:assert/strict';
import { advertised, catnap, hole, paws, same, thrice } from './merges.ts';

const quilt = (at: number, more = {}) => ({ cells: 'x..', elapsed: 5, hints: 0, done: false, at, ...more });
const cats = (more = {}) => ({ games: {}, best: {}, solved: {}, days: [], pastDays: [], ...more });
test('Catnap Quilt: first sign-in keeps everything from both', () => {
  const won = quilt(9, { done: true, counted: true });
  const a = cats({ games: { A00001: won, A00002: won }, best: { A: 40 }, solved: { A: 2 }, days: ['2026-12-02'] });
  const b = cats({ games: { A00001: won, B00001: quilt(3) }, best: { A: 30, B: 90 }, solved: { A: 5 }, days: ['2026-12-01'] });
  const m = catnap(null, a, b);
  assert.deepEqual(Object.keys(m.games).sort(), ['A00001', 'A00002', 'B00001']);
  assert.deepEqual(m.best, { A: 30, B: 90 }); assert.deepEqual(m.days, ['2026-12-01', '2026-12-02']);
  assert.equal(m.solved.A, 6, 'the quilt finished on both counts once');
  assert.ok(same(catnap(b, b, m), m), 'the other device ends up the same'); assert.ok(same(catnap(m, m, m), m));
});
test('Catnap Quilt: a finished quilt beats a newer half-done one, unless it is being played again', () => {
  const done = quilt(1, { done: true, counted: true }), half = quilt(5), again = quilt(5, { counted: true, retried: true });
  const go = (base: any, a: any, b: any) => catnap(base && cats({ games: { A00001: base } }), cats({ games: { A00001: a } }), cats({ games: { A00001: b } })).games.A00001;
  assert.equal(go(null, half, done).done, true); assert.equal(go(null, done, half).done, true);
  assert.equal(go(done, again, done).done, false); assert.equal(go(done, done, again).done, false);
  assert.equal(go(null, quilt(2), quilt(8)).at, 8);
});
test('As Advertised: coins add up and an upgrade bought twice is paid back', () => {
  const cost = (n: number) => [40, 70, 110, 160, 220][n]!, m = advertised(cost), s = (coins: number, hp: number, won: number[]) => ({ coins, up: { hp, rate: 0 }, won, best: won.length });
  assert.deepEqual(m(null, s(10, 1, [5]), s(20, 1, [3, 9])), { coins: 70, up: { hp: 1, rate: 0 }, won: [5, 9], best: 2, taught: false });
  const base = s(100, 0, []);
  assert.equal(m(base, s(60, 1, []), s(130, 0, [])).coins, 90); // spent 40 here, earned 30 there
  assert.equal(m(base, base, s(60, 1, [])).coins, 60);
});
test('Thrice Nice: stars, helpers and the board in hand', () => {
  const s = (more = {}) => ({ stars: [3, 0], tries: [1, 0], losses: [0, 0], helpers: { poke: 1, stir: 1 }, days: {}, runs: {}, endless: 0, taught: [], ...more });
  const m = thrice(null, s({ helpers: { poke: 3, stir: 1 }, runs: { daily: { n: 1 } } }), s({ stars: [1, 2], helpers: { poke: 2, stir: 9 }, runs: { daily: { n: 2 }, level: { n: 3 } } }));
  assert.deepEqual(m.stars, [3, 2]); assert.deepEqual(m.helpers, { poke: 4, stir: 9 }); assert.deepEqual(m.runs, { daily: { n: 1 }, level: { n: 3 } });
  const base = s({ runs: { daily: { n: 1 } } });
  assert.deepEqual(thrice(base, s(), base).runs, {}, 'a finished board does not come back');
  assert.equal(thrice(s({ helpers: { poke: 2, stir: 0 } }), s({ helpers: { poke: 1, stir: 0 } }), s({ helpers: { poke: 2, stir: 0 } })).helpers.poke, 1, 'a used helper stays used');
});
test('the black hole game and Paws & Parapets', () => {
  const h = (more = {}) => ({ stars: {}, best: {}, clean: [], calm: [], eaten: 0, daily: [], hole: 'pocket', seen: ['pocket'], ...more });
  const m = hole(h({ eaten: 100 }), h({ eaten: 130, stars: { 1: 3 } }), h({ eaten: 150, stars: { 1: 2, 2: 1 }, hole: 'cat', later: 1 }));
  assert.equal(m.eaten, 180); assert.deepEqual(m.stars, { 1: 3, 2: 1 }); assert.equal(m.hole, 'cat'); assert.equal(m.later, 1, 'parts from a newer version are kept');
  const p = (more = {}) => ({ stars: {}, endless: {}, battle: null, met: [], taught: 0, ...more });
  const q = paws(null, p({ stars: { 1: 1 }, met: ['a'] }), p({ stars: { 1: 3 }, battle: { wave: 4 }, met: ['b'] }));
  assert.deepEqual([q.stars, q.battle, q.met], [{ 1: 3 }, { wave: 4 }, ['a', 'b']]);
});
