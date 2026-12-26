// The whole game with no screen: a board, legal swaps, matches, special pieces, falling and goals.
// Every action changes the board at once and returns the steps the screen should act out. Same seed and same swaps: same game.
export type Special = 'row' | 'col' | 'puff' | 'wild';
export type Piece = { id: number; k: number; s?: Special; item?: true }; // k is -1 for wild pieces and items. Never changed in place.
export type Make = 'zip' | 'puff' | 'wild';
export type Goal = { t: 'score' | 'pick' | 'cover' | 'block' | 'item' | 'make' | 'combo' | 'order' | 'guest' | 'ring' | 'spot'; n: number; have: number; k?: number; s?: Make };
export type Spec = { map: string[]; kinds: number[]; moves: number; goals: Omit<Goal, 'have'>[]; needs?: Make; items?: { total: number; atOnce: number }; belt?: Record<number, 1 | -1> };
export type State = {
  v: 1; w: number; h: number; floor: number[]; pieces: (Piece | null)[]; cover: number[]; block: number[]; lock: number[];
  kinds: number[]; moves: number; used: number; score: number; goals: Goal[]; itemsLeft: number; atOnce: number; rng: number; nextId: number; best: number;
  // Only on boards that have them. crate: the wanted kind + 1. bell: 1 to 3, how full. guest: 1 where a visitor sits.
  // spot: a place setting's kind + 1. belt: one number per row, the way it slides after each move.
  crate?: number[]; bell?: number[]; guest?: number[]; spot?: number[]; belt?: number[];
};
export type Made = { i: number; p: Piece };
export type Beam = { t: 'row' | 'col' | 'puff' | 'big' | 'wild'; i: number; at: number; to?: number[] };
/** A change to something that is not a piece. `left` is its new value. */
export type Mark = { t: 'crate' | 'bell' | 'guest' | 'spot'; i: number; left: number; at: number };
export type Tally = { score: number; have: number[]; moves: number };
export type Step =
  | { t: 'swap'; a: number; b: number }
  | { t: 'turn'; made: Made[] }
  | { t: 'clear'; gone: { i: number; p: Piece; at: number; into?: number }[]; made: Made[]; beams: Beam[]; covers: { i: number; left: number; at: number }[]; blocks: { i: number; left: number; at: number }[]; locks: { i: number; at: number }[]; marks: Mark[]; points: number; chain: number; tally: Tally }
  | { t: 'items'; gone: { i: number; p: Piece }[]; tally: Tally }
  | { t: 'fall'; moves: { id: number; p: Piece; path: [number, number, number][] }[] } // points are x, y, tick
  | { t: 'belt'; moves: { id: number; from: number; to: number }[] }
  | { t: 'hop'; moves: { from: number; to: number }[] }
  | { t: 'mix'; to: { id: number; i: number; p: Piece }[] };

export const FREE = -1; // moves, when there is no limit

function random(s: State) { // mulberry32
  s.rng = (s.rng + 0x6d2b79f5) | 0;
  let t = Math.imul(s.rng ^ (s.rng >>> 15), 1 | s.rng);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}
const pick = <T>(s: State, list: T[]) => list[Math.floor(random(s) * list.length)];
export function hash(text: string) { let h = 2166136261; for (const c of text) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return h | 0; }

/** Something fixed that takes a whole square: no piece is ever there. */
export const solid = (s: State, i: number) => !!(s.block[i] || s.crate?.[i] || s.bell?.[i]);
/** Map letters: . plain, - no floor, c covered, C covered twice, 1 2 3 blocker, l tied, L tied and covered, i item, h v p w a special piece,
 *  Q R S a crate asking for the level's first, second or third kind, B a bell, g a visitor, X Y Z a place setting for the first three kinds. */
