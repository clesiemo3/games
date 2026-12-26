// A simulated player with no plan: any pull that goes to the right, any moment for the tap.
import { barrier, copy, goodAt, newGame, pullOf, score, shoot, wait } from '../src/game.ts';
import type { Game } from '../src/game.ts';
import type { Level } from '../src/levels.ts';
import { sin, cos } from '../src/physics.ts';
export type Shot = [x: number, y: number, tap: number, pick?: number, after?: number];
export function dice(seed: number) { let s = seed >>> 0; return () => { s = (s + 0x6d2b79f5) >>> 0; let t = Math.imul(s ^ (s >>> 15), s | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
export function randomShot(r: () => number): Shot { const a = -0.15 + r() * 1.45, d = 40 + r() * 34, p = pullOf(-cos(a) * d, sin(a) * d)!; return [p.x, p.y, r() < 0.25 ? -1 : 20 + Math.floor(r() * 130)]; }
/** How long to wait before a shot: any moment of the vacuum's round. */
export const moment = (g: Game, r: () => number) => g.level.vac ? Math.floor(r() * g.level.vac[2]) : 0;
/** Plays a level with random shots. Gives the shots if they won, else null; `hits` counts shots that sent a dog home. */
export function playRandom(no: number, seed: number) {
  const g = newGame(no), r = dice(seed), shots: Shot[] = []; let hits = 0;
  while (g.phase === 'aim') { const s = randomShot(r), was = g.dogs.filter(d => d.happy).length; s[3] = 0; s[4] = moment(g, r); shoot(g, { x: s[0], y: s[1] }, s[2], 0, s[4]); shots.push(s); if (g.dogs.filter(d => d.happy).length > was) hits++; }
  return { won: g.phase === 'won', shots, hits };
}
/** How far a game has come: points, and what is worn but not yet broken. */
const come = (g: Game) => score(g).total + (g.phase === 'won' ? 400 : 0) - g.dogs.reduce((n, d) => n + d.hp, 0) * 0.5 - g.parts.reduce((n, p) => n + (p.b.hp > 0 && p.b.hp < Infinity ? p.b.hp : 0), 0) * 0.02;
/** A player who tries a few shots in their head. `match`: sends the cat whose "Good against" line names what stands before a dog, and when a way is clear, one that no other dog needs. Without `match`: a cat that is good against none of it, while there is one. */
export function playWithCats(no: number | Level, seed: number, match: boolean, tries = 6) {
  const g = typeof no === 'number' ? newGame(no) : newGame(1, 0, no), r = dice(seed), level = g.level; const list: Shot[] = [];
  const choice = (g: Game) => {
    const see = g.dogs.filter(d => !d.happy).map(d => barrier(g, d)), wants = see.filter(m => m !== null).map(goodAt), all = g.cats.map((_, i) => i), useful = all.filter(i => wants.includes(g.cats[i])), spare = all.filter(i => !wants.includes(g.cats[i]));
    const fits = match ? (see.includes(null) && spare.length ? spare : useful) : spare, pool = fits.length ? fits : all; return pool[Math.floor(r() * pool.length)];
  };
  while (g.phase === 'aim') {
    const vac = !!level.vac; let pick = vac ? 0 : choice(g), best = -1e9, shot: Shot = [...randomShot(r), pick, 0] as Shot;
    for (let t = 0; t < tries; t++) { const s = randomShot(r), n = copy(g), after = moment(g, r); if (vac) { wait(n, after); if (n.phase !== 'aim') { best = 1e9; shot = [s[0], s[1], s[2], 0, after]; break; } pick = choice(n); } shoot(n, { x: s[0], y: s[1] }, s[2], pick); if (come(n) > best) { best = come(n); shot = [s[0], s[1], s[2], pick, after]; } } // with a vacuum about, the moment comes first and then the look
    shoot(g, { x: shot[0], y: shot[1] }, shot[2], shot[3], shot[4]); list.push(shot);
  }
  return { won: g.phase === 'won', list, total: g.phase === 'won' ? score(g).total : 0 };
}
