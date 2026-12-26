// The endless road's perks: what each one does, that the road still ends, and that nobody loses coins or stages over them.
import { slow } from '../../scripts/slow.ts';
import test from 'node:test';
import assert from 'node:assert/strict';
import { checkFeats } from '../../scripts/feats-check.ts';
import { advertised, same } from '../../shared/merges.ts';
import { AHEAD, PERKS, PERK_IDS, noPerks, noUpgrades, perkCost, upgradeCost } from '../src/data.ts';
import type { PerkId, Perks } from '../src/data.ts';
import { FEATS } from '../src/feats.ts';
import { Sim, roadCoins } from '../src/sim.ts';
import type { Item } from '../src/sim.ts';
import { OLD_END, STAGES, buildEndless } from '../src/stages.ts';
import { blank, clean, read } from '../src/store.ts';
import { human, play } from './players.ts';

const have = (some: Partial<Perks>): Perks => ({ ...noPerks(), ...some }), most = have(Object.fromEntries(PERK_IDS.map(id => [id, PERKS[id].costs.length])));
const on = (perks: Partial<Perks>, items: Item[] = [], start = 20) => new Sim({ items, length: 1e5, coins: 0, start, more: () => [{ at: 1e6, is: 'power', x: 0, power: 'coins' }] }, noUpgrades(), 1, have(perks));
const run = (s: Sim, seconds: number) => { for (let i = 0; i < seconds * 60 && s.state === 'run'; i++) s.step(); return s; };

test('every perk has a price that rises, words for each level, and opens at stage 16 or at the end', () => {
  for (const id of PERK_IDS) { const p = PERKS[id]; assert.ok(p.costs.every((c, i) => !i || c > p.costs[i - 1]!)); p.costs.forEach((_, i) => assert.ok(p.what(i + 1).length > 10)); assert.equal(perkCost(id, p.costs.length), Infinity); assert.ok(p.after === OLD_END || p.after === STAGES.length); }
});
test('Shortcut starts down the road, and pays only for metres walked', () => {
  const s = new Sim(buildEndless(3), noUpgrades(), 1, have({ ahead: 3 })); assert.equal(s.dist, 3 * AHEAD); assert.ok(s.squad > 60); assert.notEqual(s.weapon, 'pea'); assert.equal(s.coins, 0);
  run(s, 2); assert.ok(Math.abs(s.coins - s.found - (roadCoins(s.dist) - roadCoins(3 * AHEAD))) < 1);
});
test('Second wind works once', () => {
  const s = on({ wind: 3 }, [], 100); s.squad = 0; s.step(); assert.equal(s.state, 'run'); assert.equal(s.squad, 36); s.squad = 0; s.step(); assert.equal(s.state, 'lost');
});
test('Bubbles, stamp, hand-me-downs, last stand and bounty do what they say', () => {
  assert.ok(on({ bubbles: 4 }).seconds('shield') > on({}).seconds('shield') * 2);
  const bad: Item[] = [{ at: 40, is: 'gates', gates: [{ op: 'div', v: 2, x: -2.4, half: 2 }, { op: 'add', v: -9, x: 2.4, half: 2 }] }];
  const g = run(on({ redraw: 1 }, bad), 1); assert.ok(g.stamp()); assert.ok(g.gates[0]!.gates.every(k => k.v > 0 && k.op !== 'div')); assert.equal(g.stamp(), false, 'only once'); assert.equal(run(on({}, bad), 1).stamp(), false);
  for (const [stars, level] of [[0, 0], [1, 1], [2, 2]] as const) { const s = on({ stars }, [{ at: 12, is: 'crate', x: 0, hp: 1, reward: { kind: 'weapon', w: 'fan' } }]); s.level = 2; run(s, 2); assert.equal(s.weapon, 'fan'); assert.equal(s.level, level); }
  const l = on({ stand: 2 }, [], 40), full = l.fireRate; l.squad = 9; assert.equal(l.fireRate, full * 3);
  const b = on({ bounty: 2 }, [{ at: 20, is: 'boss', id: 'crank', hp: 1 }], 100); for (let i = 0; i < 900 && !b.bosses; i++) b.step(); assert.equal(b.bosses, 1); assert.equal(b.squad, 130); assert.ok(b.power.shield > 0);
});
test('Sergeant Honk hits what the squad is not looking at', () => {
  const go = (goose: number) => { const s = on({ goose }, [], 20); s.x = s.target = 3.5; s.addFoe('brute', -4, 40, 3); let hp = 1e9; for (let i = 0; i < 180 && s.foes.n; i++) { s.step(); s.bullets.items.slice(0, s.bullets.n); hp = s.foes.n ? s.foes.items[0]!.hp : 0; } return hp; };
  assert.equal(go(0), 48); assert.ok(go(1) < 48);
});
slow('each perk helps on the endless road or saves time there, and with all of them it still ends', () => {
  const up = { start: 5, damage: 5, rate: 5, gates: 5 }, runs = 14;
  const far = (p: Perks) => { const l = Array.from({ length: runs }, (_, k) => play(buildEndless(p.ahead, p.bubbles), up, k + 1, human, 1500, undefined, p)); for (const s of l) assert.equal(s.state, 'lost'); return l.reduce((a, s) => a + s.dist, 0) / runs; };
  const none = far(noPerks()), all = far(most); console.log('endless, no perks and all:', Math.round(none), Math.round(all));
  assert.ok(all > none * 1.6 && all < none * 4); assert.ok(far(have({ goose: 3 })) > none && far(have({ bounty: 3 })) > none);
});

