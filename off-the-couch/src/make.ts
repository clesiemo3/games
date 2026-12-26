// Makes couches from a number. Built backwards: each cat put down could leave past the ones already there. Sleepers, dogs and kittens change that,
// so a real way out is then looked for by playing, colours are dealt along it, and it stays with the couch as `order`.
import { STEP, able, begin, body, dogBody, ease, gapAt, lane, leave, rng, route, sit, type Cat, type Dog, type Level, type Spot, type Way } from './logic.ts';
export type Hard = 'easy' | 'medium' | 'hard';
/** doors: 0 every edge open. Without `turn` that many gaps, with it that many doors and cats follow the wall. `fill`: share of squares taken. */
export type Spec = { w: number; h: number; fill: number; kinds: number; cushions: number; doors: number; turn: boolean; naps: number; dogs: number; kits: number };
export const plain: Spec = { w: 6, h: 6, fill: 0.7, kinds: 4, cushions: 5, doors: 0, turn: false, naps: 0, dogs: 0, kits: 0 };
function attempt(s: Spec, r: () => number): Level | null {
  const { w, h } = s, any = (n: number) => Math.floor(r() * n), gaps: number[] = [];
  for (let i = 0; i < 200 && gaps.length < s.doors; i++) { const side = any(4), run = s.turn ? 1 : 3, g = side * 10 + (s.turn ? 1 + any((side % 2 ? h : w) - 2) : any(side % 2 ? h : w)); if (gaps.includes(g) || (s.turn && gaps.some(o => Math.floor(o / 10) === side))) continue; for (let k = 0; k < run && gaps.length < s.doors && g % 10 + k < (side % 2 ? h : w) && !gaps.includes(g + k); k++) gaps.push(g + k); }
  const l: Level = { w, h, cushions: s.cushions, gaps: s.doors ? gaps.sort((a, b) => a - b) : null, turn: s.turn, cats: [], dogs: [], order: [] }, full = new Set<number>(), at = ([x, y]: Spot) => y * 10 + x;
  const doorway = new Set(gaps.map(g => { const d = gapAt(g); return at([d.x(w), d.y(h)]); })), hard = new Set<number>(); // squares of dogs
  for (let i = 0; i < 60 && l.dogs.length < s.dogs; i++) { const d: Dog = { x: any(w), y: any(h), flat: r() < 0.5, who: (l.dogs.length + any(3)) % 3, n: 0 }, b = dogBody(d); if (l.dogs.some(o => o.who === d.who) || b.some(p => p[0] >= w || p[1] >= h || full.has(at(p)) || doorway.has(at(p)))) continue; l.dogs.push(d); b.forEach(p => { full.add(at(p)); hard.add(at(p)); }); }
  // How many ways out cross each square. The busiest ones, by the doors, are filled last, or the first cats put down would shut everybody else in.
  const busy: number[] = new Array(100).fill(0); if (s.doors) for (let x = 0; x < w; x++) for (let y = 0; y < h; y++) for (let k = 0; k < 4; k++) route(l, x, y, k as Way)?.cells.forEach(p => busy[at(p)]++);
  const want = s.fill * w * h, cover = new Set<number>(), late = 0.35 + r() * 0.3; let placedAt = -1, kits = 0;
  for (let i = 0; i < 110 && full.size < want && l.cats.length < 30; i++) {
    if (placedAt < 0 && l.dogs.length && full.size > want * late) placedAt = l.cats.length;
    const kit = kits < s.kits && l.cats.length > 1 && r() < 0.25; let best: Cat | null = null, low = 1e9;
    for (let k = 0, found = 0; k < 70 && found < (s.doors ? 9 : 1); k++) {
      const c: Cat = { id: l.cats.length, x: any(w), y: any(h), len: kit ? 1 : r() < 0.68 ? 2 : 3, way: any(4) as Way, kind: 0, ...(kit ? { kit } : {}) }, b = body(c);
      if (b.some(p => p[0] < 0 || p[1] < 0 || p[0] >= w || p[1] >= h || full.has(at(p)))) continue;
      if (kit) { if (s.turn && (c.x === 0 || c.y === 0 || c.x === w - 1 || c.y === h - 1)) continue; if (![0, 1, 2, 3].some(k => route(l, c.x, c.y, k as Way))) continue; }
      else { const go = route(l, c.x, c.y, c.way); if (!go || go.cells.some(p => cover.has(at(p)) || (placedAt >= 0 && hard.has(at(p))))) continue; }
      found++; const cost = b.reduce((n, p) => n + busy[at(p)], 0) / c.len + r() * 4; if (cost < low) { low = cost; best = c; }
    }
    if (!best) continue; if (kit) kits++;
    l.cats.push(best); body(best).forEach(p => { full.add(at(p)); cover.add(at(p)); });
  }
  while (l.cats.length % 3) l.cats.pop();
  const count = l.cats.length; if (count < 6 || l.cats.filter(c => c.kit).length < s.kits || l.dogs.length < s.dogs) return null;
  l.dogs.forEach((d, i) => { d.n = Math.max(2, Math.min(count - 3, count - Math.max(3, placedAt) - i * 2)); });
  for (let i = 0, naps = 0; i < 80 && naps < s.naps; i++) { const c = l.cats[any(count)]; if (c.kit || c.nap) continue; const mine = body(c); if (!l.cats.some(o => o !== c && !o.nap && body(o).some(([x, y]) => mine.some(([u, v]) => Math.abs(x - u) + Math.abs(y - v) === 1)))) continue; c.nap = true; naps++; }
  let order: number[] | null = null;
  for (let t = 0; t < 30 && !order; t++) { let here = begin(l); const went: number[] = []; for (;;) { const free = able(l, here); if (!free.length) break; const c = free[any(free.length)]; went.push(c.id); here = leave(l, here, c); } if (!here.cats.length) order = went; }
  if (!order) return null;
  // Colours along that way out, always leaving a free cushion.
  const kinds = Math.min(s.kinds, count / 3), left: number[] = new Array(kinds).fill(0), seats: number[] = []; for (let i = 0; i < count / 3; i++) left[i % kinds] += 3;
  for (const id of order) {
    const could = left.flatMap((k, i) => (k ? [i] : [])).filter(k => seats.length < s.cushions - 1 || seats.filter(o => o === k).length === 2); if (!could.length) return null;
    const kind = could[any(could.length)]; l.cats[id].kind = kind; left[kind]--; sit(seats, kind);
  }
  l.order = order; return l;
}
export function make(s: Spec, seed: number): Level {
  for (let k = 0; ; k++) { const l = attempt(k > 60 ? { ...s, naps: 0, dogs: 0, kits: 0, fill: s.fill * 0.9 } : s, rng(seed * 7919 + k * 15485863)); if (l) return l; }
}
/** Of a few couches, the one nearest to a wished-for ease. */
export function aim(s: Spec, seed: number, goal: number, of = 6, tries = 30): Level { let best = make(s, seed * 100), off = 2; for (let i = 0; i < of; i++) { const l = make(s, seed * 100 + i), d = Math.abs(ease(l, tries) - goal); if (d < off) { off = d; best = l; } if (d < 0.06) break; } return best; }

