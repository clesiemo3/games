// Picks the 90 numbered couches and writes src/couches.ts. Once the game is out, never run this again: numbers must keep their couch.
import { writeFileSync } from 'node:fs'; import { ease, pack, solve, begin } from '../src/logic.ts'; import { make, plain, type Spec } from '../src/make.ts';
const mix = (a: number, b: number, t: number) => a + (b - a) * t, POOL = 70, out: string[] = [];
/** Room and place in it (0 to 14): what is on the couch, and the wished-for ease. Each room starts a little easier than the last one ended. */
function plan(room: number, i: number): [Partial<Spec>, number] {
  const t = i / 14, big = i > 7;
  if (room === 0) return i === 0 ? [{ w: 4, h: 3, fill: 0.95, kinds: 2, cushions: 5 }, 1] : i < 4 ? [{ w: 5, h: 5, fill: 0.6 + i * 0.05, kinds: 3, cushions: 6 }, 1] : [{ w: big ? 6 : 5, h: 6, fill: mix(0.65, 0.82, t), kinds: big ? 4 : 3, cushions: big ? 6 : 5 }, mix(1, 0.8, t)];
  if (room === 1) return [{ w: i < 3 ? 5 : 6, h: i < 3 ? 5 : big ? 7 : 6, fill: mix(0.55, 0.75, t), kinds: i < 3 ? 3 : 4, cushions: 5, doors: i < 3 ? 9 : 12 - Math.floor(i / 5) }, mix(0.95, 0.6, t)];
  if (room === 2) return [{ w: i < 3 ? 5 : 6, h: i < 3 ? 6 : 7, fill: mix(0.5, 0.75, t), kinds: i < 3 ? 3 : 4, cushions: 5, doors: i < 4 ? 2 : 1, turn: true }, mix(0.92, 0.42, t)];
  if (room === 3) return [{ w: 6, h: 7, fill: mix(0.55, 0.78, t), kinds: big ? 5 : 4, cushions: 5, doors: i % 3 === 2 ? 11 : 1, turn: i % 3 !== 2, naps: 1 + Math.floor(i / 3) }, mix(0.85, 0.32, t)];
  if (room === 4) return [{ w: big ? 7 : 6, h: 7, fill: mix(0.6, 0.78, t), kinds: big ? 5 : 4, cushions: 5, doors: i % 4 === 3 ? 11 : 1, turn: i % 4 !== 3, dogs: i < 6 ? 1 : 2, naps: i > 4 && i % 2 ? 3 : 0 }, mix(0.78, 0.22, t)];
  return [{ w: i < 3 ? 6 : 7, h: big ? 8 : 7, fill: mix(0.55, 0.78, t), kinds: i < 3 ? 4 : 5, cushions: i > 10 ? 4 : 5, doors: i % 5 === 3 ? 12 : 1, turn: i % 5 !== 3, kits: i < 2 ? 1 : i < 8 ? 2 : 3, dogs: i > 4 && i % 3 === 0 ? 1 : 0, naps: i > 4 && i % 3 === 1 ? 4 : 0 }, mix(0.7, 0.08, t)];
}
for (let room = 0; room < 6; room++) { const row: string[] = []; for (let i = 0; i < 15; i++) {
  const [part, goal] = plan(room, i), s = { ...plain, ...part };
  const pool = Array.from({ length: POOL }, (_, k) => { const l = make(s, 1e6 + room * 1e5 + i * 1000 + k); return { l, e: ease(l, 80) }; }).filter(p => p.l.dogs.length === s.dogs && p.l.cats.filter(c => c.nap).length >= Math.min(1, s.naps) && p.l.cats.filter(c => c.kit).length === s.kits);
  const best = pool.reduce((a, b) => (Math.abs(b.e - goal) < Math.abs(a.e - goal) ? b : a)); if (!solve(best.l, begin(best.l), 1e6)) throw new Error(`no way out of ${room} ${i}`);
  out.push(pack(best.l)); row.push(`${ease(best.l, 400).toFixed(2)}(${best.l.cats.length})`); }
console.log('room', room + 1, 'ease(cats)', row.join(' ')); }
writeFileSync(new URL('../src/couches.ts', import.meta.url), `// Written by scripts/pick.ts, read by \`unpack\` in logic.ts. Never change or reorder once published.\nexport const COUCHES = [\n${out.map(t => `  '${t}',`).join('\n')}\n];\n`);
