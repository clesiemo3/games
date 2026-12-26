// Three players, `games` games each: one who shoots anywhere, and two who try six shots in their head, one sending the cat the hint box names for the job and one a cat it does not.
// `node scripts/balance.ts [games] [level]`
import { LEVELS } from '../src/levels.ts';
import { playRandom, playWithCats } from '../test/bot.ts';
import { many } from './many.ts';
const games = Number(process.argv[2] ?? 100), only = Number(process.argv[3] ?? 0), pc = (n: number) => `${(n / games * 100).toFixed(0).padStart(4)}%`;
if (only) {
  const l = LEVELS[only - 1], i = only - 1; let any = 0, right = 0, wrong = 0;
  for (let s = 1; s <= games; s++) { if (playRandom(only, s * 7919 + i).won) any++; if (playWithCats(only, s * 104729 + i, true).won) right++; if (playWithCats(only, s * 104729 + i, false).won) wrong++; }
  console.log(`${String(only).padStart(2)} ${l.name.padEnd(24)} ${l.cats.length}     ${pc(any)}      ${pc(right)}      ${pc(wrong)}${right <= wrong && l.room !== 'living' ? '   THE WRONG CAT DOES AS WELL' : ''}`);
} else {
  const rows = await many(import.meta.url, [games]); console.log('   level                    cats  anywhere  right cat  wrong cat\n' + rows.join('\n'));
  for (const room of new Set(LEVELS.map(l => l.room))) { const of = rows.filter((_, i) => LEVELS[i].room === room).map(r => [...r.matchAll(/(\d+)%/g)].map(m => Number(m[1]))), mid = (k: number) => (of.reduce((n, r) => n + r[k], 0) / of.length).toFixed(0); console.log(`${room.padEnd(8)} anywhere ${mid(0)}%  right ${mid(1)}%  wrong ${mid(2)}%`); }
}
