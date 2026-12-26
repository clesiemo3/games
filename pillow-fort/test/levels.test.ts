import test from 'node:test';
import assert from 'node:assert/strict';
import { reachX, reachY } from '../src/physics.ts';
import { ARMOR, LESSONS, LEVELS, TOUGH, isDog } from '../src/levels.ts';
import { CAT, DOG, PULL, canHelp, score, stage, starsFor, help, launch, newGame, path, pullOf, shoot, step, trick } from '../src/game.ts';
import { dice, moment, playRandom, playWithCats, randomShot } from './bot.ts';

test('every level can be won by a player who sends the right cat, and the winning shots win again', () => LEVELS.forEach((l, i) => {
  let r = playWithCats(i + 1, 104729 + i, true), n = 1; while (!r.won && n < 60) r = playWithCats(i + 1, ++n * 104729 + i, true);
  assert.ok(r.won, `${l.name} was never won`); const g = newGame(i + 1); for (const [x, y, tap, pick, after] of r.list) shoot(g, { x, y }, tap, pick, after); assert.equal(g.phase, 'won', l.name); assert.equal(score(g).total, r.total);
}));
test('forts are inside the room, clear of the launcher, and dogs start upright and untouched', () => LEVELS.forEach((l, i) => {
  const g = newGame(i + 1); assert.ok(g.dogs.length && g.world.quiet(), l.name);
  for (const b of g.world.bodies.slice(4)) assert.ok(b.x - reachX(b) > 262 && b.x + reachX(b) < 690.5 && b.y + reachY(b) < 1, `${l.name}: ${b.kind} at ${b.x}`);
}));
test('the dotted line is the real flight', () => { const g = newGame(1), p = pullOf(-60, 40)!; launch(g, p); const line = path(p, 30, 30); for (let i = 0; i < 30; i++) step(g); assert.ok(Math.hypot(g.fly!.body.x - line[0].x, g.fly!.body.y - line[0].y) < 0.2); });
test('a pull back to the start cancels, and a long pull stays on the leash', () => { assert.equal(pullOf(5, -8), null); const p = pullOf(-900, 300)!; assert.ok(Math.hypot(p.x, p.y) <= PULL + 0.6); });
test('one trick for each cat, and only in the air', () => { const g = newGame(1); assert.equal(trick(g), false); launch(g, pullOf(-40, 60)!); for (let i = 0; i < 20; i++) step(g); assert.equal(trick(g), true); assert.equal(trick(g), false); });
test('three misses, also over a retry, bring one more cat', () => {
  let g = newGame(5); const miss = () => shoot(g, { x: 30, y: 10 }); miss(); miss(); assert.equal(canHelp(g), false); g = newGame(5, g.misses); miss(); assert.equal(canHelp(g), true); const n = g.cats.length; assert.ok(help(g)); assert.equal(g.cats.length, n + 1); assert.equal(canHelp(g), false);
  miss(); miss(); miss(); assert.equal(g.phase, 'out'); assert.ok(help(g)); assert.equal(g.phase, 'aim');
});

test('any win beats any loss: one dog is worth more than everything a level can break', () => LEVELS.forEach(l => {
  const all = l.put.reduce((n, [k]) => n + (isDog(k) ? 0 : TOUGH[k as keyof typeof TOUGH].points), 0) + (l.wear ?? []).reduce((n, a) => n + (a ? ARMOR[a].points : 0), 0); assert.ok(all < DOG, `${l.name}: ${all}`); assert.ok(l.stars[0] > DOG && l.stars[1] > l.stars[0], l.name);
  const most = l.put.filter(([k]) => isDog(k)).length * DOG + all + (l.cats.length - 1) * CAT; assert.ok(l.stars[1] <= most, `${l.name}: three stars at ${l.stars[1]} of ${most}`); assert.equal(starsFor(l, 0), 1);
}));
test('points add up, cats at home count only for a win, and helpers never do', () => {
  const g = newGame(1); shoot(g, { x: 30, y: 10 }); assert.equal(score(g).cats, 0); for (let i = 0; i < 2; i++) shoot(g, { x: 30, y: 10 }); help(g); assert.equal(g.phase, 'aim'); g.phase = 'won'; g.dogs[0].happy = true; assert.deepEqual(score(g), { dogs: DOG, broken: 0, cats: 0, total: DOG });
  let seen = 0; LEVELS.forEach((_, i) => { for (let s = 0; s < 20; s++) { const r = playRandom(i + 1, s * 7919 + i); if (!r.won) continue; seen++; const g = newGame(i + 1); for (const [x, y, tap, pick, after] of r.shots) shoot(g, { x, y }, tap, pick, after); const p = score(g); assert.equal(p.total, p.dogs + p.broken + p.cats); assert.equal(p.dogs, g.dogs.length * DOG); assert.equal(p.cats, (g.level.cats.length - r.shots.length) * CAT); assert.equal(p.broken > 0, g.broken > 0); } }); assert.ok(seen > 50);
});
test('things wear in stages and break by toughness: pillow, box, book', () => {
  const hits = (kind: 'pillow' | 'box' | 'book') => { const g = newGame(1, 0, { room: 'living', name: '', cats: Array(12).fill('toby'), put: [[kind, 420], [kind, 420], ['winston', 640]], stars: [0, 0] }); let n = 0; const stages = new Set<number>(); while (!g.broken && g.phase === 'aim' && n < 12) { shoot(g, { x: -74, y: 4 }); g.parts.forEach(p => stages.add(stage(p.b))); n++; if (g.parts.every(p => p.b.hp <= 0)) break; } return g.broken ? n : 99; };
  assert.equal(hits('pillow'), 1); assert.ok(TOUGH.pillow.hp < TOUGH.box.hp && TOUGH.box.hp < TOUGH.book.hp && TOUGH.book.hp < TOUGH.stool.hp); assert.ok(hits('book') > 1);
});
test('after every shot no dog hangs in the air and no loose bit is left holding nothing', () => LEVELS.forEach((l, i) => { for (let s = 0; s < 15; s++) {
  const g = newGame(i + 1), r = dice(s * 77 + i); while (g.phase === 'aim') { const q = randomShot(r); shoot(g, { x: q[0], y: q[1] }, q[2], 0, moment(g, r)); if (g.phase !== 'aim') break; const was = g.world.bodies.map(b => [b, b.x, b.y] as const); const hp = g.parts.map(p => p.b.hp);
    g.world.wake(); for (let k = 0; k < (l.vac ? l.vac[2] : 120); k++) step(g); /* the vacuum is back where it was after a whole round */ for (const [b, x, y] of was) assert.ok(Math.hypot(b.x - x, b.y - y) < (b.kind === 'bolster' ? 12 : 4), `${l.name} seed ${s}: ${b.kind} went ${Math.hypot(b.x - x, b.y - y).toFixed(1)} after the tidying`); assert.deepEqual(g.parts.map(p => p.b.hp), hp); }
} }));
test('the lessons can be done: a plain shot, then a flop between the boxes', () => {
  const find = (n: number, tap: number[]) => { let won = 0; for (let y = 0; y < 74; y += 6) for (let x = -72; x < -20; x += 6) for (const t of tap) { const p = pullOf(x, y)!, g = newGame(1, 0, LESSONS[n]); shoot(g, p, t); if (g.phase === 'won') { won++; break; } } return won; };
  assert.ok(find(0, [-1]) > 5); assert.ok(find(1, [40, 50, 60, 70, 80, 90, 100, 110, 120]) > 10);
});
