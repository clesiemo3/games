// The maps from the snow on: can they be won, and does each of their own rules work?
import test from 'node:test';
import { slow } from '../../scripts/slow.ts';
import assert from 'node:assert/strict';
import * as S from '../src/sim.ts';
import type { FoeId, HeroId } from '../src/data.ts';
import { HEROES, LEVELS } from '../src/data.ts';
import { MAPS } from '../src/maps.ts';
import { LEVEL_PLANS, careless, far, only, run } from './bot.ts';

for (const [level, l] of LEVELS.entries()) slow(`${l.name}: every new map can be won by at least two plans`, () => {
  for (const seed of level === 2 ? [1, 2] : [1]) {
    const row = far.map(i => LEVEL_PLANS.filter(p => run(i, p, seed, { level }).won).length); console.log(`${l.name.padEnd(10)} seed ${seed}: plans of 5 that win, maps 13 to 27: ${row.join(' ')}`);
    row.forEach((n, j) => assert.ok(n >= 2, `${l.name}, map ${far[j]}, seed ${seed}: ${n}`));
  }
});
slow('new maps: no class wins alone, and luck does not win', () => {
  for (const id of ['paladin', 'artificer', 'fighter', 'rogue'] as const) for (const b of [0, 1] as const) { const maps = far.filter(i => i >= HEROES[id].from), won = maps.filter(i => run(i, only(id, b)).won); assert.ok(won.length <= maps.length / 3, `${id}: ${won}`); }
  const wins = far.map(i => Array.from({ length: 4 }, (_, s) => careless(i, s + 1)).filter(r => r.won).length); console.log('careless wins of 4: ' + wins.join(' ')); assert.ok(wins.reduce((a, b) => a + b) <= 6);
});

const rich = (map: number, level = 1) => { const g = S.newBattle(map, 3, false, level); g.coins = 1e6; return g; };
const send = (g: S.Battle, foe: FoeId, s: number, way = 0) => { if (!g.wave) S.startWave(g); g.queue = [{ t: 0, foe, way, at: 0, wave: 0 }]; S.step(g); const e = g.foes.at(-1)!; e.s = s; e.hp = e.max = 1e5; return e; };
const go = (g: S.Battle, sec: number, each = () => {}) => { for (let i = 0; i < sec * 60 && !g.over; i++) { g.events.length = 0; S.step(g); each(); } };
const put = (g: S.Battle, spot: number, cls: HeroId, level = 1, b: 0 | 1 = 0) => { if (S.buried(g, spot)) S.dig(g, spot); const h = S.place(g, spot, cls)!; while (h.level < level) S.upgrade(g, h, b); h.settle = 0; return h; };

