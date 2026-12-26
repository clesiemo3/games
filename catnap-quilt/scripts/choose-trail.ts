// Picks the Quilt Trail's quilts by how much thinking they take. Prints src/trail-data.ts's codes and twists.
// The list is plain data: run this only to draft a new one, never to change quilts people have finished.
import { makePuzzle, type Puzzle } from '../src/puzzle.ts';
import { trace, PER } from '../src/trail.ts';
import type { Twist } from '../src/trail-data.ts';

// tier, hardest step allowed, the slice of candidates (easy to tricky) the chapter spans, twists by place
const PLAN: [string, number, number, number, number, number[], number[]][] = [
  ['A', 1, 1, 0, .7, [], []], ['E', 1, 2, .2, .8, [], []], ['B', 2, 2, .05, .8, [], []], ['F', 2, 3, .3, .9, [], []],
  ['C', 3, 3, .05, .8, [], []], ['G', 3, 4, .05, .8, [3, 5, 7, 9], []], ['D', 3, 4, .05, .8, [], [2, 5, 7, 9]], ['H', 3, 4, .2, .97, [3, 8], [5, 9]],
];
const COUNT = 300;
const out: string[] = [], twists: Record<string, Twist> = {};
for (const [tier, low, high, from, to, early, blanket] of PLAN) {
  const all: { p: Puzzle; t: ReturnType<typeof trace> }[] = [];
  for (let i = 0; i < COUNT; i++) {
    const p = makePuzzle(tier + 'T' + String(i).padStart(4, '0')), t = trace(p, {});
    if (t.solved && t.hardest >= low && t.hardest <= high) all.push({ p, t });
  }
  all.sort((a, b) => a.t.hardest - b.t.hardest || a.t.work - b.t.work || (a.p.code < b.p.code ? -1 : 1));
  const chosen = Array.from({ length: PER }, (_, k) => all[Math.round((from + (to - from) * k / (PER - 1)) * (all.length - 1))]);
  if (new Set(chosen).size !== PER) throw new Error(`${tier}: too few candidates (${all.length})`);
  chosen.forEach(({ p, t }, k) => {
    // Early sleeper: the cat that gives the least away, so the quilt still takes some thought.
    if (early.includes(k)) {
      const [work, cell] = p.solution.map(c => [trace(p, { asleep: c }).work, c]).sort((a, b) => b[0] - a[0] || a[1] - b[1])[0];
      if (!work) throw new Error(`no early sleeper for ${p.code}`);
      twists[p.code] = { asleep: cell };
    }
    if (blanket.includes(k)) {
      let best: [number, number] | null = null, score = -1;
      for (let a = 0; a < p.n; a++) for (let b = a + 1; b < p.n; b++) {
        const under = p.region.flatMap((g, i) => (g === a || g === b ? [i] : []));
        const touching = under.some(i => [i - 1, i + 1, i - p.n, i + p.n].some(j => p.region[j] === (p.region[i] === a ? b : a) && (Math.abs(j - i) > 1 || Math.floor(j / p.n) === Math.floor(i / p.n))));
        if (!touching || under.length > p.n * p.n * .4) continue;
        const u = trace(p, { blanket: [a, b] });
        // The longer the blanket stays on, the more it matters, without asking for harder steps.
        if (u.solved && u.hardest <= Math.max(3, t.hardest) && u.liftAt > score) { score = u.liftAt; best = [a, b]; }
      }
      if (!best || score < 1) throw new Error(`no blanket for ${p.code}`);
      twists[p.code] = { blanket: best };
    }
  });
  const show = chosen.map(({ p, t }) => { const u = trace(p, twists[p.code] ?? {}); return `${u.hardest}/${u.steps}/${u.work}${twists[p.code] ? (twists[p.code].blanket ? `b@${u.liftAt}` : 'e') : ''}`; });
  console.error(tier, `of ${all.length}:`, show.join(' '));
  out.push(chosen.map(c => c.p.code).join(' '));
}
// Writes the codes and twists into src/trail-data.ts, keeping its names and words.
import { readFileSync, writeFileSync } from 'node:fs';
const file = new URL('../src/trail-data.ts', import.meta.url);
let k = 0;
const list = Object.entries(twists).map(([c, t]) => `${c}: { ${t.blanket ? `blanket: [${t.blanket.join(', ')}]` : `asleep: ${t.asleep}`} }`);
const lines = Array.from({ length: Math.ceil(list.length / 4) }, (_, i) => `  ${list.slice(i * 4, i * 4 + 4).join(', ')},`);
writeFileSync(file, readFileSync(file, 'utf8').replace(/codes: '[^']*'/g, () => `codes: '${out[k++]}'`)
  .replace(/(EXTRAS[^\n]*= \{\n)[^]*?\n\};/, `$1${lines.join('\n')}\n};`));
