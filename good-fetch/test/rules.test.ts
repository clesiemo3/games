import test from 'node:test';
import assert from 'node:assert/strict';
import { CATS } from '../src/cats.ts';
import { COUNT, PER, clear, daily, endless, level } from '../src/levels.ts';
import { PICTURES } from '../src/pictures.ts';
import { BULB, DOGS, GARLAND, R, RIM, STEEP, W, bat, copy, left, newGame, peek, step, toss } from '../src/sim.ts';
import type { Game } from '../src/sim.ts';
import { NEWS } from '../src/words.ts';
import { TUNES, parse } from '../src/sound.ts';
const wait = (g: Game, n: number) => { for (let i = 0; i < n; i++) step(g); };
const land = (g: Game) => { let n = 0; while (g.flight.length && n < 9000) { step(g); n++; } return n; };
const every = Array.from({ length: COUNT }, (_, i) => level(i + 1));

test('the same throw at the same moment always gives the same result', () => {
  for (const n of [1, 16, 27, 36, 46, 51, 56]) for (const c of CATS) { const go = () => { const g = newGame(level(n), c.id); wait(g, 333); toss(g, 0.41, true); wait(g, 90); bat(g); land(g); return JSON.stringify([g.bulbs, g.balls, g.tick, g.dog]); }; assert.equal(go(), go()); }
});
test('a ball always lands within 25 seconds, whoever throws it', () => {
  for (let n = 1; n <= COUNT; n++) for (let i = 0; i < 36; i++) { const g = newGame(every[n - 1], CATS[i % 6].id); wait(g, i * 37); toss(g, (i / 35 * 2 - 1) * STEEP, i % 3 > 0); const t = land(g); assert.ok(t < 25 * 120, `level ${n}, throw ${i}: ${t / 120} s`); assert.equal(g.sparks.length, 0); }
});
test('static wears off, so a ball cannot circle a bulb for ever', () => { // it did: level 57, Triscuit
  const g = newGame(every[56], 'triscuit'); for (const b of g.bulbs) if (b.i) b.lit = 2; toss(g, 0.3, true); g.flight[0].age = 21; assert.ok(land(g) < 600);
});
test('the dotted line is the way the ball goes', () => { const g = newGame(level(12)); wait(g, 200); const path = peek(g, -0.3, 1); toss(g, -0.3); for (let i = 0; i < path.length - 7; i++) { if (i) wait(g, 2); step(g); assert.ok(Math.hypot(g.flight[0].x - path[i][0], g.flight[0].y - path[i][1]) < 1e-9); } });
test('a ball in the basket is a free ball, and lands where it is drawn', () => {
  const l = { ...level(1), seeds: [], things: [] }; l.seeds = [{ x: 20, y: 120, c: 'r', mark: true, order: 0, fuse: -1, track: -1, s: 0 }];
  let hits = 0; for (let i = 0; i < 60; i++) { const g = newGame(l); wait(g, i * 20); const had = g.balls; toss(g, 0); while (g.flight.length && g.flight[0].y + R < RIM) step(g); const inside = Math.abs(200 - g.dog.x) < DOGS[0].width / 2; land(g); if (inside) hits++; assert.equal(g.balls, had - (inside ? 0 : 1)); } assert.ok(hits > 5);
});
test('numbered bulbs light in order, twisted strings catch on, icicles and bells wake bulbs', () => {
  const l = level(27), g = newGame(l), n = g.bulbs.filter(b => b.order); assert.ok(n.length >= 4); assert.deepEqual(n.map(b => b.order), n.map((_, i) => i + 1)); assert.ok(n.every(b => b.mark));
  const f = newGame({ ...level(46), things: [] }); let most = 0; for (let i = 0; i < 40 && !f.over; i++) { const g = copy(f); toss(g, i / 20 - 1); land(g); most = Math.max(most, g.chain); } assert.ok(most >= 8, `${most}`);
});
test('a garland earns one ball', () => { let seen = 0; for (let n = 40; n <= 60 && !seen; n++) for (let i = 0; i < 40; i++) { const g = newGame(every[n - 1]); toss(g, i / 16 - 1.2); land(g); if (g.chain >= GARLAND) { seen++; assert.equal(g.events.filter(e => e.k === 'garland').length, 1); } } assert.ok(seen); });

