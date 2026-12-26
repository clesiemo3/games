// Star marks from play. A planner tries `tries` random shots for each cat and keeps the best; a careful player sends the right cat and tries three shots; a player without a plan just shoots.
// (The living room keeps its marks from random play, where that wins often.) Two stars: what the careful player reaches in the better half of the games won. Three: what the planner reaches in most games, and at least what one careful win in seven does.
import { LEVELS } from '../src/levels.ts';
import { CAT, copy, newGame, score, shoot } from '../src/game.ts';
import { many } from './many.ts';
import { dice, moment, playWithCats, randomShot } from '../test/bot.ts';
const tries = 30, plans = Number(process.argv[2] ?? 7), games = Number(process.argv[3] ?? 120), only = Number(process.argv[4] ?? 0);
const at = (list: number[], q: number) => list.sort((a, b) => a - b)[Math.min(list.length - 1, Math.floor(list.length * q))] ?? 0;
if (!only) console.log((await many(import.meta.url, [plans, games])).join('\n')); else LEVELS.forEach((l, i) => {
  const no = i + 1; if (no !== only) return; const planned: number[] = [], wild: number[] = [];
  for (let p = 0; p < plans; p++) { const r = dice(p * 101 + no); let g = newGame(no); while (g.phase === 'aim') { let best = -1, pick = g; for (let t = 0; t < tries; t++) { const s = randomShot(r), n = copy(g); shoot(n, { x: s[0], y: s[1] }, s[2], Math.floor(r() * g.cats.length), moment(g, r)); const v = score(n).total + (n.phase === 'won' ? CAT : 0); if (v > best) { best = v; pick = n; } } g = pick; } planned.push(g.phase === 'won' ? score(g).total : 0); }
  for (let s = 0; s < games; s++) { const g = newGame(no), r = dice(s * 613 + no); while (g.phase === 'aim') { const q = randomShot(r); shoot(g, { x: q[0], y: q[1] }, q[2], 0, moment(g, r)); } wild.push(g.phase === 'won' ? score(g).total : 0); }
  const wins = Array.from({ length: games }, (_, s) => playWithCats(no, s * 331 + no, true, 3).total).filter(v => v), two = Math.floor(at(wins, 0.5) / 10) * 10, three = Math.max(two + 20, Math.floor(Math.max(at(planned, 0.35), at(wins, 0.86)) / 10) * 10);
  console.log(`${String(no).padStart(2)} ${l.name.padEnd(24)} stars: [${two}, ${three}]  planner won ${planned.filter(v => v).length} of ${plans}, without a plan ${(wild.filter(v => v >= three).length / games * 100).toFixed(1)}% get three, careful ${(wins.filter(v => v >= three).length / games * 100).toFixed(0)}%`);
});
