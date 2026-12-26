// How far simulated players get in the endless day: npm run balance [-- games [first seed]]
import { newDay } from '../src/logic.ts';
import { play, type Skill } from '../test/bot.ts';
const games = Number(process.argv[2]) || 200, first = Number(process.argv[3]) || 1, middle = (v: number[], k = 0.5) => v.sort((a, b) => a - b)[Math.floor(v.length * k)];
console.log(`share of ${games} players who get past each hour, in %, and cats placed in that hour\n\nskill    ` + Array.from({ length: 18 }, (_, i) => String(i + 1).padStart(4)).join('') + '   middle hour (quarter to three quarters), cats placed');
for (const skill of ['casual', 'middling', 'careful'] as Skill[]) {
  const ends: number[] = [], cats: number[] = [], took: number[][] = [];
  for (let s = first; s < first + games; s++) { let h = 1, from = 0; const g = play(newDay(s), skill, s, 2000, g => { if (g.hour > h) { (took[h] ??= []).push(g.puts - from); from = g.puts; h = g.hour; } }); ends.push(g.hour); cats.push(g.puts); }
  console.log(skill.padEnd(9) + Array.from({ length: 18 }, (_, i) => String(Math.round(ends.filter(e => e > i + 1).length / games * 100)).padStart(4)).join('') + `   ${middle(ends)} (${middle(ends, .25)} to ${middle(ends, .75)}), ${middle(cats)}`);
  console.log('  cats   ' + Array.from({ length: 18 }, (_, i) => String(took[i + 1] ? middle(took[i + 1]) : '').padStart(4)).join(''));
}
