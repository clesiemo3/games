import test from 'node:test';
import assert from 'node:assert/strict';
import { BOSSES, ENEMIES, MAX_SQUAD, POWERS, noUpgrades } from '../src/data.ts';
import type { BossId } from '../src/data.ts';
import { Sim } from '../src/sim.ts';
import type { Course, Gate, Item, Placed } from '../src/sim.ts';
import { CHAPTERS, STAGES, buildEndless, buildStage } from '../src/stages.ts';
import { play, sensible } from './players.ts';

const road = (items: Item[], start = 10, length = 80): Course => ({ items, length, coins: 100, start });
const run = (s: Sim, seconds: number, each?: () => void) => { for (let i = 0; i < seconds * 60 && s.state === 'run'; i++) { each?.(); s.step(); } return s; };
const wide = (a: Gate, x: number): Placed => ({ ...a, x, half: 2.3 });
const through = (g: Gate, x = -2, start = 10) => { const s = new Sim(road([{ at: 20, is: 'gates', gates: [wide(g, -2.45)] }], start), noUpgrades(), 1); s.target = x; run(s, 4); return s; };

test('gates do what they say, on the side you walk through', () => {
  assert.equal(through({ op: 'add', v: 5 }).squad, 15);
  assert.equal(through({ op: 'add', v: -3 }).squad, 7);
  assert.equal(through({ op: 'mul', v: 2 }).squad, 20);
  assert.equal(through({ op: 'div', v: 2 }).squad, 5);
  assert.equal(through({ op: 'add', v: 5 }, 2).squad, 10, 'the other side is untouched');
  assert.equal(through({ op: 'mul', v: 2 }, -2, 300).squad, MAX_SQUAD, 'never past the limit');
  assert.ok(Math.abs(through({ op: 'rate', v: 20 }).rateMul - 1.2) < 1e-9);
  assert.ok(Math.abs(through({ op: 'dmg', v: 20 }).dmgMul - 1.2) < 1e-9);
  assert.equal(through({ op: 'spread', v: 1 }).spread, 1);
});
test('a bad enough gate ends the run', () => assert.equal(through({ op: 'add', v: -20 }).state, 'lost'));
test('shooting raises a gate up to its limit and no further', () => {
  const s = new Sim(road([{ at: 34, is: 'gates', gates: [wide({ op: 'add', v: -5, cap: 4 }, -2.45), wide({ op: 'add', v: 1 }, 2.45)] }]), noUpgrades(), 1);
  s.target = -2; run(s, 4.5);
  assert.equal(s.gates[0]!.gates[0]!.v, 4); assert.equal(s.gates[0]!.gates[1]!.v, 1, 'the other gate ignores bullets');
  run(s, 1); assert.equal(s.squad, 14);
});
test('you are through a gate exactly when the middle of the squad is between its posts, whatever the size of the crowd', () => {
  for (const start of [1, 40, 300]) for (const [x, inside] of [[1, false], [1.45, false], [1.55, true], [2.6, true], [3.65, true], [3.75, false]] as const) {
    const s = new Sim(road([{ at: 20, is: 'gates', gates: [{ op: 'add', v: 5, x: 2.6, half: 1.1 }] }], start), noUpgrades(), 1); s.target = x; run(s, 4);
    assert.equal(s.squad, start + (inside ? 5 : 0), `${start} soldiers at ${x}`);
  }
});
test('a trade gives and takes, and a sinking gate loses value until shot', () => {
  const t = through({ op: 'add', v: 20, also: { op: 'rate', v: -15 } }); assert.equal(t.squad, 30); assert.ok(Math.abs(t.rateMul - 0.85) < 1e-9);
  const sink = (x: number) => { const s = new Sim(road([{ at: 40, is: 'gates', gates: [wide({ op: 'add', v: 20, cap: 20, sink: 4 }, -2.45)] }]), noUpgrades(), 1); s.target = x; do s.step(); while (!s.gates[0]!.used); return s.gates[0]!.gates[0]!.v; };
  assert.ok(sink(2.5) < 5); assert.ok(sink(-2.5) > 8);
});
test('powers last their seconds and no longer; a shield stops everything that touches the squad', () => {
  const s = new Sim(road([{ at: 10, is: 'power', x: 0, power: 'shield' }, ...[0, 1].map((x): Item => ({ at: 40, is: 'foe', kind: 'walker', x, hp: 1e6 }))], 10, 200), noUpgrades(), 1);
  let on = 0, before = 0; run(s, 12, () => { if (s.power.shield > 0) { on++; before = s.squad; } });
  assert.ok(Math.abs(on / 60 - POWERS.shield.seconds) < 0.1); assert.equal(before, 10);
  const d = new Sim(road([]), noUpgrades(), 1), slow = d.fireRate; d.power.double = 1; assert.equal(d.fireRate, slow * 2);
  const f = new Sim(road([]), noUpgrades(), 1); f.addFoe('runner', 0, 30, 1e6); f.power.freeze = 9; f.step(); const z = f.foes.items[0]!.vz; assert.ok(Math.abs(z + f.roll) < 1e-9, 'frozen toys only come as fast as the road');
});
test('the run ends soon after the last thing on the road, and empty road hurries', () => {
  STAGES.forEach((d, i) => { for (let k = 1; k <= 4; k++) {
    let idle = 0, worst = 0;
    const s = play(buildStage(i, k), { start: 5, damage: 5, rate: 5, gates: 5 }, k, sensible, 400, q => {
      const near = (z: number) => z > -1.5 && z < 38, busy = q.boss || q.time < 2 || q.foes.items.slice(0, q.foes.n).some(f => near(f.z)) || q.gates.some(g => !g.used && near(g.z)) || q.crates.some(c => near(c.z)) || q.tokens.some(t => near(t.z)) || q.spills.some(p => p.z + p.len > -1.5 && p.z < 38);
      idle = busy ? 0 : idle + 1 / 60; worst = Math.max(worst, idle);
    });
    if (s.state === 'won') { assert.ok(idle < 1, `${d.name} ended after ${idle}s of nothing`); assert.ok(worst < 2.6, `${d.name}: ${worst.toFixed(1)}s with nothing to do`); }
  } });
});
test('past stage 2 no row has a gate that is plainly better: the prize is narrower, dearer, guarded or has to be worked for', () => {
  for (let i = 2; i < STAGES.length; i++) for (let k = 1; k <= 10; k++) { const { items } = buildStage(i, k); for (const it of items) if (it.is === 'gates') {
    for (const g of it.gates) { const s = g.slide ?? 0; assert.ok(Math.abs(g.x) + s + g.half <= 5, 'on the road'); assert.ok(Math.abs(g.x) <= 3.6, 'reachable by a big squad'); assert.ok(g.half * 2 >= 2.2, 'wide enough to aim for at 360 px'); }
    const sorted = [...it.gates].sort((a, b) => a.x - b.x); sorted.forEach((g, n) => { if (n) assert.ok(g.x - g.half >= sorted[n - 1]!.x + sorted[n - 1]!.half - 0.01, 'no overlap'); });
    const [a, b] = it.gates.filter(g => g.op === 'add' && g.v > 0 && !g.also && !g.sink && !g.cap).sort((p, q) => q.v - p.v);
    if (a && b && a.v > b.v) assert.ok(a.half < b.half * 0.8 || items.some(c => c.is === 'crate' && c.at < it.at && it.at - c.at < 9 && Math.abs(c.x - a.x) < 1), `${STAGES[i]!.name}: ${a.v} or ${b.v}`);
  } }
});
test('a crate gives its prize when broken, and costs soldiers when walked into', () => {
  const crate = (hp: number): Item[] => [{ at: 30, is: 'crate', x: -2.5, hp, reward: { kind: 'weapon', w: 'fan' } }];
  const good = new Sim(road(crate(20)), noUpgrades(), 1); good.target = -2.5; run(good, 5);
  assert.equal(good.weapon, 'fan'); assert.equal(good.squad, 10);
  const bad = new Sim(road(crate(1e6)), noUpgrades(), 1); bad.target = -2.5; run(bad, 5);
  assert.equal(bad.weapon, 'pea'); assert.ok(bad.squad < 10);
  const dodge = new Sim(road(crate(1e6)), noUpgrades(), 1); dodge.target = 2.5; run(dodge, 5);
  assert.equal(dodge.squad, 10, 'there is room to walk past');
});
test('the same weapon twice makes it better', () => {
  const s = new Sim(road([30, 50].map((at): Item => ({ at, is: 'crate', x: 0, hp: 5, reward: { kind: 'weapon', w: 'rocket' } })), 10, 90), noUpgrades(), 1);
  run(s, 9); assert.equal(s.weapon, 'rocket'); assert.equal(s.level, 1);
});
test('an exploding barrel clears the horde around it', () => {
  const s = new Sim(road([{ at: 30, is: 'crate', x: 0, hp: 5, reward: { kind: 'boom' } }, ...[-2, -1, 1, 2].map((x): Item => ({ at: 31, is: 'foe', kind: 'walker', x, hp: 2 }))]), noUpgrades(), 1);
  run(s, 6); assert.equal(s.lost, 0); assert.equal(s.kills, 4);
});
test('an enemy that gets through costs soldiers, and all of them come for you', () => {
  for (const x of [-4.5, 0, 4.5]) { const s = new Sim(road([{ at: 30, is: 'foe', kind: 'walker', x, hp: 1e6 }]), noUpgrades(), 1); run(s, 20); assert.equal(s.squad, 9, `from ${x}`); }
});
test('armour comes off before the wearer is hurt, and a splitter leaves two small ones', () => {
  const s = new Sim(road([]), noUpgrades(), 1); s.addFoe('shield', 0, 15, 4);
  const f = s.foes.items[0]!, full = f.armour; assert.equal(full, ENEMIES.shield.armour * 4);
  while (f.armour > 0) { if (f.armour < full) assert.equal(f.hp, 4, 'unhurt while any armour is left'); s.step(); }
  run(s, 2); assert.equal(s.kills, 1);
  const t = new Sim(road([]), noUpgrades(), 1); t.addFoe('splitter', 0, 20, 1); run(t, 5); assert.equal(t.kills, 3);
});
test('marked ground hurts only those standing on it, after a warning of at least a second', () => {
  for (const [x, safe] of [[0, false], [4, true]] as const) {
    const s = new Sim(road([{ at: 20, is: 'boss', id: 'crank', hp: 1e9 }]), noUpgrades(), 1);
    run(s, 20, () => { if (!s.strips.length) s.target = 0; }); // find the first slam
    const first = new Sim(road([{ at: 20, is: 'boss', id: 'crank', hp: 1e9 }]), noUpgrades(), 1);
    let warned = 0; while (!first.strips.length) first.step();
    assert.ok(first.strips[0]!.warn >= 1); warned = first.squad; first.target = x; while (first.strips.length) first.step();
    assert.equal(first.squad === warned, safe);
  }
});
test('every attack leaves room to stand, however big the crowd', () => {
  for (const id of Object.keys(BOSSES) as BossId[]) {
    const s = new Sim(road([{ at: 20, is: 'boss', id, hp: 1e9 }]), noUpgrades(), 3); let seen = 0;
    run(s, 38, () => {
      s.squad = 400; const now = s.strips.filter(k => k.t <= k.warn); if (!now.length) return; seen++;
      const room = [-3.9, -3, -2, -1, 0, 1, 2, 3, 3.9].some(x => now.every(k => Math.abs(x - k.x) >= k.w + 1.62 - 0.13)); assert.ok(room, `${id}: ${JSON.stringify(now)}`);
    });
    assert.ok(seen > 0);
  }
});
test('a boss fight always ends, even for someone who never hits it', () => {
  const s = new Sim(road([{ at: 20, is: 'boss', id: 'tock', hp: 1e9 }], 300), noUpgrades(), 1); run(s, 90); assert.equal(s.state, 'lost');
});
test('losing pays for the distance covered, and winning pays more', () => {
  const lose = new Sim(road([{ at: 60, is: 'foe', kind: 'brute', x: 0, hp: 1e6 }], 2), noUpgrades(), 1); run(lose, 20);
  const win = run(new Sim(road([]), noUpgrades(), 1), 20);
  assert.equal(lose.state, 'lost'); assert.equal(win.state, 'won'); assert.ok(lose.coins > 0 && lose.coins <= 50); assert.equal(win.coins, 100);
});
test('the same seed gives the same run', () => {
  const go = () => { const s = play(buildStage(6, 3), noUpgrades(), 5, sensible); return [s.state, s.squad, s.kills, s.dist, s.time]; };
  assert.deepEqual(go(), go());
});
test('every stage is well formed: in order, on the road, bosses where the chapters end', () => {
  assert.equal(STAGES.length, 40);
  assert.deepEqual(CHAPTERS.flatMap(c => Array.from({ length: c.to - c.from + 1 }, (_, k) => c.from + k)), STAGES.map((_, i) => i), 'each stage in one chapter');
  STAGES.forEach((d, i) => {
    const c = buildStage(i, 9); assert.equal(!!d.boss, i < 20 ? i % 4 === 3 : [25, 31, 35, 39].includes(i), d.name); assert.equal(!!d.boss, d.beats.endsWith('B'));
    c.items.forEach((it, k) => { if (k) assert.ok(it.at >= c.items[k - 1]!.at); if ('x' in it) assert.ok(Math.abs(it.x) <= 5.5, `${d.name} ${it.x}`); if ('hp' in it) assert.ok(it.hp > 0); });
    assert.ok(c.items.at(-1)!.at <= c.length); assert.ok(c.items.length < 900);
  });
});
test('the endless road keeps going without piling up', () => {
  const s = new Sim(buildEndless(), noUpgrades(), 4);
  for (let i = 0; i < 60 * 600; i++) { s.squad = 300; s.step(); s.news.length = 0; }
  assert.ok(s.dist > 1000); assert.ok(s.course.items.length < 2000); assert.ok(s.foes.n <= 480 && s.crates.length < 10 && s.gates.length < 6 && s.balls.n <= 40);
});
test('the newer toys: a fuse takes its neighbours along, a tinker hands out lids, a thief drops coins or gets away, a roller grows', () => {
  const s = new Sim(road([]), noUpgrades(), 1); s.addFoe('fuse', 0, 20, 1); for (const x of [-1.6, 1.6]) s.addFoe('walker', x, 20.5, 1); run(s, 1.2, () => { s.bullets.items.forEach(b => { b.vx = 0; }); }); assert.equal(s.kills, 3); assert.equal(s.boom, 2);
  const t = new Sim(road([], 1), noUpgrades(), 1); t.x = t.target = 4; t.addFoe('tinker', -4, 38, 1e6); t.addFoe('walker', -4, 36, 1e6); run(t, 1.5); assert.ok(t.foes.items.slice(0, 2).some(f => f.kind === 'walker' && f.armour > 0));
  const caught = new Sim(road([], 30), noUpgrades(), 1); caught.addFoe('thief', 0, 30, 1); run(caught, 5, () => { caught.target = caught.foes.n ? caught.foes.items[0]!.x : 0; }); assert.equal(caught.found, 6);
  const gone = new Sim(road([]), noUpgrades(), 1); gone.addFoe('thief', 0, 30, 1e6); run(gone, 14); assert.equal(gone.foes.n, 0); assert.equal(gone.found, 0); assert.equal(gone.squad, 10, 'a thief hurts nobody');
  const o = new Sim(road([]), noUpgrades(), 1); o.target = 4; o.addFoe('roller', -4, 38, 1); const was = o.foes.items[0]!.hp; run(o, 2); assert.ok(o.foes.items[0]!.hp > was * 1.2);
});
test('drawing pins hurt only those who stand on them', () => {
  for (const [x, safe] of [[-2.5, true], [2.5, false]] as const) { const s = new Sim(road([{ at: 20, is: 'spill', x: 2.55, half: 2.3, len: 10 }], 40), noUpgrades(), 1); s.target = x; run(s, 6); assert.equal(s.squad === 40, safe); assert.ok(s.squad > 20); assert.equal(s.state, 'won'); }
});
test('a parcel shows what is inside once shot, and a star makes the popper better', () => {
  const s = new Sim(road([{ at: 34, is: 'gates', gates: [{ op: 'mul', v: 2, x: -2.75, half: 1.5, wrap: 7 }, { op: 'div', v: 2, x: 2.75, half: 1.5, wrap: 7 }] }]), noUpgrades(), 1);
  s.target = -2.75; run(s, 4); assert.equal(s.gates[0]!.gates[0]!.wrap, 0); assert.equal(s.gates[0]!.gates[1]!.wrap, 7); run(s, 1.5); assert.equal(s.squad, 20);
  assert.equal(through({ op: 'star', v: 1 }).level, 1);
});
test('nothing hurts The Ad while it counts down', () => {
  const s = new Sim(road([{ at: 20, is: 'boss', id: 'advert', hp: 1e6 }], 60), noUpgrades(), 1); while (!s.boss?.guard) s.step(); run(s, 0.1); const hp = s.boss!.hp; run(s, 2.5, () => { s.target = s.boss!.x; s.squad = 60; }); assert.equal(s.boss!.hp, hp); run(s, 2, () => { s.target = s.boss!.x; s.squad = 60; }); assert.ok(s.boss!.hp < hp);
});