export function newGame(spec: Spec, seed: number, extra = 0): State {
  const w = spec.map[0].length, h = spec.map.length, cells = spec.map.join('');
  const s: State = {
    v: 1, w, h, floor: [...cells].map(c => c === '-' ? 0 : 1), pieces: [], cover: [...cells].map(c => c === 'C' ? 2 : 'cL'.includes(c) ? 1 : 0),
    block: [...cells].map(c => '123'.includes(c) ? +c : 0), lock: [...cells].map(c => 'lL'.includes(c) ? 1 : 0),
    kinds: [...spec.kinds], moves: spec.moves === FREE ? FREE : spec.moves + extra, used: 0, score: 0, goals: [], itemsLeft: 0, atOnce: spec.items?.atOnce ?? 0, rng: seed | 0, nextId: 1, best: 0,
  };
  const all = [...cells], letters = (set: string) => all.map(c => set.includes(c) ? s.kinds[set.indexOf(c)] + 1 : 0);
  if (/[QRS]/.test(cells)) s.crate = letters('QRS');
  if (/[XYZ]/.test(cells)) s.spot = letters('XYZ');
  if (cells.includes('B')) s.bell = all.map(c => c === 'B' ? 1 : 0);
  if (cells.includes('g')) s.guest = all.map(c => c === 'g' ? 1 : 0);
  if (spec.belt) s.belt = spec.map.map((_, y) => spec.belt![y] ?? 0);
  const count = (list?: number[]) => list?.filter(Boolean).length ?? 0;
  const total = (list: number[]) => list.reduce((a, b) => a + b, 0), placed = [...cells].filter(c => c === 'i').length;
  s.itemsLeft = Math.max(0, (spec.items?.total ?? placed) - placed);
  s.goals = spec.goals.map(g => ({ ...g, n: g.t === 'cover' ? total(s.cover) : g.t === 'block' ? total(s.block) : g.t === 'item' ? placed + s.itemsLeft : g.t === 'order' ? count(s.crate) : g.t === 'spot' ? count(s.spot) : g.t === 'guest' ? count(s.guest) : g.n, have: 0 }));
  for (let tries = 0; tries < 3000; tries++) {
    s.nextId = 1;
    s.pieces = [];
    for (let i = 0; i < cells.length; i++) {
      const c = cells[i];
      if (!s.floor[i] || solid(s, i)) { s.pieces.push(null); continue; }
      if (c === 'i') { s.pieces.push({ id: s.nextId++, k: -1, item: true }); continue; }
      if (c === 'w') { s.pieces.push({ id: s.nextId++, k: -1, s: 'wild' }); continue; }
      const x = i % w, ok = s.kinds.filter(k => !(x > 1 && s.pieces[i - 1]?.k === k && s.pieces[i - 2]?.k === k) && !(i >= 2 * w && s.pieces[i - w]?.k === k && s.pieces[i - 2 * w]?.k === k));
      const p: Piece = { id: s.nextId++, k: pick(s, ok) };
      if (c === 'h') p.s = 'row'; if (c === 'v') p.s = 'col'; if (c === 'p') p.s = 'puff';
      s.pieces.push(p);
    }
    const all = moves(s);
    if (!all.length) continue;
    if (spec.needs && tries < 2900 && !all.some(([a, b]) => makesOf(s, a, b).includes(spec.needs!))) continue;
    break;
  }
  return s;
}
export const clone = (s: State): State => ({
  ...s, pieces: s.pieces.slice(), cover: s.cover.slice(), block: s.block.slice(), lock: s.lock.slice(), goals: s.goals.map(g => ({ ...g })),
  ...(s.crate && { crate: s.crate.slice() }), ...(s.bell && { bell: s.bell.slice() }), ...(s.guest && { guest: s.guest.slice() }), ...(s.spot && { spot: s.spot.slice() }),
});
export const won = (s: State) => s.goals.length > 0 && s.goals.every(g => g.have >= g.n);
export const lost = (s: State) => s.moves === 0 && !won(s);
const tally = (s: State): Tally => ({ score: s.score, have: s.goals.map(g => g.have), moves: s.moves });

