// How much limited exits change the difficulty: the same sizes, colours and cushions, with open edges, gaps, two doors and one door.
import { able, begin, ease } from '../src/logic.ts'; import { make, plain, type Spec } from '../src/make.ts';
const N = 80, sizes: [string, Partial<Spec>][] = [['easy', { w: 6, h: 6, fill: 0.7, kinds: 4, cushions: 6 }], ['medium', { w: 6, h: 7, fill: 0.7, kinds: 4, cushions: 5 }], ['hard', { w: 7, h: 8, fill: 0.72, kinds: 5, cushions: 5 }]];
for (const [name, size] of sizes) for (const [how, edge] of [['open', {}], ['12 gaps', { doors: 12 }], ['2 doors', { doors: 2, turn: true }], ['1 door', { doors: 1, turn: true }]] as [string, Partial<Spec>][]) {
  const all = Array.from({ length: N }, (_, i) => make({ ...plain, ...size, ...edge }, i + 1)), e = all.map(l => ease(l, 60)).sort((a, b) => a - b), avg = (f: (l: (typeof all)[0]) => number) => (all.reduce((s, l) => s + f(l), 0) / N).toFixed(1);
  console.log(name.padEnd(7), how.padEnd(8), 'ease', (e.reduce((a, b) => a + b, 0) / N).toFixed(2), 'hardest quarter', e[N / 4].toFixed(2), 'cats', avg(l => l.cats.length), 'can leave at the start', avg(l => able(l, begin(l)).length));
}
