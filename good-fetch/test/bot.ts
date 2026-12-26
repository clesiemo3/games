// Simulated players. They aim by looking a little way ahead, as people do, and their finger is never quite where they meant.
import { CATS } from '../src/cats.ts';
import { dice } from '../src/levels.ts';
import { FROM, GRAVITY, SPEED, bat, canBat, copy, left, newGame, peek, step, toss } from '../src/sim.ts';
import type { CatId, Game, Level } from '../src/sim.ts';
export type Player = { looks: number; ahead: number; finger: number; doubt: number };
export const PLAYERS = {
  average: { looks: 9, ahead: 2, finger: 0.017, doubt: 0.9 }, // considers a few throws, sees two bounces ahead
  careful: { looks: 22, ahead: 4, finger: 0.006, doubt: 0.3 },
  first: { looks: 1, ahead: 1, finger: 0.05, doubt: 1 }, // throws anywhere
};
/** The angle that sends a ball through a point if nothing is in the way. */
export function aimAt(x: number, y: number) {
  const far = (a: number) => { const v = Math.cos(a) * SPEED, t = (-v + Math.sqrt(v * v + 2 * GRAVITY * (y - FROM.y))) / GRAVITY; return Math.sin(a) * SPEED * t; };
  let lo = 0, hi = 1.25; const dx = Math.abs(x - FROM.x); for (let i = 0; i < 20; i++) { const m = (lo + hi) / 2; if (far(m) < dx) lo = m; else hi = m; } return Math.sign(x - FROM.x) * lo;
}
/** What a throw seems worth: the bulbs lit within the first few bounces. */
function guess(g: Game, angle: number, p: Player, trick: boolean) {
  const c = copy(g); c.quiet = true; toss(c, angle, trick); const before = left(g);
  for (let i = 0; i < 300 && c.flight.length; i++) { step(c); if (c.flight[0] && c.flight[0].hits >= p.ahead) break; }
  return (before - left(c)) + c.chain * 0.2;
}
export const flyOut = (g: Game, roll = () => 0) => { let n = 0; while ((g.flight.length || g.sparks.length) && n < 6000) { step(g); n++; if (canBat(g) && g.flight.some(b => b.y > 400 && b.vy > 0) && roll() < 0.1) bat(g); } return n; };
export function play(level: Level, seed: number, p: Player = PLAYERS.average, cat?: CatId, n = 60): Game {
  const roll = dice(seed), able = CATS.filter(c => c.from <= n), g = newGame(level, cat ?? able[Math.floor(roll() * able.length)].id); g.quiet = true;
  while (!g.over && g.thrown < 80) {
    const wait = Math.floor(roll() * 200); for (let i = 0; i < wait; i++) step(g);
    const trick = g.tricks > 0 && g.thrown > 0 && roll() < 0.4; let best = 0, top = -9;
    const wished = g.bulbs.filter(b => b.mark && !b.lit && (!b.order || b.order === g.next));
    for (let i = 0; i < p.looks; i++) { const m = p.looks > 1 && i % 3 ? wished[Math.floor(roll() * wished.length)] : null, a = m ? aimAt(m.x, m.y) + (roll() - 0.5) * 0.05 : (roll() * 2 - 1) * 1.3, v = guess(g, a, trick && g.cat === 'midna' ? { ...p, ahead: 5 } : p, trick) + (roll() + roll() - 1) * p.doubt; if (v > top) { top = v; best = a; } }
    if (!toss(g, best + (roll() + roll() + roll() - 1.5) * 1.6 * p.finger, trick)) throw new Error(`the throw was refused: ${g.level.name}, ${g.balls} balls, ${g.flight.length} in the air`);
    if (flyOut(g, roll) >= 6000) throw new Error(`a ball never landed: ${g.level.name} ${JSON.stringify(g.flight[0])}`);
  }
  return g;
}
export { peek };