// ---- matches ----
const kindAt = (s: State, i: number) => s.pieces[i]?.k ?? -1;
export const loose = (s: State, i: number) => !!s.pieces[i] && !s.lock[i];
function runAt(s: State, i: number, step: number) { // how many alike in a line through i
  const k = kindAt(s, i); if (k < 0) return 0;
  const x = i % s.w; let n = 1;
  if (step === 1) { for (let q = x - 1; q >= 0 && kindAt(s, i - x + q) === k; q--) n++; for (let q = x + 1; q < s.w && kindAt(s, i - x + q) === k; q++) n++; }
  else { for (let q = i - s.w; q >= 0 && kindAt(s, q) === k; q -= s.w) n++; for (let q = i + s.w; q < s.pieces.length && kindAt(s, q) === k; q += s.w) n++; }
  return n;
}
type Group = { cells: number[]; make?: Special; spot: number };
export function findGroups(s: State, near: number[] = []): Group[] {
  const size = s.pieces.length, across = new Array(size).fill(0), down = new Array(size).fill(0);
  for (let i = 0; i < size; i++) {
    if (kindAt(s, i) < 0) continue;
    const a = runAt(s, i, 1), d = runAt(s, i, s.w);
    if (a >= 3) across[i] = a; if (d >= 3) down[i] = d;
  }
  const seen = new Set<number>(), out: Group[] = [];
  for (let start = 0; start < size; start++) {
    if (seen.has(start) || !(across[start] || down[start])) continue;
    const cells: number[] = [], todo = [start], k = kindAt(s, start);
    seen.add(start);
    while (todo.length) { // spread only along lines that are part of the match
      const i = todo.pop()!, x = i % s.w; cells.push(i);
      const next: number[] = [];
      if (across[i]) { if (x > 0) next.push(i - 1); if (x < s.w - 1) next.push(i + 1); }
      if (down[i]) next.push(i - s.w, i + s.w);
      for (const j of next) if (j >= 0 && j < size && !seen.has(j) && kindAt(s, j) === k && (Math.abs(j - i) === 1 ? across[j] : down[j])) { seen.add(j); todo.push(j); }
    }
    cells.sort((a, b) => a - b);
    const longest = Math.max(...cells.map(i => Math.max(across[i], down[i]))), corner = cells.filter(i => across[i] && down[i]);
    const free = cells.filter(i => !s.lock[i]);
    const make: Special | undefined = longest >= 5 ? 'wild' : corner.length ? 'puff' : longest === 4 ? (across[start] ? 'row' : 'col') : undefined;
    const spot = [...near.filter(i => cells.includes(i)), ...corner, cells[cells.length >> 1], ...cells].find(i => free.includes(i)) ?? -1;
    out.push({ cells, make: spot < 0 ? undefined : make, spot });
  }
  return out;
}
const beside = (s: State, a: number, b: number) => Math.abs((a % s.w) - (b % s.w)) + Math.abs(Math.floor(a / s.w) - Math.floor(b / s.w)) === 1;
export function legal(s: State, a: number, b: number) {
  if (a < 0 || b < 0 || !beside(s, a, b) || !loose(s, a) || !loose(s, b)) return false;
  const p = s.pieces[a]!, q = s.pieces[b]!;
  if (p.s && q.s) return true;
  if ((p.s === 'wild' && !q.item) || (q.s === 'wild' && !p.item)) return true;
  if (p.k === q.k) return false;
  s.pieces[a] = q; s.pieces[b] = p;
  const yes = runAt(s, a, 1) > 2 || runAt(s, a, s.w) > 2 || runAt(s, b, 1) > 2 || runAt(s, b, s.w) > 2;
  s.pieces[a] = p; s.pieces[b] = q;
  return yes;
}
export function moves(s: State): [number, number][] {
  const out: [number, number][] = [];
  for (let i = 0; i < s.pieces.length; i++) {
    if (i % s.w < s.w - 1 && legal(s, i, i + 1)) out.push([i, i + 1]);
    if (i + s.w < s.pieces.length && legal(s, i, i + s.w)) out.push([i, i + s.w]);
  }
  return out;
}
function makesOf(s: State, a: number, b: number): Make[] {
  const c = clone(s); [c.pieces[a], c.pieces[b]] = [c.pieces[b], c.pieces[a]];
  return findGroups(c, [a, b]).flatMap(g => g.make ? [zipName(g.make)] : []);
}
const zipName = (m: Special): Make => m === 'row' || m === 'col' ? 'zip' : m;