const m = advertised(upgradeCost, perkCost), buy = (s: ReturnType<typeof blank>, id: PerkId) => { const c = perkCost(id, s.perks[id]); assert.ok(c <= s.coins); return { ...s, coins: s.coins - c, perks: { ...s.perks, [id]: s.perks[id] + 1 } }; };
test('a perk bought on two devices is paid for once', () => {
  const base = { ...blank(), coins: 1000 }, a = buy(base, 'wind'), b = buy(buy(base, 'wind'), 'ahead'), both = m(base, a, b);
  assert.equal(both.coins, 1000 - 200 - 150); assert.equal(both.perks.wind, 1); assert.equal(both.perks.ahead, 1);
  const first = m(null, a, b); assert.deepEqual(first.perks, both.perks); assert.ok(first.coins >= both.coins);
  assert.ok(same(m(both, both, both), both), 'and then it settles');
});
test('coins earned on one side and spent on the other both count', () => {
  const base = { ...blank(), coins: 300 }; assert.equal(m(base, { ...base, coins: 420 }, buy(base, 'redraw')).coins, 240);
});
test('somebody who had beaten all 16 old stages keeps everything and can carry on', () => {
  const old = { v: 1, coins: 2345, up: { start: 5, damage: 5, rate: 4, gates: 3 }, won: Array.from({ length: 16 }, (_, i) => 20 + i), best: 1700, sound: false, taught: true }, s = read(JSON.stringify(old));
  assert.deepEqual({ ...s, perks: undefined, feats: undefined }, { ...old, perks: undefined, feats: undefined }); assert.deepEqual(s.perks, noPerks());
  assert.equal(s.won.length, 16); assert.ok(STAGES[s.won.length], 'stage 17 is next'); assert.ok(PERK_IDS.filter(id => s.won.length >= PERKS[id].after).length >= 4, 'the first perks are open at once');
  // The copy on the server is still from before perks.
  assert.equal(m(old, buy(s, 'bubbles'), old).coins, 2345 - 120); assert.equal(m(old, s, old).coins, 2345); assert.ok(m(null, s, old).coins >= 2345); assert.deepEqual(m(old, old, buy(s, 'bubbles')).perks.bubbles, 1);
});
test('damaged perks are put right', () => { const s = clean({ perks: { ahead: 99, wind: -1, goose: 'x', other: 4 }, feats: ['rug', 4, '<b>'] }); assert.deepEqual(s.perks, have({ ahead: 5 })); assert.deepEqual(s.feats, ['rug']); });
test('achievements', () => checkFeats(FEATS, blank(), { ...blank(), won: Array(40).fill(100), up: { start: 5, damage: 5, rate: 5, gates: 5 }, perks: most, best: 2500 }));
