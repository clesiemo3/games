// Puzzle engine: makes quilts with one answer, solvable by logic alone.
// A code always rebuilds the same quilt, so changing anything random here changes every shared code.

export type Dog = { cell: number; who: number };
export type Puzzle = { code: string; tier: Tier; n: number; region: number[]; solution: number[]; level: number; dogs: Dog[] };
export type Tier = { id: string; name: string; n: number; min: number; max: number; dogs: number };
export type Step = { level: number; place?: number; remove: number[]; focus: number[]; text: string };

export const TIERS: Tier[] = [
  { id: 'A', name: 'Doze', n: 6, min: 1, max: 2, dogs: 0 },
  { id: 'B', name: 'Nap', n: 7, min: 2, max: 3, dogs: 0 },
  { id: 'C', name: 'Snooze', n: 8, min: 3, max: 4, dogs: 0 },
  { id: 'D', name: 'Hibernate', n: 10, min: 3, max: 4, dogs: 0 },
  // The same sizes with dogs on the quilt.
  { id: 'E', name: 'Doze', n: 6, min: 1, max: 2, dogs: 1 },
  { id: 'F', name: 'Nap', n: 7, min: 2, max: 3, dogs: 2 },
  { id: 'G', name: 'Snooze', n: 8, min: 3, max: 4, dogs: 3 },
  { id: 'H', name: 'Hibernate', n: 10, min: 3, max: 4, dogs: 3 },
];
export const PATCHES = ['pink', 'light blue', 'yellow', 'green', 'purple', 'orange', 'teal', 'brown', 'cream', 'dark blue'];