// ---- clearing ----
type Blast = { t: Beam['t']; i: number; at: number; k?: number };
const WAVE = 0.4; // how much later each square further from a blast goes, in piece-pops
function clear(s: State, steps: Step[], groups: Group[], blasts: Blast[], remove: number[], chain: number) {
  const done = new Set<number>(), before = s.score;
  const step: Extract<Step, { t: 'clear' }> = { t: 'clear', gone: [], made: [], beams: [], covers: [], blocks: [], locks: [], marks: [], points: 0, chain, tally: tally(s) };
  const add = (t: Goal['t'], n = 1, k?: number) => { for (const g of s.goals) if (g.t === t && (g.k === undefined || g.k === k)) g.have = Math.min(g.n, g.have + n); };
  const queue = blasts.slice();
  function hit(i: number, at: number) {
    if (i < 0 || i >= s.floor.length || !s.floor[i] || done.has(i)) return;
    done.add(i);
    if (s.crate?.[i]) { s.crate[i] = 0; s.score += 60; add('order'); step.marks.push({ t: 'crate', i, left: 0, at }); return; }
    if (s.bell?.[i]) { // fills with each knock; the third rings it, along its row and column
      const rings = s.bell[i] === 3; s.bell[i] = rings ? 1 : s.bell[i] + 1; s.score += 40;
      step.marks.push({ t: 'bell', i, left: s.bell[i], at });
      if (rings) { add('ring'); queue.push({ t: 'row', i, at: at + WAVE }, { t: 'col', i, at: at + WAVE }); }
      return;
    }
    if (s.guest?.[i] && s.pieces[i] && !s.pieces[i]!.item) { s.guest[i] = 0; s.score += 80; add('guest'); step.marks.push({ t: 'guest', i, left: 0, at }); }
    if (s.block[i]) { s.block[i]--; s.score += 40; add('block'); step.blocks.push({ i, left: s.block[i], at }); return; }
    const p = s.pieces[i];
    if (!p || p.item) return;
    if (s.lock[i]) { s.lock[i] = 0; s.score += 30; step.locks.push({ i, at }); return; }
    s.pieces[i] = null; s.score += 20 * Math.min(chain, 8);
    step.gone.push({ i, p, at });
    if (p.k >= 0) add('pick', 1, p.k);
    if (s.spot?.[i] && s.spot[i] === p.k + 1) { s.spot[i] = 0; s.score += 60; add('spot'); step.marks.push({ t: 'spot', i, left: 0, at }); }
    if (s.cover[i]) { s.cover[i]--; s.score += 40; add('cover'); step.covers.push({ i, left: s.cover[i], at }); }
    if (p.s) queue.push({ t: p.s, i, at: at + WAVE });
  }
  const colors = groups.map(g => kindAt(s, g.cells[0])); // crates care which kind matched beside them
  for (const i of remove) hit(i, 0);
  for (const g of groups) for (const i of g.cells) hit(i, 0);
  for (const g of groups) if (g.make) for (const q of step.gone) if (g.cells.includes(q.i)) q.into = g.spot; // for show: they flow together
  groups.forEach((g, n) => { for (const i of g.cells) {
    const x = i % s.w;
    for (const j of [x > 0 ? i - 1 : -1, x < s.w - 1 ? i + 1 : -1, i - s.w, i + s.w]) if (s.block[j] || s.bell?.[j] || s.crate?.[j] === colors[n] + 1) hit(j, 0.2);
  } });
  while (queue.length) {
    const b = queue.shift()!, x = b.i % s.w, y = Math.floor(b.i / s.w);
    if (b.t === 'wild') {
      const count = new Map<number, number>();
      for (const p of s.pieces) if (p && p.k >= 0) count.set(p.k, (count.get(p.k) ?? 0) + 1);
      const k = b.k ?? [...count].sort((m, n) => n[1] - m[1] || m[0] - n[0])[0]?.[0] ?? -2;
      const to = s.pieces.flatMap((p, i) => p && p.k === k && !done.has(i) ? [i] : []);
      step.beams.push({ t: 'wild', i: b.i, at: b.at, to });
      to.forEach((i, n) => hit(i, b.at + 0.8 + n * 0.12));
      continue;
    }
    step.beams.push({ t: b.t, i: b.i, at: b.at });
    for (let i = 0; i < s.floor.length; i++) {
      const dx = Math.abs(i % s.w - x), dy = Math.abs(Math.floor(i / s.w) - y), d = dx + dy;
      if (b.t === 'row' ? dy === 0 : b.t === 'col' ? dx === 0 : b.t === 'puff' ? d <= 2 : Math.max(dx, dy) <= 2 || d <= 3) hit(i, b.at + d * WAVE);
    }
  }
  for (const g of groups) if (g.make && !s.pieces[g.spot] && !solid(s, g.spot)) {
    const p: Piece = g.make === 'wild' ? { id: s.nextId++, k: -1, s: 'wild' } : { id: s.nextId++, k: step.gone.find(q => q.i === g.spot)?.p.k ?? s.kinds[0], s: g.make };
    s.pieces[g.spot] = p; step.made.push({ i: g.spot, p });
    s.score += { row: 60, col: 60, puff: 80, wild: 150 }[g.make];
    for (const q of s.goals) if (q.t === 'make' && q.s === zipName(g.make)) q.have = Math.min(q.n, q.have + 1);
  }
  score(s);
  step.points = s.score - before; step.tally = tally(s);
  steps.push(step);
}
const score = (s: State) => { for (const g of s.goals) if (g.t === 'score') g.have = Math.min(g.n, s.score); };

