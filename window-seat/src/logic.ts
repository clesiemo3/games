// The rules, with no drawing. A window of 8 by 8 squares: cats are put down whole, and when a row or column is full every cat touching it gets up and leaves whole.
// Everything random comes from `g.dice`, a number kept in the game, so a seed and a list of moves always give the same game (`replay`).
export const SIZE = 8, CELLS = SIZE * SIZE;
export type Way = '' | 'static' | 'deep'; // static: will not lie beside another cat. deep: gets up at the second line
export type Piece = { cells: number[][]; kind: number; way: Way };
export type Cat = Piece & { x: number; y: number; naps: number };
/** What a window is like. `odd` 0 to 1: how many long and awkward cats come. */
export type Rules = { patches: number; plants: number; books: number; curtain: boolean; static: number; deep: number; odd: number };
export type Goal = { what: 'light' | 'tidy' | 'cats' | 'pairs' | 'wake'; n: number };
/** What only the later windows have. walls: squares that are no part of the window. walk: ways for the light. list: how many cats there are in all. heavy: whoever is asleep needs two lines. */
export type More = { walls?: number[]; walk?: number[][]; list?: number; heavy?: boolean };
/** grid: 0 empty, a cat's id, a thing: PLANT, BOOKS (two of them), BOOK, or WALL, which is no part of the window. curtain: a column, or -1. walk: which way each patch in `sun` moves after every cat, as [x, y]; empty if they stay. list: every cat still to come, or null. */
export type Game = { grid: number[]; cats: Map<number, Cat>; sun: number[]; curtain: number; hour: number; tray: (Piece | null)[]; next: number; over: boolean; won: boolean; left: number; lines: number; pairs: number; puts: number; dice: number; rules: Rules; goal: Goal | null; walk: number[][]; list: Piece[] | null };
export const PLANT = -1, BOOKS = -2, BOOK = -3, WALL = -9;
export const KINDS = ['midna', 'toby', 'lene', 'cassian', 'triscuit', 'chego'] as const, TOBY = 1, TRISCUIT = 4;
export function roll(g: { dice: number }): number { const a = g.dice = (g.dice + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }
const pick = (g: Game, n: number) => Math.floor(roll(g) * n);

// Head first, then along the body to the tail. The second number: how often it comes in an easy window, the third: in an awkward one.
const SHAPES: [cells: number[][], easy: number, odd: number][] = ([
  ['00', 2, 0], ['00 10', 6, 1], ['00 10 20', 8, 2], ['00 10 11', 7, 2], ['00 10 11 01', 6, 3], ['00 10 20 30', 6, 4], ['00 10 20 21', 4, 5], ['01 11 21 20', 4, 5], ['00 10 11 21', 2, 6], ['01 11 10 20', 2, 6], ['00 10 20 11', 2, 6],
  ['00 10 20 30 40', 1, 6], ['00 10 20 21 22', 0, 6], ['00 10 20 21 11', 0, 4], ['01 00 10 20 21', 0, 5], ['00 01 11 12 22', 0, 4], ['10 01 11 21 12', 0, 4], ['00 10 20 21 11 01', 1, 3], ['00 10 11 12 22', 0, 3],
] as [string, number, number][]).map(([s, a, b]) => [s.split(' ').map(c => [+c[0], +c[1]]), a, b]);
export function turned(cells: number[][], times: number): number[][] { let c = cells; for (let i = 0; i < times; i++) c = c.map(([x, y]) => [-y, x]); const mx = Math.min(...c.map(p => p[0])), my = Math.min(...c.map(p => p[1])); return c.map(([x, y]) => [x - mx, y - my]); }
const beside = (i: number) => { const x = i % SIZE, out: number[] = []; if (x) out.push(i - 1); if (x < SIZE - 1) out.push(i + 1); if (i >= SIZE) out.push(i - SIZE); if (i < CELLS - SIZE) out.push(i + SIZE); return out; };
export const BESIDE = Array.from({ length: CELLS }, (_, i) => beside(i));
export const LINES = [...Array.from({ length: SIZE }, (_, b) => Array.from({ length: SIZE }, (_, a) => b * SIZE + a)), ...Array.from({ length: SIZE }, (_, a) => Array.from({ length: SIZE }, (_, b) => b * SIZE + a))];
export const squares = (p: Piece, x: number, y: number) => p.cells.map(([a, b]) => (y + b) * SIZE + x + a);
/** Why a cat cannot lie here, or '' if it can. */
export function refuses(g: Game, p: Piece, x: number, y: number): '' | 'edge' | 'wall' | 'full' | 'static' {
  for (const [a, b] of p.cells) if (x + a < 0 || y + b < 0 || x + a >= SIZE || y + b >= SIZE) return 'edge';
  const at = squares(p, x, y); if (at.some(i => g.grid[i] === WALL)) return 'wall'; if (at.some(i => g.grid[i])) return 'full';
  return p.way === 'static' && at.some(i => BESIDE[i].some(j => g.grid[j] > 0)) ? 'static' : '';
}
export const fits = (g: Game, p: Piece, x: number, y: number) => !refuses(g, p, x, y);
export function anywhere(g: Game, p: Piece) { for (let i = 0; i < CELLS; i++) if (fits(g, p, i % SIZE, Math.floor(i / SIZE))) return true; return false; }

function someCat(g: Game): Piece {
  const { odd, static: zap, deep } = g.rules, weigh = SHAPES.map(([, a, b]) => Math.max(0, a * (1 - odd) + b * odd)), sum = weigh.reduce((a, b) => a + b); let at = roll(g) * sum, n = 0; while (n < weigh.length - 1 && (at -= weigh[n]) >= 0) n++;
  const luck = roll(g); let kind = pick(g, KINDS.length), way: Way = '';
  // While Triscuit is full of static she always is, and the same goes for Toby's deep sleep: who it is tells you what to expect.
  if (luck < zap) { way = 'static'; kind = TRISCUIT; if (SHAPES[n][0].length > 3) n = 1 + pick(g, 3); } else if (luck < zap + deep) { way = 'deep'; kind = TOBY; } else { if (zap && kind === TRISCUIT) kind = 5; if (deep && kind === TOBY) kind = 0; }
  return { cells: turned(SHAPES[n][0], pick(g, 4)), kind, way };
}
/** Three cats. At least one of them fits somewhere, down to a kitten of one square if that is all there is room for. */
function deal(g: Game) {
  if (g.list) { const next = g.list.slice(0, 3); g.list = g.list.slice(3); g.tray = [0, 1, 2].map(i => next[i] ?? null); return; } // whoever is next comes, whether there is room or not
  for (let t = 0; t < 12; t++) { g.tray = [someCat(g), someCat(g), someCat(g)]; if (g.tray.some(p => anywhere(g, p!))) return; }
  const able = SHAPES.flatMap(([cells]) => [0, 1, 2, 3].map(t => turned(cells, t))).filter(cells => anywhere(g, { cells, kind: 0, way: '' })), big = Math.max(0, ...able.map(c => c.length)), best = able.filter(c => c.length === big);
  if (best.length) g.tray[pick(g, 3)] = { cells: best[pick(g, best.length)], kind: 0, way: '' };
}
/** The curtain's column never counts. No curtain is -1, which must not be taken for the bottom row (SIZE - 1). */
export const shut = (g: Game, n: number) => g.curtain >= 0 && n === SIZE + g.curtain;
const full = (g: Game) => LINES.filter((l, n) => !shut(g, n) && l.every(i => g.grid[i]) && l.some(i => g.grid[i] !== WALL));
const stuck = (g: Game) => !g.tray.some(t => t && anywhere(g, t));
function shine(g: Game, n: number) { g.sun = []; for (let t = 0; t < 400 && g.sun.length < n; t++) { const i = pick(g, CELLS); if (!g.sun.includes(i) && i % SIZE !== g.curtain && g.grid[i] >= 0) g.sun.push(i); } }
/** Things arrive on the sill, but never in a way that fills a line or leaves no cat in the tray a place. */
function bring(g: Game, thing: number, n: number) { for (let t = 0; t < 60 && n > 0; t++) { const i = pick(g, CELLS); if (g.grid[i] || g.sun.includes(i)) continue; g.grid[i] = thing; if (full(g).length || (g.tray.length && stuck(g))) g.grid[i] = 0; else n--; } }
export const things = (g: Game) => g.grid.filter(v => v < 0 && v !== WALL).length;

/** The endless day. Each hour asks a little more than the one before; `NEWS` in words.ts explains what is new. Measured with `npm run balance`. */
export function hourRules(h: number): Rules {
  return { patches: Math.min(5, 1 + Math.ceil(h / 3)), odd: Math.min(1, Math.max(0, (h - 1) * 0.17)), plants: h < 3 ? 0 : Math.min(5, 1 + Math.floor((h - 2) / 2)), books: h < 5 ? 0 : Math.min(4, 1 + Math.floor((h - 5) / 4)), curtain: h >= 6 && (h < 8 || h % 2 === 1), static: h < 8 ? 0 : Math.min(0.12, 0.05 + (h - 8) * 0.02), deep: h < 10 ? 0 : Math.min(0.3, 0.08 + (h - 10) * 0.03) };
}
function begin(g: Game) { g.curtain = g.rules.curtain ? 1 + pick(g, SIZE - 2) : -1; shine(g, g.rules.patches); bring(g, PLANT, g.rules.plants - g.grid.filter(v => v === PLANT).length); bring(g, BOOKS, g.rules.books - g.grid.filter(v => v < PLANT && v !== WALL).length); }
const empty = (seed: number, rules: Rules, goal: Goal | null): Game => ({ grid: new Array(CELLS).fill(0), cats: new Map(), sun: [], curtain: -1, hour: 1, tray: [], next: 1, over: false, won: false, left: 0, lines: 0, pairs: 0, puts: 0, dice: seed | 0, rules, goal, walk: [], list: null });
export function newDay(seed: number): Game { const g = empty(seed, hourRules(1), null); begin(g); deal(g); return g; }
/** One window with a goal. `sun`: a fixed pattern of patches, else scattered. `asleep`: cats already lying there; with `heavy` they need two lines. Nothing may use the dice before `more` unless the window asks for it, or older windows change. */
export function newWindow(seed: number, rules: Rules, goal: Goal, sun: number[] = [], asleep = 0, more: More = {}): Game {
  const g = empty(seed, rules, goal); for (const i of more.walls ?? []) g.grid[i] = WALL; begin(g); if (goal.what !== 'light') g.sun = []; else if (sun.length) g.sun = sun.filter(i => g.grid[i] >= 0);
  for (let t = 0; t < 80 && asleep > 0; t++) { const p = someCat(g), x = pick(g, SIZE), y = pick(g, SIZE); if (p.way || !fits(g, p, x, y)) continue; if (more.heavy) { p.way = 'deep'; p.kind = TOBY; } squares(p, x, y).forEach(i => { g.grid[i] = g.next; }); if (full(g).length) { g.grid = g.grid.map(v => (v === g.next ? 0 : v)); continue; } g.cats.set(g.next++, { ...p, x, y, naps: more.heavy ? 2 : 1 }); asleep--; }
  if (goal.what === 'wake') goal.n = g.cats.size; if (more.walk) g.walk = g.sun.map((_, i) => [...more.walk![i % more.walk!.length]]);
  if (more.list) g.list = Array.from({ length: more.list }, () => someCat(g));
  deal(g); return g;
}
/** How far the goal is: what is left to do. */
export const togo = (g: Game) => !g.goal ? g.sun.length : g.goal.what === 'light' ? g.sun.length : g.goal.what === 'tidy' ? things(g) : g.goal.what === 'wake' ? [...g.cats.keys()].filter(id => id <= g.goal!.n).length : Math.max(0, g.goal.n - (g.goal.what === 'cats' ? g.left : g.pairs));

/** One step for a wandering patch. At the edge, or at a wall, it turns round. */
export function stroll(g: Game, i: number, way: number[]): number {
  for (let t = 0; t < 2; t++) { const x = i % SIZE, y = Math.floor(i / SIZE); if (x + way[0] < 0 || x + way[0] >= SIZE) way[0] = -way[0]; if (y + way[1] < 0 || y + way[1] >= SIZE) way[1] = -way[1]; const to = (y + way[1]) * SIZE + x + way[0]; if (g.grid[to] !== WALL) return to; way[0] = -way[0]; way[1] = -way[1]; }
  return i;
}
/** Where each patch goes after the next cat, without moving it. */
export const ahead = (g: Game) => g.sun.map((i, n) => (g.walk[n] ? stroll(g, i, [...g.walk[n]]) : i));
export type Did = { id: number; gone: number[]; stirred: number[]; lines: number[][]; warmed: number[]; tidied: number[]; hours: number };
/** Puts a cat from the tray down. Null if it does not fit. */
export function put(g: Game, slot: number, x: number, y: number): Did | null {
  const p = g.tray[slot]; if (!p || g.over || g.won || !fits(g, p, x, y)) return null;
  const did: Did = { id: g.next++, gone: [], stirred: [], lines: [], warmed: [], tidied: [], hours: 0 };
  g.cats.set(did.id, { ...p, x, y, naps: p.way === 'deep' ? 2 : 1 }); for (const i of squares(p, x, y)) g.grid[i] = did.id; g.tray[slot] = null; g.puts++;
  for (let lines = full(g), wave = 0; lines.length && wave < 9; lines = full(g), wave++) {
    g.lines += lines.length; if (lines.length > 1) g.pairs++; did.lines.push(...lines);
    for (const l of lines) { for (const id of new Set(l.map(i => g.grid[i]).filter(v => v > 0))) g.cats.get(id)!.naps--; }
    const lit = new Set(lines.flat());
    for (const i of lit) if (g.grid[i] < 0 && g.grid[i] !== WALL) { const hits = lines.filter(l => l.includes(i)).length; did.tidied.push(i); g.grid[i] = g.grid[i] === BOOKS && hits < 2 ? BOOK : 0; }
    for (const id of new Set([...lit].map(i => g.grid[i]).filter(v => v > 0))) if (g.cats.get(id)!.naps <= 0) { did.gone.push(id); g.cats.delete(id); g.left++; } else did.stirred.push(id);
    g.grid = g.grid.map(v => (v > 0 && !g.cats.has(v) ? 0 : v));
    did.warmed.push(...g.sun.filter(i => lit.has(i))); if (g.walk.length) g.walk = g.walk.filter((_, n) => !lit.has(g.sun[n])); g.sun = g.sun.filter(i => !lit.has(i));
    if (!g.goal && !g.sun.length) { did.hours++; g.hour++; g.rules = hourRules(g.hour); begin(g); }
  }
  if (g.goal && !togo(g)) { g.won = true; return did; }
  g.sun = g.sun.map((i, n) => (g.walk[n] ? stroll(g, i, g.walk[n]) : i));
  if (g.tray.every(t => !t)) deal(g);
  g.over = stuck(g); return did;
}
/** Moves as text, three figures each: slot, x, y. A damaged list stops at the first move that cannot be made. Returns the moves that count. */
export function replay(g: Game, moves: string): string { let n = 0; for (; n + 3 <= moves.length; n += 3) if (!put(g, +moves[n], +moves[n + 1], +moves[n + 2])) break; return moves.slice(0, n); }
