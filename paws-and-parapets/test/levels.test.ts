import test from 'node:test';
import { slow } from '../../scripts/slow.ts';
import assert from 'node:assert/strict';
import * as S from '../src/sim.ts';
import { HAT, LEVELS, starsOn } from '../src/data.ts';
import { MAPS, waveText } from '../src/maps.ts';
import { REWARDS } from '../src/rewards.ts';
import { allDone, finished, levelOpen, levelTotal, opened, read, starsAt, total } from '../src/store.ts';
import { LEVEL_PLANS, PLANS, careless, mapIds, near, run } from './bot.ts';

slow('each of the first twelve maps on every level can be won by at least one sensible plan', () => {
  const wins = LEVELS.map(() => 0);
  LEVELS.forEach((l, level) => { for (const seed of [1, 2]) {
    const row = near.map(i => LEVEL_PLANS.filter(p => run(i, p, seed, { level }).won).length);
    console.log(`${l.name.padEnd(10)} seed ${seed}: plans of 5 that win, by map: ${row.join(' ')}`);
    row.forEach((n, j) => assert.ok(n >= 1, `${l.name}, map ${near[j]}, seed ${seed}`)); wins[level] += row.reduce((a, b) => a + b);
  } });
  assert.ok(wins[0] >= wins[1] && wins[1] > wins[2] && wins[2] > wins[3], `each level is harder than the last: ${wins}`);
  const beaten = PLANS.reduce((n, p) => n + near.filter(i => run(i, p, 1).won && !run(i, p, 1, { level: 3 }).won).length, 0);
  console.log(`Tiny Tiger beats ${beaten} winning House Cat games out of ${PLANS.length * near.length}`); assert.ok(beaten >= 5, 'these are mixed parties, which Tiny Tiger is meant to reward');
});
slow('a careless player wins most maps as a Kitten and hardly any as a Tiny Tiger', () => {
  const count = (level: number) => near.map(i => Array.from({ length: 12 }, (_, s) => careless(i, s + 1, level)).filter(r => r.won).length), kitten = count(0), tiger = count(3);
  console.log(`careless wins of 12: Kitten ${kitten.join(' ')}, Tiny Tiger ${tiger.join(' ')}`);
  assert.ok(kitten.filter(n => n > 6).length >= 8); assert.ok(tiger.reduce((a, b) => a + b) <= 8);
});
test('hats, zoomies and the tricks of the dogs', () => {
  const meet = (level: number, foe: string, cls: 'wizard' | 'rogue' | 'druid') => { const g = S.newBattle(8, 1, false, level); g.coins = 1e6; const h = S.place(g, 0, cls)!; S.startWave(g); g.queue = [{ t: 0, foe: foe as never, way: 0, at: 0, wave: 0 }]; S.step(g); const e = g.foes[0]; e.s = h.post - 10; e.hp = e.max = 1e5; for (let i = 0; i < 60; i++) S.step(g); e.s = h.post; return { g, h, e }; };
  const until = (g: S.Battle, sec: number) => { for (let i = 0; i < sec * 60; i++) S.step(g); };
  let m = meet(2, 'cone', 'wizard'); m.e.hat = HAT; m.e.stun = 9; const hp = m.e.hp; until(m.g, 3); assert.equal(m.e.hp, hp, 'a spell only dents the hat'); assert.ok(m.e.hat < HAT);
  m = meet(2, 'cone', 'rogue'); m.e.hat = HAT; m.e.stun = 9; until(m.g, 1); assert.equal(m.e.hat, 0); assert.ok(m.e.hp < m.e.max, 'claws knock it off');
  m = meet(3, 'cucumber', 'druid'); m.e.wild = true; until(m.g, 3); assert.equal(m.e.wild, false, 'brambles calm zoomies');
  m = meet(3, 'buster', 'wizard'); m.e.hp = m.e.max / 2 + 1; m.e.stun = 9; until(m.g, 4); assert.ok(m.e.tricked && m.g.foes.length > 1, 'calls friends'); assert.equal(m.e.stun, 0, 'and shakes it off');
  m = meet(1, 'buster', 'wizard'); m.e.hp = m.e.max / 2 + 1; until(m.g, 4); assert.equal(m.e.tricked, false, 'not as House Cat');
  for (const w of MAPS) w.waves.forEach((t, n) => { assert.equal(waveText(w, n, false, 1), t); assert.equal(waveText(w, n, false, 0), t); if (n) for (const l of [2, 3]) assert.notEqual(waveText(w, n, false, l), t, 'hard levels send an extra group'); });
});
test('stars per level, what opens, and older saves', () => {
  const old = read(JSON.stringify({ stars: { 1: 3, 2: 2 }, endless: { 1: 12 }, battle: { map: 3, seed: 4, endless: false, coins: 90, lives: 9, wave: 2, heroes: [['wizard', 0, 1, -1, 100]] } }));
  assert.equal(starsAt(1, 1, old), 3); assert.equal(starsAt(1, 0, old), 3, 'House Cat covers Kitten'); assert.equal(levelTotal(1, old), 5); assert.equal(opened(old), 3);
  assert.equal(S.unpack(old.battle)!.level, 1, 'an older battle carries on as House Cat'); assert.ok(levelOpen(1, 2, old)); assert.ok(!levelOpen(1, 3, old)); assert.ok(!levelOpen(3, 2, old)); assert.ok(levelOpen(3, 1, old));
  const kitten = read('{"stars":{"1k":2,"2a":1,"3z":3},"level":3,"wear":{"flag":3}}'); assert.deepEqual(kitten.stars, { '1k': 2, '2a': 1 }); assert.equal(opened(kitten), 3, 'a Kitten win opens the next map'); assert.ok(!levelOpen(1, 2, kitten)); assert.equal(kitten.wear.flag, 0, 'not earned yet');
  assert.equal(total(read(JSON.stringify({ stars: Object.fromEntries(mapIds.flatMap(i => LEVELS.map(l => [i + l.key, 3]))) }))), 324); assert.ok(REWARDS.every(r => r.at <= 324)); assert.equal(new Set(REWARDS.map(r => r.slot + r.id)).size, REWARDS.length); assert.deepEqual(REWARDS.map(r => r.at), REWARDS.map(r => r.at).sort((x, y) => x - y));
  assert.ok(REWARDS.filter(r => r.at <= 144).length === 9, 'nobody loses a look');
  const done = read(JSON.stringify({ stars: Object.fromEntries(near.map(i => [i, 3])), wear: { flag: 1, cushion: 0, neck: 0 } })); assert.equal(opened(done), 13, 'the snow is open'); assert.ok(finished(done), 'and endless mode stays open'); assert.ok(!allDone(done)); assert.deepEqual(done.wear, { flag: 1, cushion: 0, neck: 0, keep: 0 });
  for (const l of [2, 3]) { const g = S.newBattle(5, 3, false, l); S.place(g, 0, 'wizard'); assert.equal(S.unpack(S.pack(g))!.level, l); assert.equal(starsOn(g.lives, l), 3); } assert.equal(S.unpack({ ...S.pack(S.newBattle(5, 3)), level: 9 }), null); assert.equal(S.unpack({ ...S.pack(S.newBattle(5, 3, false, 3)), lives: 9 }), null);
});