// ---- falling ----
const lastRow = (s: State, x: number) => { let y = s.h - 1; while (y > 0 && !s.floor[y * s.w + x]) y--; return y; };
function shaded(s: State, x: number, y: number) { // something solid above stops pieces falling straight in
  for (y--; y >= 0; y--) { const i = y * s.w + x; if (!s.floor[i]) continue; if (solid(s, i) || (s.pieces[i] && s.lock[i])) return true; if (s.pieces[i]) return false; }
  return false;
}
function fall(s: State, steps: Step[]) {
  const paths = new Map<number, { p: Piece; path: [number, number, number][] }>();
  const go = (p: Piece, x0: number, y0: number, x: number, y: number, t: number) => {
    let q = paths.get(p.id);
    if (!q) paths.set(p.id, q = { p, path: [[x0, y0, t - 1]] });
    const last = q.path[q.path.length - 1];
    if (last[2] < t - 1) q.path.push([last[0], last[1], t - 1]);
    q.path.push([x, y, t]);
  };
  for (let t = 1; t < 200; t++) {
    const moved = new Set<number>();
    for (let y = s.h - 1; y >= 0; y--) for (let x = 0; x < s.w; x++) {
      const i = y * s.w + x;
      if (!s.floor[i] || solid(s, i) || s.pieces[i]) continue;
      let up = y - 1; while (up >= 0 && !s.floor[up * s.w + x]) up--;
      if (up < 0) {
        const items = s.itemsLeft > 0 && s.pieces.filter(p => p?.item).length < s.atOnce;
        const p: Piece = items ? { id: s.nextId++, k: -1, item: true } : { id: s.nextId++, k: pick(s, s.kinds) };
        if (items) s.itemsLeft--;
        s.pieces[i] = p; moved.add(p.id); go(p, x, y - 1, x, y, t);
        continue;
      }
      const j = up * s.w + x, above = s.pieces[j];
      if (above && !s.lock[j] && !s.block[j]) {
        if (!moved.has(above.id)) { s.pieces[j] = null; s.pieces[i] = above; moved.add(above.id); go(above, x, up, x, y, t); }
      } else if (shaded(s, x, y) && y > 0) {
        for (const dx of t % 2 ? [-1, 1] : [1, -1]) {
          const x2 = x + dx, k = (y - 1) * s.w + x2, p = s.pieces[k];
          if (x2 < 0 || x2 >= s.w || !p || s.lock[k] || moved.has(p.id)) continue;
          const under = k + s.w; if (s.floor[under] && !s.pieces[under] && !solid(s, under)) continue; // it will drop straight down first
          s.pieces[k] = null; s.pieces[i] = p; moved.add(p.id); go(p, x2, y - 1, x, y, t);
          break;
        }
      }
    }
    if (!moved.size) break;
  }
  if (paths.size) steps.push({ t: 'fall', moves: [...paths].map(([id, q]) => ({ id, ...q })) });
}
function takeItems(s: State, steps: Step[]) {
  const gone: Made[] = [];
  for (let x = 0; x < s.w; x++) { const i = lastRow(s, x) * s.w + x, p = s.pieces[i]; if (p?.item && !s.lock[i]) { gone.push({ i, p }); s.pieces[i] = null; s.score += 500; } }
  if (!gone.length) return false;
  for (const g of s.goals) if (g.t === 'item') g.have = Math.min(g.n, g.have + gone.length);
  score(s);
  steps.push({ t: 'items', gone, tally: tally(s) });
  return true;
}
function settle(s: State, steps: Step[], chain = 1) {
  for (let guard = 0; guard < 80; guard++) {
    fall(s, steps);
    if (takeItems(s, steps)) continue;
    const groups = findGroups(s);
    if (!groups.length) break;
    clear(s, steps, groups, [], [], ++chain);
  }
  s.best = Math.max(s.best, chain);
  if (!moves(s).length) mix(s, steps);
}
/** Stirs the loose pieces until there is a move and nothing already matches. */
function mix(s: State, steps: Step[]) {
  const spots = s.pieces.flatMap((p, i) => p && !p.item && !s.lock[i] ? [i] : []);
  for (let tries = 0; tries < 400; tries++) {
    for (let n = spots.length - 1; n > 0; n--) { const m = Math.floor(random(s) * (n + 1)), a = spots[n], b = spots[m]; [s.pieces[a], s.pieces[b]] = [s.pieces[b], s.pieces[a]]; }
    if (tries > 60) for (const i of spots) if (!s.pieces[i]!.s) s.pieces[i] = { id: s.pieces[i]!.id, k: pick(s, s.kinds) }; // very odd boards: change some pieces too
    if (!findGroups(s).length && moves(s).length) break;
  }
  // Few colours on a crowded board can defeat shuffling. Then recolour whatever still lines up.
  for (let n = 0, groups = findGroups(s); n < 200 && groups.length; n++, groups = findGroups(s)) {
    for (const g of groups) { const i = g.cells.find(i => spots.includes(i) && !s.pieces[i]!.s); if (i !== undefined) s.pieces[i] = { id: s.pieces[i]!.id, k: pick(s, s.kinds) }; }
  }
  steps.push({ t: 'mix', to: spots.map(i => ({ id: s.pieces[i]!.id, i, p: s.pieces[i]! })) });
}