test('every picture is well laid out', () => {
  assert.equal(PICTURES.length, COUNT); assert.equal(new Set(PICTURES.map(p => p.name)).size, COUNT);
  for (const [i, l] of every.entries()) {
    const say = (m: string) => `level ${i + 1} ${l.name}: ${m}`; assert.ok(l.seeds.length >= 34 && l.seeds.length < 110, say(`${l.seeds.length} bulbs`)); assert.ok(l.seeds.filter(s => s.mark).length >= 8, say('few to light')); assert.ok(l.balls >= 6 && l.two >= 1 && l.three > l.two && l.three < l.balls + 6, say('balls'));
    const still = l.seeds.filter(s => s.track < 0);
    still.forEach((a, j) => { assert.ok(a.x > BULB && a.x < W - BULB && a.y > 104 && a.y < 472, say('edge')); for (const b of still.slice(j + 1)) assert.ok(Math.hypot(a.x - b.x, a.y - b.y) > 18, say(`two bulbs touch at ${a.x}, ${a.y}`)); for (const t of l.things) assert.ok(clear(t, a.x, a.y) > BULB, say(`bulb in a ${t.k}`)); });
    // Whatever moves never passes through what stands still.
    const g = newGame(l), rides = g.bulbs.filter(b => b.track >= 0); if (rides.length) for (let k = 0; k < 40; k++) { wait(g, 60); for (const r of rides) { for (const b of still) assert.ok(Math.hypot(r.x - b.x, r.y - b.y) > 2 * BULB, say('rail runs into a bulb')); for (const t of l.things) assert.ok(clear(t, r.x, r.y) > BULB - 1, say(`rail runs into a ${t.k}`)); } }
    l.things.forEach((t, j) => l.things.slice(j + 1).forEach(u => { if (t.k !== 'wind' && u.k !== 'wind') assert.ok(clear(t, u.x, u.y) > 12, say(`${t.k} on ${u.k}`)); }));
  }
});
test('something new about every five levels, and it is explained', () => {
  const met = new Map<string, number>(); every.forEach((l, i) => { const k = [...l.things.map(t => t.k as string), ...(l.tracks.length ? ['ride'] : []), ...(l.seeds.some(s => s.order) ? ['order'] : []), ...(l.seeds.some(s => s.fuse >= 0) ? ['fuse'] : [])]; for (const x of k) if (!met.has(x)) met.set(x, i + 1); });
  assert.deepEqual([...met.keys()].sort(), Object.keys(NEWS).sort()); assert.deepEqual([...met.values()].sort((a, b) => a - b), [4, 6, 11, 16, 21, 26, 31, 36, 41, 46, 51, 56]); assert.equal(COUNT / PER, 6);
});
test('the daily picture is the same for everybody, and the endless string never runs dry', () => {
  assert.deepEqual(daily('2026-12-25'), daily('2026-12-25')); assert.notDeepEqual(daily('2026-12-25').seeds, daily('2026-12-26').seeds); assert.deepEqual(endless(5, 9), endless(5, 9));
  for (let i = 0; i < 130; i += 7) { const l = endless(77, i); assert.ok(left(newGame({ ...l, balls: 9 })) >= 8); } assert.equal(new Set(Array.from({ length: COUNT }, (_, i) => endless(3, i).name)).size, COUNT);
});
test('songs are whole', () => { for (const t of TUNES) { const n = parse(t.notes); assert.ok(n.length >= 40, t.name); assert.equal(n.length, t.notes.replace(/[^\d]/g, '').length, t.name); assert.equal(((n.at(-1)![0] % 12) + 12) % 12, 0, `${t.name} ends at home`); } assert.ok(R < BULB); });
