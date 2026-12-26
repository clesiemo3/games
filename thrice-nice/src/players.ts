// Automatic players. "Careful" looks one swap ahead like a sensible person; "careless" swaps anything that works.
// The hint in the game is what the careful one would do.
import { moves, peek, type State } from './rules.ts';
const WANT: Record<string, number> = { score: 0, pick: 14, cover: 30, block: 26, item: 60, make: 70, combo: 120, order: 45, guest: 60, ring: 50, spot: 60 };

export function worth(s: State, a: number, b: number) {
  const p = peek(s, a, b);
  if (!p) return -1;
  const { after, step } = p;
  let v = step.points / 12;
  s.goals.forEach((g, i) => { if (g.have < g.n) v += (after.goals[i].have - g.have) * WANT[g.t] * (g.t === 'pick' ? Math.min(1, 6 / (g.n - g.have) + 0.5) : 1); });
  const need = (t: string) => s.goals.some(g => g.t === t && g.have < g.n);
  for (const m of step.made) v += m.p.s === 'wild' ? 45 : m.p.s === 'puff' ? 28 : 18;
  if (need('ring')) v += step.marks.filter(m => m.t === 'bell').length * 14;
  if (need('order') || need('spot')) v += step.locks.length * 6;
  if (need('item')) s.pieces.forEach((q, i) => { if (!q?.item) return; for (const g of step.gone) if (g.i % s.w === i % s.w && g.i > i) v += 14; for (const g of [...step.blocks, ...step.locks]) if (g.i % s.w === i % s.w && g.i > i) v += 16; });
  if (need('cover') || need('block') || need('order') || need('spot')) { // things tied over or beside what is wanted
    v += step.locks.length * 12;
    const rows = s.cover.map((c, i) => c || s.block[i] || s.crate?.[i] || s.spot?.[i] ? Math.floor(i / s.w) : -1), low = Math.max(...rows);
    if (step.gone.some(g => Math.abs(Math.floor(g.i / s.w) - low) <= 1)) v += 3;
  }
  if (need('combo') && s.pieces[a]?.s && s.pieces[b]?.s) v += 100;
  // A special piece spent on little is a waste.
  for (const i of [a, b]) if (s.pieces[i]?.s === 'wild') v -= 40;
  return v;
}
export function careful(s: State): [number, number] | null {
  let best: [number, number] | null = null, top = -Infinity;
  for (const m of moves(s)) { const v = worth(s, ...m) + Math.floor(m[0] / s.w) * 0.3; if (v > top) { top = v; best = m; } }
  return best;
}
export function careless(s: State, random: () => number): [number, number] | null { const all = moves(s); return all.length ? all[Math.floor(random() * all.length)] : null; }
