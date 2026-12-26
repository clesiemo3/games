// Chooses a seed for the numbered windows after 40, so that they get harder in an even line with an easier one at the start of each group, and sets the star marks.
// npm run tune does all of them, npm run tune -- 47 63 only those. Writes src/tuned.ts. Windows 1 to 40 have been played and never change.
import { execFile } from 'node:child_process';
import { writeFileSync } from 'node:fs';
import { TUNED } from '../src/tuned.ts';
import { COUNT, OLD, PER, SPECS, build } from '../src/windows.ts';
import { play, type Blind } from '../test/bot.ts';
const TRIES = 150, SEEDS = 90, share = (g: { won: boolean }[]) => g.filter(x => x.won).length / g.length, part = process.argv[2] === '--one' ? Number(process.argv[3]) : 0;
/** Share of tries the middling player should win. */
const wanted = (n: number) => 0.52 - 0.34 * ((n - OLD - 1) / (COUNT - OLD - 1)) + [0.2, 0.08, 0, -0.03, -0.06][(n - 1) % PER];
function tune(n: number) {
  const want = wanted(n), least = n > COUNT - 10 ? 0.6 : 0.64; let best = { off: 9, seed: 0, mid: 0, top: 0, marks: [0, 0] };
  for (let k = 0; k < SEEDS && best.off > 0.02; k++) {
    const seed = n * 1000 + k; if (build(n, seed).cats.size !== SPECS[n - 1].asleep) continue; const goes = (skill: 'middling' | 'careful') => Array.from({ length: TRIES }, (_, i) => play(build(n, seed), skill, i, 300)), mids = goes('middling'), mid = share(mids); if (Math.abs(mid - want) >= best.off) continue;
    const tops = goes('careful'), top = share(tops); if (top < Math.max(least, mid)) continue;
    const cats = [...mids, ...tops].filter(g => g.won).map(g => g.puts).sort((a, b) => a - b), pairs = SPECS[n - 1].goal.what === 'pairs' && !SPECS[n - 1].more.list && SPECS[n - 1].goal.n, long = cats[Math.floor(cats.length / 2)], three = cats[Math.floor(cats.length * .3)];
    if (!pairs && three < (n === 56 ? 5 : 8)) continue; // over before it began
    // What a window shows must matter: somebody who overlooks it has to win clearly less often. The two windows that first show a shape may be mild.
    const { walk, walls } = SPECS[n - 1].more, blind = (b: Blind) => share(Array.from({ length: TRIES }, (_, i) => play(build(n, seed), 'careful', i, 300, undefined, b))); if ((walk && blind('walk') > top - .12) || (walls && n !== 41 && n !== 46 && blind('wall') > top - .12)) continue;
    // These players never save up for two lines at once, so those marks are set by hand. Short windows are better ones.
    const off = Math.abs(mid - want) + (pairs ? 0 : Math.max(0, long - 30) / 300); if (off < best.off) best = { off, seed, mid, top, marks: pairs ? [4 + pairs * 9, 10 + pairs * 16] : [three, Math.min(SPECS[n - 1].more.list ?? 999, Math.max(three + 1, cats[Math.floor(cats.length * .7)] + 1))] };
  }
  return { ...best, want };
}
if (part) console.log(JSON.stringify(tune(part)));
else {
  const only = process.argv.slice(2).map(Number), todo = Array.from({ length: COUNT - OLD }, (_, i) => OLD + 1 + i).filter(n => !only.length || only.includes(n)), out = [...TUNED];
  await Promise.all([1, 2, 3, 4, 5].map(async () => { for (let n = todo.shift(); n; n = todo.shift()) { const b = JSON.parse(await new Promise<string>((ok, no) => execFile(process.execPath, [new URL(import.meta.url).pathname, '--one', String(n)], (e, text) => (e ? no(e) : ok(text))))); out[n - 1] = [b.seed, b.marks[0], b.marks[1]]; console.log(`${n} ${SPECS[n - 1].name}: wanted ${Math.round(b.want * 100)}%, middling ${Math.round(b.mid * 100)}%, careful ${Math.round(b.top * 100)}%, stars ${b.marks}${b.seed ? '' : ' NONE FOUND'}`); } }));
  writeFileSync(new URL('../src/tuned.ts', import.meta.url), `// Written by npm run tune: seed, most cats for three stars, most cats for two.\nexport const TUNED: [number, number, number][] = [${out.map(t => `[${t}]`).join(', ')}];\n`);
}
