import test from 'node:test';
import { slow } from '../../scripts/slow.ts';
import assert from 'node:assert/strict';
import { checkFeats } from '../../scripts/feats-check.ts';
import { earned } from '../../shared/feats.ts';
import { EAGER, FEATS, STRIKE, TRIO } from '../src/feats.ts';
import { LEVELS } from '../src/data.ts';
import { blank, KEY, read, total } from '../src/store.ts';
import * as S from '../src/sim.ts';
import { mapIds, near, PLANS, run, type Plan } from './bot.ts';

const all = (n: number) => Object.fromEntries(mapIds.flatMap(i => LEVELS.map(l => [i + l.key, n])));
test('achievements: 500 points, and what a save shows', () => {
  assert.equal(FEATS.key, KEY); checkFeats(FEATS, blank(), { ...blank(), stars: all(3), endless: { 1: 40 } });
  const got = (stars: Record<string, number>) => earned(FEATS, { ...blank(), stars }); assert.ok(got({ 1: 1, 2: 1, '3t': 1, '4k': 2 }).has('house')); assert.ok(!got({ 1: 1, 2: 1, 3: 1 }).has('house'));
  const twelve = read(JSON.stringify({ stars: Object.fromEntries(near.map(i => [i, 3])) })); assert.equal(total(twelve), 72); const g = earned(FEATS, twelve); for (const id of ['first', 'house', 'yard', 'roofs', 'sixty']) assert.ok(g.has(id), `old progress counts: ${id}`); assert.ok(!g.has('snow') && !g.has('purrfect'));
  assert.deepEqual(read('{"feats":["trio","trio","<b>"]}').feats, ['trio']);
});
const won = (plan: Plan, maps: number[], level: number, ok: (n: S.Notes) => boolean) => maps.filter(i => { const r = run(i, plan, 1, { level }); return r.won && ok(r.notes); });
slow('the special achievements can be done', () => {
  const three = won({ name: 'three', build: ['wizard', 'ranger', 'rogue'], branch: { wizard: 1, ranger: 1, rogue: 0 } }, [5, 6, 7, 8, 11], 0, n => n.most <= TRIO); console.log(`three cats win on ${three}`); assert.ok(three.length >= 1);
  const claws = won({ name: 'claws', build: ['fighter', 'ranger', 'rogue', 'barbarian', 'ranger', 'monk', 'rogue', 'fighter', 'barbarian', 'ranger', 'rogue', 'monk'], branch: { ranger: 1, rogue: 0, barbarian: 1 } }, [8, 9, 10, 11, 12], 1, n => !n.magic); console.log(`claws only win on ${claws}`); assert.ok(claws.length >= 2);
  const hands = won({ ...PLANS[1], spells: false }, [9, 11, 12, 13, 14], 1, n => !n.casts); console.log(`no abilities win on ${hands}`); assert.ok(hands.length >= 2);
  // a rushed first map, a boss sent home early, and a full Fighter
  const g = S.newBattle(8, 2, false, 0); g.coins = 1e5; const f = S.place(g, 1, 'fighter')!; while (f.level < 4) S.upgrade(g, f, 0); let full = false, most = 0, early = false;
  for (const [i, c] of [[2, 'wizard'], [4, 'rogue'], [5, 'ranger'], [6, 'barbarian'], [7, 'wizard'], [10, 'rogue'], [11, 'cleric']] as const) { const h = S.place(g, i, c)!; while (h.level < 4) S.upgrade(g, h, 0); }
  while (!g.over) { if (S.canStart(g)) S.startWave(g); for (let i = 0; i < 30 && !g.over; i++) { S.step(g); for (const e of g.events) { if (e.k === 'full') full = true; if (e.k === 'cast') most = Math.max(most, e.n); if (e.k === 'beat' && e.e.foe.boss && e.e.s < g.paths[0].len / 2) early = true; } g.events.length = 0; } if (!g.spells.storm) { const e = g.foes.find(a => g.foes.filter(b => Math.hypot(a.x - b.x, a.y - b.y) < 60).length >= STRIKE); if (e) S.cast(g, 'storm', e.x, e.y); } }
  console.log({ over: g.over, early: g.notes.early, full, most, short: early }); assert.equal(g.over, 'won'); assert.ok(g.notes.early >= EAGER && full && most >= STRIKE && early);
});
