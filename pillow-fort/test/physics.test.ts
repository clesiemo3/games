import test from 'node:test';
import assert from 'node:assert/strict';
import { World, reachX, sin, cos } from '../src/physics.ts';
import { LEVELS } from '../src/levels.ts';
import { WIDTH, newGame, score, shoot, launch, step, trick, wait } from '../src/game.ts';
import { dice, moment, randomShot } from './bot.ts';

test('our own sine agrees with the real one', () => { for (let a = -20; a < 20; a += 0.013) { assert.ok(Math.abs(sin(a) - Math.sin(a)) < 1e-9, `sin ${a}`); assert.ok(Math.abs(cos(a) - Math.cos(a)) < 1e-9, `cos ${a}`); } });
test('every fort stands still for 10 seconds, even when kept awake', () => LEVELS.forEach((l, i) => {
  if (l.vac) return; const g = newGame(i + 1), was = g.world.bodies.map(b => [b.x, b.y, b.a]); let top = 0;
  for (let k = 0; k < 1200; k++) { if (k % 30 === 0) g.world.wake(); step(g); for (const b of g.world.bodies) top = Math.max(top, Math.abs(b.vx), Math.abs(b.vy)); }
  g.world.bodies.forEach((b, n) => { const d = Math.hypot(b.x - was[n][0], b.y - was[n][1]); assert.ok(d < 0.5 && Math.abs(b.a - was[n][2]) < 0.01, `${l.name}: ${b.kind} moved ${d.toFixed(2)}`); });
  assert.ok(top < 7, `${l.name}: something shook at ${top.toFixed(1)}`); assert.ok(g.dogs.every(d => !d.happy)); assert.ok(g.parts.every(p => p.b.hp === p.b.full), `${l.name}: something wore down by itself`); assert.equal(g.broken, 0);
}));
test('what the vacuum carries stays put on it for five rounds, and the rest stands still', () => LEVELS.forEach((l, i) => {
  if (!l.vac) return; const g = newGame(i + 1), was = g.world.bodies.map(b => [b.x, b.y, b.a]), v = g.world.driver!; assert.equal(l.put.filter(p => p[0] === 'vac').length, 1); assert.equal(v.x, l.vac[0], l.name);
  let least = 1e9, most = 0; for (let k = 0; k < l.vac[2] * 5; k++) { wait(g); least = Math.min(least, v.x); most = Math.max(most, v.x); for (const b of g.world.bodies.slice(4)) { const n = g.world.bodies.indexOf(b), off = g.riders.includes(b) ? v.x - l.vac[0] : b === v ? NaN : 0; if (b !== v) assert.ok(Math.hypot(b.x - off - was[n][0], b.y - was[n][1]) < 3 && Math.abs(b.a - was[n][2]) < 0.02, `${l.name}: ${b.kind} slid ${(b.x - off - was[n][0]).toFixed(1)}`); assert.ok(b.x - reachX(b) > 262 && b.x + reachX(b) < 690.5, `${l.name}: ${b.kind} leaves the room`); } }
  assert.ok(Math.abs(least - l.vac[0]) < 0.1 && Math.abs(most - l.vac[1]) < 0.1); assert.ok(g.riders.length && g.phase === 'aim' && g.dogs.every(d => !d.happy) && g.parts.every(p => p.b.hp === p.b.full), l.name);
}));
test('with the vacuum about, the same moment repeats and another moment often does not', () => LEVELS.forEach((l, i) => {
  if (!l.vac) return; const r = dice(i), after = (s: number[], k: number, cat = 0) => { const g = newGame(i + 1); shoot(g, { x: s[0], y: s[1] }, s[2], cat, k); return JSON.stringify(g.world.bodies.slice(4).filter(b => b.kind !== 'vac').map(b => [b.id, g.riders.includes(b) ? 0 : b.x, b.hp])) + score(g).total; };
  let useful = 0, other = 0; const nothing = score(newGame(i + 1)).total; for (let n = 0; n < 60; n++) { const s = randomShot(r), k = Math.floor(l.vac[2] * n / 60), late = (k + Math.floor(l.vac[2] / 2)) % l.vac[2], cat = n % l.cats.length, a = after(s, k, cat), b = after(s, late, cat); if (n % 6 === 0) assert.equal(a, after(s, k, cat)); const won = (t: string) => Number(t.slice(t.lastIndexOf(']') + 1)); if (won(a) === nothing && won(b) === nothing) continue; useful++; if (won(a) !== won(b)) other++; }
  assert.ok(useful >= 5 && other * 4 >= useful, `${l.name}: the moment decided ${other} of ${useful} useful shots`);
}));
test('a tower of eight boxes stands and falls asleep', () => {
  const w = new World(); w.add('floor', 0, 50, { w: 1000, h: 100 }); for (let i = 0; i < 8; i++) w.add('box', i % 2, -20 - i * 40, { w: 40, h: 40, density: 0.4 });
  for (let i = 0; i < 1200; i++) w.step(); assert.ok(w.quiet()); assert.ok(Math.abs(w.bodies[8].y + 300) < 3, `top at ${w.bodies[8].y}`);
});
test('the same shots give exactly the same room', () => LEVELS.forEach((_, i) => {
  const play = () => { const g = newGame(i + 1), r = dice(i + 5); while (g.phase === 'aim') { const s = randomShot(r); shoot(g, { x: s[0], y: s[1] }, s[2], 0, moment(g, r)); } return JSON.stringify(g.world.bodies.map(b => [b.id, b.x, b.y, b.a])); };
  assert.equal(play(), play());
}));
test('a processor with other last digits still gives the same room', () => {
  let same = 0, all = 0;
  LEVELS.forEach((_, i) => { for (let s = 0; s < 15; s++) {
    const play = (noise: number) => { const g = newGame(i + 1), r = dice(i + 50 * s), n = dice(s + 9); if (noise) g.world.digits = v => v * (1 + (n() - 0.5) * noise); while (g.phase === 'aim') { const s = randomShot(r); shoot(g, { x: s[0], y: s[1] }, s[2], 0, moment(g, r)); } return JSON.stringify([g.phase, score(g), g.world.bodies.map(b => [b.id, b.x, b.y, b.a, b.hp])]); };
    all++; if (play(0) === play(4e-16)) same++;
  } });
  console.log(`rounding: ${same} of ${all} games identical with noise in the last digit`); assert.equal(same, all);
});
test('nothing leaves the room and nothing gains energy', () => {
  let worst = 0, jump = 0, puff = 0; // more than it had at the launch, the tap or the last goodbye; and the most in one step (a squashed pile springs back slowly)
  LEVELS.forEach((l, i) => { for (let s = 0; s < 12; s++) {
    const g = newGame(i + 1), r = dice(s * 31 + i);
    while (g.phase === 'aim') {
      const [x, y, tap] = randomShot(r); launch(g, { x, y }); let e = g.world.energy(), last = e, puffed = 0, n = g.world.bodies.length;
      for (let k = 0; g.phase === 'fly'; k++) {
        const wasGrav = g.fly!.body.grav, { cat, used, age } = g.fly!, puffing = (cat === 'cassian' || cat === 'toby') && used >= 0 && age - used < (cat === 'cassian' ? 60 : 20); if (k === tap) trick(g); step(g); const now = g.world.energy();
        const blown = !!l.vac || !!l.wind && !g.fly?.touched, same = !blown && n === g.world.bodies.length && k !== tap && wasGrav === g.fly?.body.grav; if (same) { if (puffing) puff = Math.max(puff, now - e); else { worst = Math.max(worst, now - e - puffed); jump = Math.max(jump, now - last); } if (puffing) puffed = Math.max(puffed, now - e, 0); } else e += now - last; last = now; n = g.world.bodies.length;
        for (const b of g.world.bodies) if (b.im) assert.ok(b.x > -8 && b.x < WIDTH + 8 && b.y < 8 && b.y > -1310 && Math.abs(b.vx) < 1600 && Math.abs(b.vy) < 1600, `${l.name} shot ${s}: ${b.kind} at ${b.x.toFixed(0)} ${b.y.toFixed(0)}, speed ${b.vx.toFixed(0)} ${b.vy.toFixed(0)}`);
      }
    }
  } });
  const cat = 1134 * 740 * 740 / 2; console.log(`energy above the start: ${(worst / cat * 100).toFixed(2)}% of one launch, in one step ${(jump / cat * 100).toFixed(2)}%`); assert.ok(jump < cat * 0.015, /* a big cat wedged between a bed and a heavy thing slowly works himself up and out */  `one step gained ${(jump / cat * 100).toFixed(2)}%`); assert.ok(puff < cat * 0.12, `a puff between heavy things pushed ${(puff / cat * 100).toFixed(2)}%`); /* growing in a tight place is a real push, given back over half a second */ assert.ok(worst < cat * 0.04, `gained ${(worst / cat * 100).toFixed(2)}%`);
});
