import test from 'node:test';
import assert from 'node:assert/strict';
import { slow } from '../../scripts/slow.ts';
import { checkFeats } from '../../scripts/feats-check.ts';
import * as S from '../src/sim.ts';
import { BONDS, CATS, CAT_IDS, ITEMS, OPENS, WINGS, itemMods, places } from '../src/data.ts';
import { AREAS, STORY, placeOf } from '../src/areas.ts';
import { FOES, FOE_IDS, needs } from '../src/foes.ts';
import { ODDS, TREE, nodeCost, spentOn } from '../src/dreams.ts';
import { FEATS } from '../src/feats.ts';
import { CAP, KEY, blank, read, since } from '../src/store.ts';
import type { Save } from '../src/store.ts';
import { player, STYLES } from '../scripts/player.ts';

/** Somebody at this floor, with cats who can just about manage it. */
function at(floor: number, level: number, seed = 5, more: (s: Save) => void = () => {}): S.Game {
  const s = blank(seed); s.deep = s.run.best = floor; s.run.spots.stairs.floor = floor;
  for (const id of CAT_IDS) s.run.levels[id] = level;
  const n = places(floor), cats = CAT_IDS.filter(id => CATS[id].from <= floor).slice(0, n); s.teams[0].front = cats.slice(0, 1); s.teams[0].back = cats.slice(1, 4); if (cats[4]) s.teams[0].front.push(cats[4]);
  more(s); const g = S.newGame(s); S.rest(g); return g;
}
const go = (g: S.Game, sec: number) => { for (let i = 0; i < sec * 10; i++) S.step(g); };

