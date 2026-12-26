// Simulated players. casual, middling and careful look at one cat at a time. planner tries out the cats it can see, as a person can.
// casual: sees a line that can be finished, otherwise nearly anywhere. middling: also likes a snug place, with slips. careful: always the snuggest place.
import { BESIDE, CELLS, LINES, SIZE, WALL, fits, put, shut, squares, stroll, togo, type Game } from '../src/logic.ts';
export type Skill = 'casual' | 'middling' | 'careful';
/** Things a player may not have understood, to see whether they matter. */
export type Blind = '' | 'walk' | 'wall';
const LOOK = { casual: { snug: 0.35, slip: 6, aim: 0 }, middling: { snug: 1, slip: 6, aim: 0.2 }, careful: { snug: 1, slip: 1, aim: 0.4 } };
export function rng(seed: number) { let a = seed >>> 0; return () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
const THROUGH = Array.from({ length: CELLS }, (_, i) => LINES.map((_, n) => n).filter(n => LINES[n].includes(i)));
type Move = [slot: number, x: number, y: number];
export function rate(g: Game, skill: Skill, r: () => number, blind: Blind = ''): [number, Move][] {
  const { snug, slip, aim } = LOOK[skill], room = LINES.map(l => l.filter(i => !g.grid[i] || (blind === 'wall' && g.grid[i] === WALL)).length), out: [number, Move][] = [], what = g.goal?.what;
  const wants = (i: number) => (what === 'tidy' ? g.grid[i] < 0 && g.grid[i] !== WALL : what === 'wake' ? g.grid[i] > 0 && g.grid[i] <= g.goal!.n : g.sun.includes(i)); // with a goal, players go for it harder
  // Where the wandering light will be, up to five cats from now.
  const later: number[][] = [g.sun]; if (g.walk.length && blind !== 'walk') { let at = g.sun; const ways = g.walk.map(w => [...w]); for (let t = 0; t < 5; t++) later.push(at = at.map((i, n) => stroll(g, i, ways[n]))); }
  const meets = LINES.map(l => later.map(s => s.some(i => l.includes(i)))), wanted = LINES.map(l => l.filter(wants).length);
  g.tray.forEach((p, s) => { if (p) for (let i = 0; i < CELLS; i++) {
    const x = i % SIZE, y = Math.floor(i / SIZE); if (!fits(g, p, x, y)) continue; const at = squares(p, x, y); let v = r() * slip, touch = 0; const added: Record<number, number> = {};
    for (const k of at) { touch += 4 - BESIDE[k].length; for (const j of BESIDE[k]) if ((g.grid[j] && !(blind === 'wall' && g.grid[j] === WALL)) || at.includes(j)) touch++; for (const n of THROUGH[k]) added[n] = (added[n] ?? 0) + 1; }
    v += touch * snug;
    for (const n in added) if (!shut(g, +n)) { const left = room[n] - added[n]; if (later.length > 1 ? meets[n][Math.min(5, Math.ceil(left / 3))] : wanted[n]) v += added[n] * aim * (g.goal ? 4 : 1); if (!left) v += 12 + 6 * wanted[n]; }
    out.push([v, [s, x, y]]); } });
  return out;
}
export function choose(g: Game, skill: Skill, r: () => number, blind: Blind = ''): Move { let best: Move = [0, 0, 0], score = -1e9; for (const [v, m] of rate(g, skill, r, blind)) if (v > score) { score = v; best = m; } return best; }
export function play(g: Game, skill: Skill, seed: number, most = 2000, each?: (g: Game) => void, blind: Blind = ''): Game { const r = rng(seed * 7919 + 13); while (!g.over && !g.won && g.puts < most) { if (!put(g, ...choose(g, skill, r, blind))) throw new Error('a move that cannot be made'); each?.(g); } return g; }

export const copy = (g: Game): Game => ({ ...g, grid: [...g.grid], cats: new Map([...g.cats].map(([k, c]) => [k, { ...c }])), sun: [...g.sun], walk: g.walk.map(w => [...w]), tray: [...g.tray], goal: g.goal && { ...g.goal } });
/** How good a window looks: the goal first, then few and tidy gaps. */
function looks(g: Game): number {
  if (g.won) return 1e4 - g.puts * 50; if (g.over) return -1e4 - togo(g) * 100; let edges = 0, free = 0; for (let i = 0; i < CELLS; i++) if (!g.grid[i]) { free++; edges += 4 - BESIDE[i].length; for (const j of BESIDE[i]) if (g.grid[j]) edges++; }
  return -togo(g) * 45 + free * 1.2 - edges * 1.5;
}
/** Tries out the cats in the tray, and with a list also the next ones, keeping the best few ideas. Then does the first move. */
export function plan(g: Game, r: () => number, depth: number, wide = 10): Move {
  let ideas: [number, Game, Move | null][] = [[0, g, null]];
  for (let d = 0; d < depth; d++) { const next: typeof ideas = []; for (const [v, s, first] of ideas) { if (s.won || s.over) { next.push([v, s, first]); continue; } for (const [, m] of rate(s, 'careful', r).sort((a, b) => b[0] - a[0]).slice(0, 9)) { const t = copy(s); put(t, ...m); next.push([looks(t), t, first ?? m]); } } ideas = next.sort((a, b) => b[0] - a[0]).slice(0, wide); if (!d && ideas.length === 1) break; }
  return ideas[0][2]!;
}
/** `ahead`: also looks at the cats of a list that are not in the tray yet. */
export function playAhead(g: Game, seed: number, ahead: boolean, most = 150): Game { const r = rng(seed * 104729 + 7); while (!g.over && !g.won && g.puts < most) { const tray = g.tray.filter(Boolean).length; put(g, ...plan(g, r, ahead && g.list ? tray + 3 : tray)); } return g; }
