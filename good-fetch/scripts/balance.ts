// How the simulated players do on every level: npm run balance, or npm run balance -- 12 15 for some.
import { COUNT, level } from '../src/levels.ts';
import { CATS } from '../src/cats.ts';
import { PLAYERS, play } from '../test/bot.ts';
const only = process.argv.slice(2).map(Number), games = 100;
for (let n = 1; n <= COUNT; n++) {
  if (only.length && !only.includes(n)) continue;
  const l = level(n), run = (p: keyof typeof PLAYERS, k: number) => { let w = 0, t = 0, three = 0; for (let i = 0; i < k; i++) { const g = play(l, n * 7777 + i, PLAYERS[p], undefined, n); t += g.thrown; if (g.over === 'won') { w++; if (g.balls >= l.three) three++; } } return { w: w / k, t: t / k, three: three / k }; };
  const a = run('average', games), c = run('careful', 40), f = run('first', 40), by = only.length ? '  ' + CATS.filter(c => c.from <= n).map(c => { let w = 0; for (let i = 0; i < 60; i++) if (play(l, i, PLAYERS.average, c.id, n).over === 'won') w++; return `${c.id} ${(w / 60).toFixed(2)}`; }).join(' ') : '';
  console.log(`${String(n).padStart(2)} average ${a.w.toFixed(2)} (${a.t.toFixed(1)} throws, 3 stars ${a.three.toFixed(2)})  careful ${c.w.toFixed(2)}  anywhere ${f.w.toFixed(2)}  ${l.name}${by}`);
}