type Rand = () => number;
function hash(s: string) {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619);
  h = Math.imul(h ^ (h >>> 16), 2246822507);
  return (h ^ (h >>> 13)) >>> 0;
}
function random(seed: number): Rand {
  let a = seed;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
function shuffle<T>(list: T[], rand: Rand) {
  for (let i = list.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [list[i], list[j]] = [list[j], list[i]];
  }
  return list;
}

const toCode = (tier: string, x: number) => tier + (x % 36 ** 5).toString(36).toUpperCase().padStart(5, '0');
export const randomCode = (tier: string) => toCode(tier, Math.floor(Math.random() * 36 ** 5));
/** Bigger quilts towards the weekend, with dogs on Tuesday, Thursday and Saturday. `day` is YYYY-MM-DD. */
export function dailyCode(day: string) {
  const weekday = new Date(day + 'T12:00:00Z').getUTCDay();
  return toCode('DBFCGCH'[weekday], hash('daily ' + day));
}
export function cleanCode(text: string) {
  const code = text.trim().toUpperCase();
  return /^[A-H][0-9A-Z]{5}$/.test(code) ? code : null;
}

/** Finds the code in whatever was pasted: a bare code, a link or a whole shared message. */
export function findCode(text: string) {
  return cleanCode(text) ?? cleanCode(text.match(/#([a-h][0-9a-z]{5})\b/i)?.[1] ?? text.match(/quilt\s+([a-h][0-9a-z]{5})\b/i)?.[1] ?? '');
}

export function neighbours(n: number, i: number, diagonal = false) {
  const r = Math.floor(i / n), c = i % n, out: number[] = [];
  for (let y = -1; y <= 1; y++) for (let x = -1; x <= 1; x++) {
    if ((!x && !y) || (!diagonal && x && y)) continue;
    if (r + y >= 0 && r + y < n && c + x >= 0 && c + x < n) out.push((r + y) * n + c + x);
  }
  return out;
}

/** Squares no cat will take: a dog's own, and the ones right beside it (not the corners). */
export const dogZone = (n: number, dogs: Dog[]) => new Set(dogs.flatMap(d => [d.cell, ...neighbours(n, d.cell)]));

/** Seats the dogs away from the answer and from each other, or returns null if there is no room. */
function seatDogs(n: number, cats: number[], count: number, rand: Rand): Dog[] | null {
  const taken = new Set(cats.flatMap(c => [c, ...neighbours(n, c)])), who = shuffle([0, 1, 2], rand), dogs: Dog[] = [];
  for (const cell of shuffle([...Array(n * n).keys()], rand)) {
    if (dogs.length === count) break;
    if (taken.has(cell)) continue;
    dogs.push({ cell, who: who[dogs.length] });
    for (const i of dogZone(n, dogs)) for (const j of [i, ...neighbours(n, i)]) taken.add(j);
  }
  return dogs.length === count ? dogs : null;
}

/** Up to `limit` answers, each a list of cells, one per row. */
export function solutions(n: number, region: number[], limit = 2, shut = new Set<number>()) {
  const found: number[][] = [], picked: number[] = [];
  const go = (row: number, cols: number, used: number, last: number) => {
    if (row === n) { found.push([...picked]); return; }
    for (let c = 0; c < n && found.length < limit; c++) {
      const g = region[row * n + c];
      if (cols & (1 << c) || used & (1 << g) || Math.abs(c - last) < 2 || shut.has(row * n + c)) continue;
      picked.push(row * n + c);
      go(row + 1, cols | (1 << c), used | (1 << g), c);
      picked.pop();
    }
  };
  go(0, 0, 0, -9);
  return found;
}

export function connected(n: number, region: number[], g: number) {
  const all = region.flatMap((x, i) => (x === g ? [i] : []));
  const seen = new Set([all[0]]), todo = [all[0]];
  while (todo.length) for (const j of neighbours(n, todo.pop()!)) {
    if (region[j] === g && !seen.has(j)) { seen.add(j); todo.push(j); }
  }
  return seen.size === all.length;
}

function placeCats(n: number, rand: Rand) {
  for (;;) {
    const cols = shuffle([...Array(n).keys()], rand);
    if (cols.every((c, r) => !r || Math.abs(c - cols[r - 1]) > 1)) return cols.map((c, r) => r * n + c);
  }
}

function sewPatches(n: number, cats: number[], rand: Rand) {
  const region: number[] = Array(n * n).fill(-1);
  const ids = shuffle([...Array(n).keys()], rand);
  cats.forEach((cell, k) => { region[cell] = ids[k]; });
  const pull = ids.map(() => 0.08 + rand() ** 2);
  for (let left = n * n - n; left > 0; left--) {
    const edge = ids.map(() => [] as number[]);
    region.forEach((g, i) => { if (g < 0) for (const j of neighbours(n, i)) if (region[j] >= 0) edge[region[j]].push(i); });
    let x = rand() * edge.reduce((sum, e, g) => sum + (e.length ? pull[g] : 0), 0);
    let g = edge.findIndex((e, k) => e.length > 0 && (x -= pull[k]) <= 0);
    if (g < 0) g = edge.findIndex(e => e.length > 0);
    region[edge[g][Math.floor(rand() * edge[g].length)]] = g;
  }
  return region;
}

/** Moves single squares between patches until only the wanted answer is left. */
function makeUnique(n: number, region: number[], cats: number[], rand: Rand, shut: Set<number>) {
  for (let turn = 0; turn < 80; turn++) {
    const other = solutions(n, region, 2, shut).find(s => s.some((c, r) => c !== cats[r]));
    if (!other) return true;
    let moved = false;
    for (const cell of shuffle(other.filter((c, r) => c !== cats[r]), rand)) {
      const from = region[cell];
      const options = shuffle([...new Set(neighbours(n, cell).map(j => region[j]))].filter(g => g !== from), rand);
      if (!options.length) continue;
      region[cell] = options[0];
      if (connected(n, region, from)) { moved = true; break; }
      region[cell] = from;
    }
    if (!moved) return false;
  }
  return false;
}

export function makePuzzle(code: string): Puzzle {
  const tier = TIERS.find(t => t.id === code[0])!, n = tier.n, rand = random(hash('quilt ' + code));
  let spare: Puzzle | null = null;
  for (let tries = 0; ; tries++) {
    const solution = placeCats(n, rand), dogs = tier.dogs ? seatDogs(n, solution, tier.dogs, rand) : [];
    if (!dogs) continue;
    const region = sewPatches(n, solution, rand), shut = dogZone(n, dogs);
    if (!makeUnique(n, region, solution, rand, shut)) continue;
    const sizes = Array(n).fill(0);
    for (const g of region) sizes[g]++;
    if (sizes.filter(s => s === 1).length > 1) continue; // at most one free cat
    const level = rate(n, region, shut);
    if (!level) continue;
    const puzzle = { code, tier, n, region, solution, level, dogs };
    if (level >= tier.min && level <= tier.max) return puzzle;
    if (!spare || Math.abs(level - tier.min) < Math.abs(spare.level - tier.min)) spare = puzzle;
    if (tries > 400) return spare;
  }
}

/** Cells a cat rules out: its row, column, patch and the squares around it. */
export function blockedBy(n: number, region: number[], cat: number) {
  const r = Math.floor(cat / n), c = cat % n, near = neighbours(n, cat, true);
  return region.flatMap((g, i) =>
    i !== cat && (Math.floor(i / n) === r || i % n === c || g === region[cat] || near.includes(i)) ? [i] : []);
}

/** The rule a cat on `cell` would break, given the cats and dogs already there, or null if none is broken yet. */
export function brokenRule(n: number, region: number[], cats: number[], dogs: Dog[], cell: number) {
  const row = (i: number) => Math.floor(i / n), near = neighbours(n, cell, true);
  if (dogs.some(d => dogZone(n, [d]).has(cell))) return 'dog';
  if (cats.some(c => near.includes(c))) return 'touch';
  if (cats.some(c => region[c] === region[cell])) return 'patch';
  if (cats.some(c => row(c) === row(cell))) return 'row';
  if (cats.some(c => c % n === cell % n)) return 'column';
  return null;
}

function subsets(list: number[], k: number): number[][] {
  if (!k) return [[]];
  return list.flatMap((x, i) => subsets(list.slice(i + 1), k - 1).map(s => [x, ...s]));
}

/** The easiest next deduction. `open` marks squares that could still hold a cat. */
export function nextStep(n: number, region: number[], cats: number[], open: boolean[]): Step | null {
  const row = (i: number) => Math.floor(i / n), col = (i: number) => i % n, patch = (i: number) => region[i];
  const kinds = [
    { of: patch, one: (k: number) => `the ${PATCHES[k]} patch`, many: 'patches' },
    { of: row, one: (k: number) => `row ${k + 1}`, many: 'rows' },
    { of: col, one: (k: number) => `column ${k + 1}`, many: 'columns' },
  ];
  const free = kinds.map(({ of }) => {
    const units = new Map<number, number[]>();
    for (let k = 0; k < n; k++) if (!cats.some(c => of(c) === k)) units.set(k, []);
    open.forEach((yes, i) => { if (yes) units.get(of(i))?.push(i); });
    // A patch with no square in sight (under a trail blanket) says nothing. Never empty otherwise, so quilts come out as before.
    for (const [k, cells] of units) if (!cells.length) units.delete(k);
    return units;
  });
  const cap = (s: string) => s[0].toUpperCase() + s.slice(1);

  for (let a = 0; a < 3; a++) for (const [k, cells] of free[a]) {
    if (cells.length === 1) return { level: 1, place: cells[0], remove: [], focus: cells, text: `${cap(kinds[a].one(k))} has only one square left, so a cat sleeps there.` };
  }
  const squeeze = (size: number): Step | null => {
    for (const [a, b] of [[0, 1], [0, 2], [1, 0], [2, 0]]) {
      for (const group of subsets([...free[a].keys()], size)) {
        const focus = group.flatMap(k => free[a].get(k)!);
        const into = [...new Set(focus.map(kinds[b].of))];
        if (into.length !== size) continue;
        const remove = into.flatMap(k => free[b].get(k) ?? []).filter(i => !focus.includes(i));
        if (!remove.length) continue;
        const text = size === 1
          ? `The cat for ${kinds[a].one(group[0])} must be in ${kinds[b].one(into[0])}. No other square in ${kinds[b].one(into[0])} can have one.`
          : `These ${size} ${kinds[a].many} only fit in ${size} ${kinds[b].many}, so they use up every cat there. The rest of those ${kinds[b].many} can be crossed off.`;
        return { level: size === 1 ? 1 : size + 1, remove, focus, text };
      }
    }
    return null;
  };
  const single = squeeze(1);
  if (single) return single;
  for (let i = 0; i < n * n; i++) if (open[i]) {
    const hit = new Set(blockedBy(n, region, i));
    for (let a = 0; a < 3; a++) for (const [k, cells] of free[a]) {
      if (!cells.includes(i) && cells.every(c => hit.has(c))) {
        return { level: 2, remove: [i], focus: cells, text: `A cat on the striped square would leave no room in ${kinds[a].one(k)}. Cross it off.` };
      }
    }
  }
  return squeeze(2) ?? squeeze(3);
}

/** Hardest deduction needed, or 0 if logic alone gets stuck. */
export function rate(n: number, region: number[], shut = new Set<number>()) {
  const open = region.map((_, i) => !shut.has(i)), cats: number[] = [];
  let level = 1;
  while (cats.length < n) {
    const step = nextStep(n, region, cats, open);
    if (!step) return 0;
    level = Math.max(level, step.level);
    for (const i of step.remove) open[i] = false;
    if (step.place !== undefined) {
      cats.push(step.place);
      open[step.place] = false;
      for (const i of blockedBy(n, region, step.place)) open[i] = false;
    }
  }
  return level;
}
