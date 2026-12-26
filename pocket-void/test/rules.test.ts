import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { test } from 'node:test';
import { AID, BOMB_COST, CLOCK_GIFT, faults, Run } from '../src/game.ts';
import { Gauge } from '../src/gauge.ts';
import { HOLES, MAPS, deeds, earned } from '../src/holes.ts';
import { KINDS, RADII, STEPS, isLong } from '../src/kinds.ts';
import { Layout, type Stage } from '../src/layout.ts';
import { DT, World, type Hole } from '../src/physics.ts';
import { COUNT, daily, stage } from '../src/stages.ts';
import { blank, read, unlocked } from '../src/store.ts';

const hole = (size: number, x: number, z: number, vz = 0): Hole => ({ x, z, vx: 0, vz, r: RADII[size - 1], size, pull: 0 });
/** Slides a hole along z under whatever is in the world. */
function slide(w: World, h: Hole, until: number, secs: number) { const eaten: string[] = []; for (let t = 0; t < secs; t += DT) { if (h.z < until) h.vz = 0; h.z += h.vz * DT; w.step(h, b => eaten.push(b.kind.id)); } return eaten; }
const plain = (build: (l: Layout) => void, need: Record<string, number>, time = 60): Stage => { const l = new Layout(20, 20, 1); build(l); return { id: 't', theme: 'picnic', name: '', tip: '', w: 20, d: 20, time, need, puts: l.puts, walls: l.walls, gates: l.gates, puddles: l.puddles, currents: l.currents, ice: l.ice, startX: 0, startZ: 7.8 }; };
const drive = (r: Run, x: number, z: number, secs: number) => { for (let t = 0; t < secs; t += DT) r.step(x, z); return r; };