test('gates open later, and the tide takes turns', () => {
  assert.deepEqual([0, 4, 5, 9].map(n => S.waysAt(MAPS[14], n).length), [1, 1, 2, 2]); assert.deepEqual([0, 1, 2].map(n => S.waysAt(MAPS[17], n)), [[0], [1], [0]]); assert.deepEqual([0, 3, 4, 8].map(n => S.waysAt(MAPS[25], n)), [[1], [1], [0, 1], [0, 1, 2]]);
  const g = rich(15); g.wave = 3; S.startWave(g); assert.ok(g.queue.every(q => q.way === 0)); g.queue = []; g.wave = 6; S.startWave(g); assert.ok(g.queue.some(q => q.way === 1));
  const t = rich(18); assert.ok(!S.flooded(t, 0) && S.flooded(t, 1)); S.startWave(t); assert.ok(S.flooded(t, 1)); t.queue = []; assert.ok(S.flooded(t, 0) && !S.flooded(t, 1), 'before the next wave the water shows where it will come');
});
test('ice, soft patches, wind, doors and the light', () => {
  const pace = (map: number, foe: FoeId, at: number, ready = (_: S.Battle) => {}) => { const g = rich(map), e = send(g, foe, at); ready(g); S.step(g); const s = e.s; S.step(g); return (e.s - s) * 60; };
  const on = (map: number) => { const m = MAPS[map - 1], z = m.zones![0], p = S.pathsOf(m); for (let w = 0; w < p.length; w++) { const i = p[w].pts.findIndex(q => Math.hypot(q.x - z.x, q.y - z.y) < z.r - 12); if (i > 0 && !w) return i * 4 + 8; } return 0; };
  assert.ok(pace(14, 'cucumber', on(14)) > 60); assert.ok(pace(23, 'cucumber', on(23)) < 26); assert.ok(pace(23, 'penguin', on(23)) > 40, 'nothing slows a penguin');
  const windy = (g: S.Battle) => { g.t = 8; }, still = (g: S.Battle) => { g.t = 2; }; assert.ok(pace(19, 'cucumber', 200, windy) > 1.4 * pace(19, 'cucumber', 200, still)); assert.ok(pace(19, 'cucumber', 520, windy) < 0.7 * pace(19, 'cucumber', 520, still));
  const [a, b] = MAPS[23].tunnel!, d = rich(24), e = send(d, 'cucumber', a - 4); go(d, 1.5); assert.ok(e.s > b, 'straight out of the other door'); go(d, 1); assert.ok(!e.under);
  const l = rich(21), q = send(l, 'squirrel', 300); let seen = 0; go(l, 11, () => { q.s = 300; if (q.seen && q.mark > 0.3) seen++; }); assert.ok(seen > 20 && seen < 200, `the light passes by: ${seen}`);
});
test('the newer troublemakers and their bosses', () => {
  let g = rich(17), e = send(g, 'snowball', 60); go(g, 6); assert.ok(e.roll > 0.4); S.cast(g, 'yawn'); go(g, 0.1); assert.equal(e.roll, 0, 'stopped');
  g = rich(22); let h = put(g, 2, 'ranger', 4, 0); e = send(g, 'crab', h.post); e.hp = e.max = 1000; e.stun = 9; go(g, 2); assert.ok(e.hp >= 1000 - 140 * 2, 'a big shot is wasted on a shell');
  const tally = (cls: HeroId) => { const b = rich(23), k = put(b, 3, cls), f = send(b, 'sock', k.post); f.stun = 9; go(b, 3); return k.tally / S.stats(k).dmg; }; assert.ok(tally('rogue') < tally('wizard') * 2, 'claws go through a sock');
  for (const [foe, map, what] of [['flurry', 17, 'stun'], ['olive', 22, 'inked'], ['bath', 27, 'stun']] as const) for (const safe of [false, true]) {
    g = rich(map); h = put(g, 3, 'wizard'); if (safe) { const near = g.map.spots.map(([x, y], i) => ({ i, d: Math.hypot(x - h.x, y - h.y) })).filter(o => o.i !== 3).sort((a, b) => a.d - b.d)[0]; const p = put(g, near.i, 'paladin', 4, 1); p.x = h.x + 5; }
    e = send(g, foe, h.post, h.way); let hit = 0; go(g, 12, () => { e.s = h.post; if (h[what] > 0) hit++; }); assert.equal(hit > 0, !safe, `${foe}, ${safe ? 'with' : 'without'} a Paladin`);
  }
  g = rich(24); e = send(g, 'clock', 200); const f = send(g, 'cucumber', 190); f.stun = 99; go(g, 5, () => { e.s = 200; }); assert.ok(f.stun <= 0, 'the clock wakes them');
  g = rich(17); e = send(g, 'flurry', 300); e.hp = 1; S.cast(g, 'storm', e.x, e.y); assert.equal(g.foes.filter(o => o.foe.id === 'snowball').length, 5);
  g = rich(27); e = send(g, 'cucumber', 300); e.foam = 2; const hp = e.hp; S.cast(g, 'storm', e.x, e.y); assert.equal(e.hp, hp); assert.equal(e.foam, 1);
  g = rich(18); h = put(g, 11, 'artificer', 4, 1); const c = g.coins; send(g, 'cucumber', 5); g.foes = []; S.step(g); assert.ok(g.coins >= c + 70 + 40, 'the oven bakes');
});
test('on Tiny Tiger, stopping the zoomies pays off', () => {
  const g = rich(8, 3), e = send(g, 'cucumber', 200); e.wild = true; S.cast(g, 'yawn'); S.step(g); assert.equal(e.wild, false); assert.ok(e.tired > g.t);
});