test('names and places all exist', () => {
  assert.equal(FOE_IDS.length, 33); assert.equal(ITEMS.length, 28); assert.equal(new Set(ITEMS.map(i => i.id)).size, 28);
  for (const a of AREAS) for (const id of [...a.pool, a.boss]) assert.ok(FOES[id], id);
  for (const w of Object.values(WINGS)) for (const id of w.pool) assert.ok(FOES[id], id);
  for (const f of Object.values(FOES)) if (f.big?.calls) assert.ok(FOES[f.big.calls]);
  for (const m of STORY) for (const [who] of m.lines) assert.ok(CATS[who as 'monk'] || FOES[who], who);
  // Nobody speaks before they have joined.
  for (const m of STORY) for (const [who] of m.lines) if (CATS[who as 'monk']) assert.ok(CATS[who as 'monk'].from <= m.at, `${who} speaks in ${m.id}`);
  assert.equal(AREAS.reduce((n, a) => n + a.pool.length, 0) > 24, true); assert.equal(new Set(OPENS.map(o => o.at)).size, OPENS.length);
  for (const id of FOE_IDS) assert.ok([...AREAS.flatMap(a => [...a.pool, a.boss])].includes(id), `${id} lives nowhere`);
});
test('the same save goes the same way', () => {
  const a = at(20, 40), b = at(20, 40); go(a, 300); go(b, 300); assert.deepEqual(a.s, b.s);
  const c = at(20, 40); c.watch = true; go(c, 300); assert.deepEqual(a.s, c.s, 'watching changes nothing');
});
test('time away agrees with stepping, going round in circles or getting on', () => {
  // On average over a few seeds, since a lucky boss fight moves one of them a floor.
  for (const [floor, level, hours, stay] of [[30, 45, 6, false], [30, 45, 3, true], [14, 20, 5, false], [60, 95, 4, false]] as const) {
    let fast = 0, slowly = 0, ff = 0, sf = 0;
    for (let seed = 1; seed <= 4; seed++) {
      const a = at(floor, level, seed), b = at(floor, level, seed); a.s.run.stay = b.s.run.stay = stay;
      const r = S.away(a, hours * 3600); go(b, hours * 3600);
      fast += a.s.run.earned; slowly += b.s.run.earned; ff += a.s.run.best; sf += b.s.run.best;
      assert.equal(Math.round(r.kibble), Math.round(a.s.run.earned)); assert.ok(Math.abs(a.s.run.time - hours * 3600) < 1);
    }
    assert.ok(Math.abs(fast / slowly - 1) < 0.05, `floor ${floor}: ${fast} against ${slowly}`); assert.ok(Math.abs(ff - sf) <= 6, `floors ${ff} and ${sf}`);
  }
});
test('time away agrees with stepping when the cats train themselves', () => {
  let fast = 0, slowly = 0;
  for (let seed = 1; seed <= 4; seed++) { const wise = (s: Save) => { s.tree.train = 1; s.dreamt = 100; }, a = at(30, 45, seed, wise), b = at(30, 45, seed, wise); S.away(a, 6 * 3600); go(b, 6 * 3600); fast += Math.log(a.s.run.earned); slowly += Math.log(b.s.run.earned); assert.ok(Math.abs(a.s.run.best - b.s.run.best) <= 3); }
  assert.ok(Math.abs(fast - slowly) / 4 < 0.12, `${fast / 4} against ${slowly / 4}`);
});
test('a day away is worked out quickly', () => { const g = at(60, 95), t = performance.now(); S.away(g, CAP); assert.ok(performance.now() - t < 1500, `${performance.now() - t} ms`); });
test('the clock: never the same hours twice', () => {
  const s = blank(); const H = 3600e3; let now = 1e12;
  assert.equal(since(s, now), 0); assert.equal(since(s, now += 2 * H), 7200); assert.equal(since(s, now), 0);
  assert.equal(since(s, now += 100 * H), CAP, 'a day at most');
  // Clock pushed forward a day and back again: the day is not given a second time.
  const t = blank(); now = 1e12; since(t, now); assert.equal(since(t, now + 24 * H), CAP); assert.equal(since(t, now), 0);
  assert.equal(since(t, now += 10 * H), 0); assert.equal(since(t, now += 20 * H), 6 * 3600); assert.equal(since(t, now += H), 3600);
  // A clock that was ahead while nothing was handed out costs nothing.
  const u = blank(); since(u, 1e12); since(u, 1e12 - 5 * H); assert.equal(since(u, 1e12), 5 * 3600);
});
test('nobody has to be there for a fight, but tapping helps a little', () => {
  let plain = 0, tapped = 0;
  for (let seed = 1; seed < 5; seed++) { const a = at(24, 38, seed, s => { s.run.stay = true; }), b = at(24, 38, seed, s => { s.run.stay = true; }); a.s.run.spots.stairs.floor = b.s.run.spots.stairs.floor = 20; go(a, 1200); for (let i = 0; i < 12000; i++) { S.step(b); if (i % 3 === 0) { const f = b.foes.find(f => !f.gone); if (f) S.boop(b, f.key); } } plain += a.s.run.earned; tapped += b.s.run.earned; }
  assert.ok(tapped > plain && tapped < plain * 1.35, `${tapped / plain}`);
});
test('rows, clothes, tricks and company make the difference they promise', () => {
  const g = at(40, 65), power = () => g.dps, was = power(); g.s.gear = { spoon: 3, needles: 1 }; S.wear(g, 'wizard', 0, 'spoon'); assert.ok(power() > was);
  S.wear(g, 'fighter', 0, 'spoon'); assert.deepEqual(g.s.teams[0].worn.wizard, ['', '']); assert.equal(g.s.teams[0].worn.fighter![0], 'spoon', 'one of each');
  S.wear(g, 'fighter', 1, 'spoon'); assert.equal(g.s.teams[0].worn.fighter![1], ''); // wrong place
  const t = g.s.teams[0]; assert.ok(t.front.length <= 3 && t.back.length <= 3); assert.equal(S.swap(g, 'bard', 1), false, 'full'); S.swap(g, 'cleric', null); assert.ok(S.swap(g, 'bard', 1));
  assert.equal(S.abilityOf(g.s, 'bard').might, undefined); S.pickTrick(g, 'bard', 0, 1); assert.equal(S.abilityOf(g.s, 'bard').might, 0.35);
  for (const b of BONDS) { const cats = b.who ?? CAT_IDS.filter(c => (b.claw && !b.magic ? CATS[c].claw : b.magic && !b.claw ? !CATS[c].claw : true)).slice(0, 5); assert.ok(S.bondsOf(cats).includes(b), b.id); }
  for (const i of ITEMS) { const m = itemMods(i, 20), n = itemMods(i, 1); for (const k in n) assert.ok(n[k as 'atk']! < 0 ? m[k as 'atk'] === n[k as 'atk'] : m[k as 'atk']! >= n[k as 'atk']!, i.id); }
});
test('losing costs a floor, and the party tries again by itself', () => {
  const g = at(30, 8); go(g, 400); assert.ok(g.s.stats.losses > 0); assert.ok(S.here(g.s).floor < 30); assert.equal(g.s.run.best, 30); assert.ok(S.here(g.s).stuck);
});
test('a nap: what stays and what goes, and what Dreams buy', () => {
  const g = at(40, 60), s = g.s; s.gear = { lid: 4 }; s.slept = { rat: 90 }; s.buttons = 12; s.run.kibble = 1e6;
  const worth = S.napWorth(g); assert.ok(worth > 10); assert.equal(S.nap(g), worth); assert.equal(s.dreamt, worth); assert.equal(s.run.kibble, 0); assert.equal(S.levelOf(s, 'wizard'), 1); assert.equal(s.run.best, 1);
  assert.deepEqual([s.gear.lid, s.slept.rat, s.buttons, s.deep], [4, 90, 12, 40]); assert.equal(S.nap(g), 0, 'not twice');
  assert.ok(S.dream(g, 'paws')); assert.equal(S.dreamsLeft(s), worth - 2); assert.equal(S.dream(g, 'whisker'), false, 'needs another first'); assert.equal(spentOn(s.tree), 2);
  for (const n of TREE) assert.ok(nodeCost(n, Math.min(n.max, 300) - 1) < 1e200);
});
test('very deep down the numbers still work', () => {
  const g = at(1999, 3900, 2, s => { s.ended = true; s.dreamt = 1e15; s.tree = { chair: 90 }; }); go(g, 60); for (const c of g.cats) assert.ok(Number.isFinite(c.hp) && Number.isFinite(c.max));
  assert.ok(Number.isFinite(g.s.run.kibble)); S.away(g, 7200); const back = read(JSON.stringify(g.s)); assert.deepEqual(back.run.kibble, g.s.run.kibble); assert.ok(Number.isFinite(S.priceOf(g.s, 'wizard', 1)) && placeOf(1999).pool.length > 3);
});
test('achievements', () => {
  assert.equal(FEATS.key, KEY);
  checkFeats(FEATS, blank(), { ...blank(), deep: 130, naps: 12, gear: Object.fromEntries(ITEMS.map(i => [i.id, 20])), slept: Object.fromEntries(FOE_IDS.map(id => [id, needs(id)[1]])), done: ODDS.map(o => o.id), stats: { rooms: 1, boops: 1, mice: 30, losses: 0 } });
  const alone = at(24, 160, 3, s => { s.teams[0] = { front: [], back: ['wizard'], worn: {} }; }); go(alone, 100); assert.ok(alone.deeds.includes('solo') && alone.deeds.includes('backs'), alone.deeds.join());
});
slow('the whole story takes about as long as it should', () => {
  const p = player(STYLES[1]); p.play(20); assert.ok(p.s.ended, `reached ${p.s.deep}`); assert.ok(p.log.played > 6 * 60 && p.log.played < 16 * 60, `${p.log.played} minutes`);
  assert.ok(p.log.naps.length >= 4 && p.log.naps.length < 14);
});