// ---- after a move: moving shelves and visitors ----
/** Each belt row slides its loose squares one along, round from the end to the start. */
function slide(s: State, steps: Step[]) {
  const moved: { id: number; from: number; to: number }[] = [];
  s.belt!.forEach((way, y) => {
    if (!way) return;
    const spots: number[] = [];
    for (let x = 0; x < s.w; x++) { const i = y * s.w + x; if (s.floor[i] && !solid(s, i) && !s.lock[i]) spots.push(i); }
    const was = spots.map(i => s.pieces[i]);
    spots.forEach((from, n) => { const to = spots[(n + way + spots.length) % spots.length], p = was[n]; s.pieces[to] = p; if (p) moved.push({ id: p.id, from, to }); });
  });
  if (!moved.length) return;
  steps.push({ t: 'belt', moves: moved });
  settle(s, steps, 0);
}
/** Every visitor still here moves to a piece next door, if there is a free one. */
function hop(s: State, steps: Step[]) {
  const moved: { from: number; to: number }[] = [], here = s.guest!.flatMap((g, i) => g ? [i] : []);
  for (const from of here) {
    const x = from % s.w, near = [x > 0 ? from - 1 : -1, x < s.w - 1 ? from + 1 : -1, from - s.w, from + s.w].filter(i => s.pieces[i] && !s.pieces[i]!.item && !s.guest![i]);
    if (!near.length) continue;
    const to = pick(s, near); s.guest![from] = 0; s.guest![to] = 1; moved.push({ from, to });
  }
  if (moved.length) steps.push({ t: 'hop', moves: moved });
}

