// Plays every level many times and writes BALANCE.md.   node scripts/balance.ts [games per level] [--suggest]
import { writeFileSync } from 'node:fs';
import { LEVELS, levelSeed } from '../src/levels.ts';
import { needed, rate } from './play.ts';
const games = Number(process.argv[2]) || 200, suggest = process.argv.includes('--suggest');
// --levels 31-100 works on a part only (to run several at once), and nothing is written.
const part = process.argv.includes('--levels'), [from, to] = (part ? process.argv[process.argv.indexOf('--levels') + 1] : '').split('-').map(Number);
// How often the careful player should win, from level 31 on: easy where something is new, then a wave that rises and rests.
const TEACH = [30, 44, 59, 74, 89], WAVE = [0.82, 0.74, 0.86, 0.7, 0.8, 0.62, 0.88];
const pct = (n: number) => `${Math.round(n * 100)}%`, rows: string[] = [], tuned: number[][] = [];
LEVELS.forEach((level, i) => {
  if (part && (i + 1 < from || i + 1 > to)) return;
  const run = (who: 'careful' | 'careless') => Array.from({ length: games }, (_, g) => needed(level, levelSeed(i + 1, g + (suggest ? 100000 : 0)), who, 90)).sort((a, b) => a - b);
  const a = run('careful'), b = run('careless'), at = (q: number) => a[Math.min(games - 1, Math.floor(q * games))];
  // Gentle start, harder later, with an easier level after each hard one.
  const goal = i < 5 ? 0.97 : [0.9, 0.84, 0.88, 0.78, 0.84, 0.88, 0.74, 0.86, 0.76, 0.68, 0.84, 0.72, 0.74, 0.66, 0.78, 0.72, 0.64, 0.6, 0.72, 0.8, 0.62, 0.58, 0.66, 0.54, 0.5][i - 5] ?? (TEACH.includes(i) ? 0.92 : WAVE[i % 7] - (i > 80 ? 0.04 : 0));
  const m = suggest ? Math.max(at(goal) === Infinity ? 90 : at(goal), i < 5 ? 12 : 10) : level.moves;
  if (suggest) { tuned.push([m, Math.max(1, m - at(goal * 0.6)), Math.max(2, m - at(goal * 0.25))]); }
  const [two, three] = suggest ? tuned[tuned.length - 1].slice(1) : level.stars;
  rows.push(`| ${i + 1} | ${level.goals.map(g => `${g.t}${g.k ?? g.s ?? ''}`).join(', ')} | ${m} | ${pct(rate(a, m))} | ${pct(rate(b, m))} | ${pct(rate(a, m - two))} | ${pct(rate(a, m - three))} | ${at(0)} / ${at(0.5)} |`);
  console.log(rows[rows.length - 1]);
});
if (suggest) console.log(JSON.stringify(tuned));
else if (!part) writeFileSync(new URL('../BALANCE.md', import.meta.url), `# How hard each level is
Made by \`npm run balance\`: ${games} different starts per level for each automatic player. The careful one takes the best swap it can see one step ahead, and never uses helpers. The careless one takes any swap that works. The stars columns are the careful player's.

| Level | Goals | Moves | Careful wins | Careless wins | 2 stars or more | 3 stars | Fewest / middle moves needed |
|---|---|---|---|---|---|---|---|
${rows.join('\n')}
`);
