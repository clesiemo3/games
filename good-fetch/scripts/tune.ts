// Finds how many balls each level needs so that the average simulated player wins as often as it should, and writes src/tuned.ts.
// npm run tune            all levels      npm run tune -- 12 15      only these
import { writeFileSync } from 'node:fs';
import { Worker, isMainThread, parentPort, workerData } from 'node:worker_threads';
import { availableParallelism } from 'node:os';
import { COUNT, lay, level, wish } from '../src/levels.ts';
import { TUNED } from '../src/tuned.ts';
import { play } from '../test/bot.ts';
const GAMES = 200;
/** 92% at first, 60% at the end. A new place starts a little kinder. */
export const target = (n: number) => 0.92 - 0.31 * (n - 1) / (COUNT - 1) + (n > 10 ? [0.05, 0.03, 0.01, 0, 0, 0.02, 0, 0, -0.01, -0.03][(n - 1) % 10] : 0);
/** Bulbs wished for: from 8 at first to about 24, uneven on purpose. */
const marks = (n: number) => { const seeds = lay(n - 1).seeds, must = seeds.filter(s => s.order).length, m = n < 6 ? 6 + n * 2 : 14 + Math.round(n * 0.14) + [0, 2, -2, 1, 3, -1, 2, 0, 1, 3][n % 10] + ({ 50: 4, 55: 4, 58: -6 }[n] ?? 0); return Math.min(seeds.length, m + (must ? 1 : 0)); };
function rate(n: number, roll: number, balls: number, games: number) { const l = level(n), base = lay(n - 1); wish(base.seeds, marks(n), n * 977 + roll); const at = { ...l, seeds: base.seeds, balls }, left: number[] = []; let won = 0; for (let i = 0; i < games; i++) { const g = play(at, n * 1000 + i, undefined, undefined, n); if (g.over === 'won') { won++; left.push(g.balls); } } return { rate: won / games, left: left.sort((a, b) => a - b) }; }
if (isMainThread) {
  const only = process.argv.slice(2).map(Number), todo = only.length ? only : Array.from({ length: COUNT }, (_, i) => i + 1), out = TUNED.map(t => [...t]);
  await Promise.all(Array.from({ length: Math.min(todo.length, Math.max(2, availableParallelism() - 3)) }, () => new Promise<void>(done => { const w = new Worker(new URL(import.meta.url), { workerData: 1 }), next = () => { const n = todo.shift(); if (!n) { void w.terminate(); done(); return; } w.postMessage(n); }; w.on('message', m => { out[m.n - 1] = m.row; console.log(m.n, m.row.join(' '), m.rate.toFixed(2), 'wanted', target(m.n).toFixed(2)); next(); }); next(); })));
  writeFileSync(new URL('../src/tuned.ts', import.meta.url), `// [bulbs to light, balls, balls left for two stars, for three, which spread of wishes]. Written by npm run tune.\nexport const TUNED: [number, number, number, number, number][] = [\n${Array.from({ length: 6 }, (_, p) => '  ' + out.slice(p * 10, p * 10 + 10).map(t => `[${t.join(', ')}]`).join(', ')).join(',\n')},\n];\n`);
} else if (workerData === 1) parentPort!.on('message', (n: number) => {
  // Of a few ways to spread the wishes, the one that comes closest with the usual number of balls. Then more or fewer balls.
  const usual = 9; let roll = 0, near = 9; for (let k = 0; k < 4; k++) { const off = Math.abs(rate(n, k, usual, 50).rate - target(n)); if (off < near) { near = off; roll = k; } }
  let balls = usual, r = rate(n, roll, usual, GAMES); near = Math.abs(r.rate - target(n)); const way = r.rate > target(n) ? -1 : 1;
  for (let b = usual + way; b >= 6 && b <= 14; b += way) { const q = rate(n, roll, b, GAMES), off = Math.abs(q.rate - target(n)); if (off < near) { near = off; balls = b; r = q; } if ((q.rate - target(n)) * way > 0) break; }
  const q = (f: number) => r.left[Math.floor(r.left.length * f)] ?? 1, two = Math.max(1, q(0.4)); parentPort!.postMessage({ n, row: [marks(n), balls, two, Math.max(two + 1, q(0.75)), roll], rate: r.rate });
});