// ---- what a player can do ----
function begin(s: State, a: number, b: number): Step[] | null {
  if (!legal(s, a, b)) return null;
  const steps: Step[] = [{ t: 'swap', a, b }], p = s.pieces[a]!, q = s.pieces[b]!;
  s.pieces[a] = q; s.pieces[b] = p;
  if (s.moves > 0) s.moves--;
  s.used++;
  const both = p.s && q.s, wild = p.s === 'wild' || q.s === 'wild';
  if (!both && !wild) { clear(s, steps, findGroups(s, [b, a]), [], [], 1); return steps; }
  if (both) for (const g of s.goals) if (g.t === 'combo') g.have = Math.min(g.n, g.have + 1);
  const x = b % s.w, y = Math.floor(b / s.w), blasts: Blast[] = [];
  const strip = () => { for (const i of [a, b]) { const r = s.pieces[i]!; s.pieces[i] = { id: r.id, k: r.k }; } }; // the pair becomes one big blast instead of two
  if (p.s === 'wild' && q.s === 'wild') {
    strip();
    for (let r = 0; r < s.h; r++) blasts.push({ t: 'row', i: r * s.w + x, at: Math.abs(r - y) });
    clear(s, steps, [], blasts, [a, b], 2);
  } else if (wild) {
    const w = p.s === 'wild' ? b : a, o = w === a ? b : a, other = s.pieces[o]!;
    s.pieces[w] = { id: s.pieces[w]!.id, k: -1 };
    if (other.s) {
      const made: Made[] = [];
      s.pieces.forEach((r, i) => { if (r && r.k === other.k && !r.s && !s.lock[i]) { const n: Piece = { id: r.id, k: r.k, s: other.s === 'puff' ? 'puff' : random(s) < 0.5 ? 'row' : 'col' }; s.pieces[i] = n; made.push({ i, p: n }); } });
      steps.push({ t: 'turn', made });
    }
    clear(s, steps, [], [{ t: 'wild', i: w, at: 0, k: other.k }], [w], 1);
  } else {
    const puffs = +(p.s === 'puff') + +(q.s === 'puff');
    strip();
    if (puffs === 2) blasts.push({ t: 'big', i: b, at: 0 });
    else for (const d of puffs ? [0, -1, 1] : [0]) {
      if (y + d >= 0 && y + d < s.h) blasts.push({ t: 'row', i: b + d * s.w, at: Math.abs(d) });
      if (x + d >= 0 && x + d < s.w) blasts.push({ t: 'col', i: b + d, at: Math.abs(d) });
    }
    clear(s, steps, [], blasts, [a, b], 1);
  }
  return steps;
}
/** Swaps two neighbours and plays everything that follows. Null if that swap does nothing. */
export function swap(s: State, a: number, b: number): Step[] | null {
  const steps = begin(s, a, b);
  if (!steps) return null;
  settle(s, steps);
  if (s.belt && !won(s)) slide(s, steps);
  if (s.guest && !won(s)) hop(s, steps);
  return steps;
}
/** What a swap would do before anything new falls in: all a player can see coming. */
export function peek(s: State, a: number, b: number) {
  const c = clone(s), steps = begin(c, a, b);
  return steps && { after: c, step: steps[steps.length - 1] as Extract<Step, { t: 'clear' }> };
}
/** Helper: pops one square without using a move. */
export function poke(s: State, i: number): Step[] | null {
  if (!s.floor[i] || s.pieces[i]?.item || (!s.pieces[i] && !solid(s, i))) return null;
  const steps: Step[] = [];
  clear(s, steps, [], [], [i], 1); settle(s, steps);
  return steps;
}
/** Helper: stirs the board without using a move. */
export function stir(s: State): Step[] { const steps: Step[] = []; mix(s, steps); return steps; }
/** After a win: each spare move turns a piece special, then everything special goes off. */
export function encore(s: State): Step[] {
  const steps: Step[] = [];
  for (let round = 0; round < 6; round++) {
    const made: Made[] = [];
    for (let n = 0; s.moves > 0 && n < 8; n++, s.moves--) {
      const plain = s.pieces.flatMap((p, i) => p && p.k >= 0 && !p.s && !s.lock[i] ? [i] : []);
      if (!plain.length) break;
      const i = pick(s, plain), p: Piece = { ...s.pieces[i]!, s: random(s) < 0.2 ? 'puff' : random(s) < 0.5 ? 'row' : 'col' };
      s.pieces[i] = p; made.push({ i, p });
    }
    if (made.length) steps.push({ t: 'turn', made });
    const all = s.pieces.flatMap((p, i) => p?.s ? [i] : []);
    if (!all.length) break;
    clear(s, steps, [], [], all, 1); settle(s, steps);
  }
  s.moves = 0;
  return steps;
}
/** Checks a saved board. Null if it is damaged in any way. */
export function revive(raw: unknown): State | null {
  try {
    const s = structuredClone(raw) as State, n = s.w * s.h, whole = (v: unknown, lo: number, hi: number) => Number.isInteger(v) && (v as number) >= lo && (v as number) <= hi;
    if (s.v !== 1 || !whole(s.w, 3, 9) || !whole(s.h, 3, 10)) return null;
    for (const [list, top] of [[s.floor, 1], [s.cover, 2], [s.block, 3], [s.lock, 1]] as const) if (!Array.isArray(list) || list.length !== n || !list.every(v => whole(v, 0, top))) return null;
    if (!Array.isArray(s.kinds) || s.kinds.length < 3 || !s.kinds.every(k => whole(k, 0, 5))) return null;
    if (![s.used, s.score, s.itemsLeft, s.atOnce, s.nextId, s.best].every(v => whole(v, 0, 1e12)) || !whole(s.moves, -1, 999) || !Number.isInteger(s.rng)) return null;
    if (!Array.isArray(s.goals) || !s.goals.every(g => ['score', 'pick', 'cover', 'block', 'item', 'make', 'combo', 'order', 'guest', 'ring', 'spot'].includes(g.t) && whole(g.n, 0, 1e9) && whole(g.have, 0, 1e9)
      && (g.t !== 'pick' || whole(g.k, 0, 5)) && (g.t !== 'make' || ['zip', 'puff', 'wild'].includes(g.s!)))) return null;
    for (const [list, top] of [[s.crate, 6], [s.bell, 3], [s.guest, 1], [s.spot, 6]] as const) if (list !== undefined && !(Array.isArray(list) && list.length === n && list.every(v => whole(v, 0, top)))) return null;
    if (s.belt !== undefined && !(Array.isArray(s.belt) && s.belt.length === s.h && s.belt.every(v => whole(v, -1, 1)))) return null;
    if (!Array.isArray(s.pieces) || s.pieces.length !== n) return null;
    const ids = new Set<number>();
    for (let i = 0; i < n; i++) {
      const p = s.pieces[i];
      if (p === null) { if (s.lock[i]) return null; continue; }
      if (!s.floor[i] || solid(s, i) || !whole(p.id, 1, s.nextId - 1) || ids.has(p.id) || !(whole(p.k, 0, 5) || (p.k === -1 && (p.item === true || p.s === 'wild')))) return null;
      if (p.s && !['row', 'col', 'puff', 'wild'].includes(p.s)) return null;
      ids.add(p.id);
    }
    if (!won(s) && !moves(s).length) return null;
    // Only the parts we know: a save can come from somebody else's report.
    const { v, w, h, floor, cover, block, lock, kinds, used, score, itemsLeft, atOnce, rng, nextId, best, crate, bell, guest, spot, belt } = s;
    const extras = { ...(crate && { crate }), ...(bell && { bell }), ...(guest && { guest }), ...(spot && { spot }), ...(belt && { belt }) };
    const pieces = s.pieces.map(p => p && { id: p.id, k: p.k, ...(p.s && { s: p.s }), ...(p.item === true && { item: true as const }) });
    const goals = s.goals.map(({ t, n, have, k, s }) => ({ t, n, have, ...(t === 'pick' && { k }), ...(t === 'make' && { s }) }));
    return { v, w, h, floor, pieces, cover, block, lock, kinds, moves: s.moves, used, score, goals, itemsLeft, atOnce, rng, nextId, best, ...extras };
  } catch { return null; }
}