const at = { easy: 1, medium: 2, hard: 3 };
/** Endless couch n. Easy: open edges, then gaps now and then. Medium: gaps and doors in turn. Hard: one door, with everything else mixed in. */
export function endless(hard: Hard, n: number): Level {
  const grow = Math.min(1, (n - 1) / 20), seed = n * 10 + at[hard];
  if (hard === 'easy') return aim({ ...plain, w: n > 6 ? 6 : 5, h: 6, fill: 0.6 + grow * 0.15, kinds: n > 6 ? 4 : 3, cushions: 6, doors: n % 3 === 0 ? 10 : 0 }, seed, 0.9 - grow * 0.15);
  if (hard === 'medium') return aim({ ...plain, w: 6, h: 7, fill: 0.62 + grow * 0.14, kinds: 4, cushions: 5, doors: n % 2 ? 9 : n % 4 ? 2 : 1, turn: n % 2 === 0, naps: n % 5 === 0 ? 3 : 0, dogs: n > 4 && n % 5 === 2 ? 1 : 0, kits: n > 6 && n % 5 === 4 ? 1 : 0 }, seed, 0.6 - grow * 0.2);
  return aim({ ...plain, w: 7, h: grow > 0.4 ? 8 : 7, fill: 0.64 + grow * 0.14, kinds: 5, cushions: 5, doors: n % 4 === 3 ? 9 : 1, turn: n % 4 !== 3, naps: n % 3 === 0 ? 4 : 0, dogs: n % 3 === 1 ? 1 + n % 2 : 0, kits: n % 3 === 2 ? 2 : 0 }, seed, 0.3 - grow * 0.15);
}
/** The daily couch: the same for everybody. The day of the year decides what is on it. */
export function daily(day: string): Level {
  const [y, m, d] = day.split('-').map(Number), seed = y * 400 + m * 31 + d, r = rng(seed), what = Math.floor(r() * 4), turn = r() < 0.65;
  return aim({ ...plain, w: 6 + Math.floor(r() * 2), h: 7, fill: 0.7, kinds: 5, cushions: 5, doors: turn ? 1 : 9, turn, naps: what === 1 ? 3 : 0, dogs: what === 2 ? 1 : 0, kits: what === 3 ? 2 : 0 }, seed + 500000, 0.4);
}
export { STEP, lane };