test('everything falls into a hole of its size, slow or fast, and never into a smaller one', () => {
  for (const k of Object.values(KINDS)) {
    for (const speed of [2, 5]) { const w = new World(40, 40); w.add(k.id, 0.2, 0); assert.deepEqual(slide(w, hole(k.size, 0, 7, -speed), 0, 7 / speed + 4), [k.id], `${k.id} at speed ${speed}`); }
    if (k.size > 1) { const w = new World(40, 40), b = w.add(k.id, 0, 0); assert.deepEqual(slide(w, hole(k.size - 1, 0, 7, -3), -7, 6), [], `${k.id} must not fit`); assert.ok(Math.hypot(b.x, b.z) < 0.5 && b.y > 0 && !b.awake, `${k.id} settles again`); }
  }
});
test('things tip over the edge rather than dropping flat', () => {
  const w = new World(40, 40), b = w.add('juice', 0, 0), h = hole(2, 0, 4, -1.5); let tilt = 0;
  for (let t = 0; t < 4 && !b.gone; t += DT) { h.z += h.vz * DT; w.step(h, () => {}); if (b.y > 0) tilt = Math.max(tilt, Math.acos(Math.min(1, b.m[4]))); }
  assert.ok(b.gone && tilt > 0.3, `leaned ${tilt.toFixed(2)}`);
});
test('a tower stands by itself, and comes down when its foot goes', () => {
  for (const id of ['block', 'cookie', 'plate', 'sandwich', 'teacup']) {
    const w = new World(40, 40), k = KINDS[id]; for (let i = 0; i < 5; i++) w.add(id, 0, 0, i * (k.h + 0.002));
    w.wake(w.bodies[0]); slide(w, hole(1, 0, 15), 0, 3);
    assert.ok(w.bodies.every(b => !b.awake && Math.hypot(b.x, b.z) < 0.35), `${id} tower stands`);
    const high = w.bodies[4].y; slide(w, hole(k.size, 0, 6, -4), 0, 4);
    assert.ok(w.bodies.filter(b => b.gone).length >= 1 && w.bodies.every(b => b.gone || b.y < high - k.h * 0.8), `${id} tower fell`);
  }
});
test('a long thing bridges the hole and goes in from its end', () => {
  assert.deepEqual(Object.values(KINDS).filter(isLong).map(k => k.id).sort(), ['crayon', 'skewer', 'spoon', 'umbrella']);
  const w = new World(40, 40); w.add('crayon', 0, 0); const h = hole(2, 0, 0); assert.equal(slide(w, h, 0, 1).length, 0, 'rests across the middle');
  const v = new World(40, 40); v.add('crayon', 0, 0); assert.equal(slide(v, hole(2, 0.6, 5, -3), 0, 3).length, 1, 'tips in from the end');
});
test('the same steering always gives the same result', () => {
  const go = () => { const r = new Run(stage(7)); for (let i = 0; i < 2400; i++) r.step(Math.sin(i / 90), -Math.cos(i / 210)); return [r.xp, r.hole.x, r.hole.z, r.time, ...r.world.bodies.map(b => b.x)]; };
  assert.deepEqual(go(), go());
});
test('growing, bombs, clocks and stars', () => {
  const row = plain(l => l.row('berry', 0, 6, 0, -8, 18), { berry: 18 });
  const r = drive(new Run(row), 0, -1, 9); assert.equal(r.over, 'won'); assert.equal(r.hole.size, 2); assert.ok(18 >= STEPS[1]); assert.equal(r.stars, 3);
  const bang = plain(l => l.at('bomb', 0, 3).at('berry', 9, -9), { berry: 1 });
  const b = drive(new Run(bang), 0, -1, 3); assert.equal(b.bombs, 1); assert.ok(Math.abs(b.time - (60 - 3 - BOMB_COST)) < 0.1);
  const soft = drive(new Run(bang, { forgive: true }), 0, -1, 3); assert.ok(Math.abs(soft.time - 57) < 0.1);
  const slow = drive(new Run(bang, {}, true), 0, -1, 3); assert.equal(slow.time, 60, 'relaxed has no clock');
  const tick = drive(new Run(plain(l => l.at('clock', 0, 3).at('berry', 9, -9), { berry: 1 })), 0, -1, 3); assert.ok(Math.abs(tick.time - (57 + CLOCK_GIFT)) < 0.1);
  const out = drive(new Run(plain(l => l.at('berry', 9, -9), { berry: 1 }, 2)), 0, 0, 3); assert.equal(out.over, 'lost'); assert.equal(out.stars, 0);
});
test('walls stop the hole, gates open at their size, syrup and currents work, and one hole ignores them', () => {
  const lane = plain(l => l.wall(-10, 0, 10, 1).at('berry', 0, -8), { berry: 1 }); assert.ok(drive(new Run(lane), 0, -1, 5).hole.z > 1.6);
  const gate = plain(l => l.wall(-10, 0, -2, 1).wall(2, 0, 10, 1).gate(2, -2, 0, 2, 1).at('berry', 0, -8), { berry: 1 });
  assert.ok(drive(new Run(gate), 0, -1, 5).hole.z > 1.6); assert.equal(drive(new Run(gate, { head: STEPS[1] - 1 }), 0, -1, 5).over, null);
  const open = plain(l => l.row('berry', 0, 6, 0, 2, 5).wall(-10, 0, -2, 1).wall(2, 0, 10, 1).gate(2, -2, 0, 2, 1).at('berry', 0, -8), { berry: 6 }); assert.equal(drive(new Run(open, { head: STEPS[1] - 4 }), 0, -1, 7).over, 'won');
  const mud = plain(l => l.puddle(0, 4, 5).current(-10, -10, 10, 10, 2, 0).at('berry', 9, -9), { berry: 1 });
  const a = drive(new Run(mud), 0, -1, 1), b = drive(new Run(mud, { sure: true }), 0, -1, 1); assert.ok(a.hole.z > b.hole.z + 1.5); assert.ok(a.hole.x > 1 && Math.abs(b.hole.x) < 0.01);
});
test('a magnet draws in what fits, never a bomb', () => {
  const s = plain(l => l.at('magnet', 0, 6).ring('berry', 0, 4, 2.6, 6).at('bomb', -2.7, 5.6), { berry: 6 });
  const r = drive(drive(new Run(s), 0, -1, 0.9), 0, 0, 5); assert.equal(r.over, 'won'); assert.equal(r.bombs, 0);
});
test('every stage is laid out properly: enough of everything, enough to grow on, nothing overlapping', () => {
  for (let n = 1; n <= COUNT; n++) assert.deepEqual(faults(stage(n)), [], `stage ${n}`);
  for (let i = 0; i < 120; i++) { const day = new Date(Date.UTC(2026, 11, 24 + i)).toISOString().slice(0, 10); assert.deepEqual(faults(daily(day)), [], day); }
  assert.deepEqual(daily('2027-02-03'), daily('2027-02-03'));
});
test('damaged, empty and older saves still open', () => {
  for (const t of [null, '', '{', 'null', '7', '[]', '"x"', '{"stars":7,"daily":{},"seen":null,"eaten":"lots","hole":4,"relaxed":"no"}']) assert.deepEqual(read(t), blank(), String(t));
  const s = read(JSON.stringify({ stars: { 1: 3, 2: 9, 99: 3, x: 1, 3: 2 }, best: { 1: 40, 2: null }, eaten: 12.7, daily: ['2026-12-24', 'soon', 5, '2026-12-24'], hole: 'nope', extra: 1 }));
  assert.deepEqual(s.stars, { 1: 3, 3: 2 }); assert.deepEqual(s.best, { 1: 40 }); assert.equal(s.eaten, 12); assert.deepEqual(s.daily, ['2026-12-24']); assert.equal(s.sound, true);
  assert.ok(unlocked(s, 1) && unlocked(s, 2) && !unlocked(s, 6));
});
test('holes: twelve, all can be earned, and only the first is free', () => {
  assert.equal(HOLES.length, 12);
  const none = deeds(blank()), all = blank(); assert.deepEqual(HOLES.filter(h => earned(h, none)).map(h => h.id), ['pocket']);
  for (let n = 1; n <= COUNT; n++) { all.stars[n] = 3; all.clean.push(String(n)); } all.eaten = 5000; all.daily = ['2026-12-24', '2026-12-25', '2026-12-26'];
  assert.ok(HOLES.every(h => earned(h, deeds(all))));
});
test('the ring around the Lucky Horseshoe shows exactly how many bites it has, and the pull comes with the fifteenth', () => {
  const s = plain(l => l.row('berry', 0, 7, 0, -9, 34).at('apple', 9, -9), { apple: 1 }), r = new Run(s, HOLES.find(h => h.id === 'horseshoe')!.perk), ring = new Gauge(15);
  const lit = () => { ring.show(0, 0, r.hole.r, 0, r.bites, '#ffd45e'); const c = ring.mesh.geometry.attributes.color; let n = 0; for (let t = 0; t < 15; t++) if (c.getW(194 + t * 12) === 1) n++; return n; };
  let eaten = 0, pulls = 0; assert.equal(lit(), 0);
  for (let t = 0; t < 12; t += DT) {
    r.step(0, -1);
    for (const h of r.happenings.splice(0)) { if (h.t === 'surge') { pulls++; assert.equal(eaten, pulls * 15 - 1, 'the pull comes with this very bite'); assert.ok(r.magnet > 0); } if (h.t === 'eat') eaten++; }
    assert.equal(lit(), eaten % 15);
  }
  assert.ok(pulls >= 2 && eaten >= 30, `${eaten} bites, ${pulls} pulls`); assert.equal(new Run(s).bites, 0);
});
test('what hides under a cover appears when the cover is swallowed, and only then counts', () => {
  const s = plain(l => l.cover('leaves', 'gnome', 0, 3), { gnome: 1 }), r = new Run(s), g = r.world.bodies.find(b => b.kind.id === 'gnome')!;
  assert.ok(g.gone); r.hole.size = 3; let found = false;
  for (let i = 0; i < 900 && !r.over; i++) { r.step(0, r.hole.z > 3 ? -1 : 0); if (r.happenings.splice(0).some(h => h.t === 'found')) { found = true; assert.ok(!g.gone); assert.equal(r.need.gnome, 1); } }
  assert.ok(found, 'found'); for (let i = 0; i < 1200 && !r.over; i++) r.step(Math.sign(g.x - r.hole.x) * 0.5, Math.sign(g.z - r.hole.z) * 0.5); assert.equal(r.over, 'won');
});
test('ice keeps the hole sliding, a big map can cap its size, and mice run but can be caught', () => {
  const icy = plain(l => l.slippery(0, 4, 9).at('berry', 9, -9), { berry: 1 }), dry = plain(l => l.at('berry', 9, -9), { berry: 1 }), stop = (s: Stage) => { const r = drive(drive(new Run(s), 0, -1, 1), 0, 0, 0.3); return Math.hypot(r.hole.vx, r.hole.vz); };
  assert.ok(stop(icy) > 1 && stop(dry) < 0.2);
  const cap = { ...plain(l => l.row('berry', 0, 6, 0, -8, 30).at('apple', 9, -9), { apple: 1 }), most: 1 }; const c = drive(new Run(cap), 0, -1, 8); assert.ok(c.xp >= STEPS[1]); assert.equal(c.hole.size, 1);
  const r = new Run(plain(l => l.at('mouse', 0, 0), { mouse: 1 })), m = r.world.bodies[0]; let far = 0; r.hole.size = 3;
  for (let i = 0; i < 40 / DT && !r.over; i++) { r.step(m.x - r.hole.x, m.z - r.hole.z); far = Math.max(far, Math.hypot(m.x, m.z)); } assert.equal(r.over, 'won'); assert.ok(far > 1, 'it ran');
});
test('on a big map the arrow helps after a long while without a find, sooner with the Looking Glass, and never on small stages', () => {
  const wait = (perk = {}) => { const r = new Run(stage(27), perk); let t = 0; while (!r.aid && t < 60) { r.step(0, 0); t += DT; } return t; };
  assert.ok(Math.abs(wait() - AID) < 6, `${wait()}`); assert.ok(wait({ keen: true }) < wait() - 8);
  const r = new Run(stage(27)), first = r.explored; assert.ok(first > 0 && first < 0.3); drive(r, 0, -1, 5); assert.ok(r.explored > first);
  assert.equal(drive(new Run(plain(l => l.at('berry', 9, -9), { berry: 1 })), 0, 0, 40).aid, null);
});
test('the big maps are the ones the holes and achievements count, and each is several screens wide', () => {
  const maps = Array.from({ length: COUNT }, (_, i) => i + 1).filter(n => stage(n).search); assert.deepEqual(maps, MAPS); assert.ok(maps.length >= 10);
  for (const n of maps) { const s = stage(n); assert.ok(s.w * s.d >= 900, `stage ${n}: ${s.w} by ${s.d}`); assert.ok(s.zones!.length >= 4); }
});
test('stages 1 to 20 and the stages of past dates stay exactly as they were', () => {
  // To a thousandth: the last digits of a sine differ between a Mac and GitHub's computer. The odd bit added keeps exact halves from tipping either way.
  const near = (_: string, v: unknown) => (typeof v === 'number' ? Math.round(v * 1000 + 0.123) : v);
  const mark = (x: unknown) => createHash('sha1').update(JSON.stringify(x, near)).digest('hex').slice(0, 10), of = (s: Stage) => mark([s.theme, s.w, s.d, s.time, s.need, s.puts, s.walls, s.gates, s.puddles, s.currents, s.startX, s.startZ]);
  assert.equal(mark(Array.from({ length: 20 }, (_, i) => of(stage(i + 1)))), '2e1427f7a9'); assert.equal(mark(Array.from({ length: 200 }, (_, i) => of(daily(new Date(Date.UTC(2026, 11, 1 + i)).toISOString().slice(0, 10))))), 'b06a18fdb1');
});
