// Picture logic, no drawing. A line is an array of 1 (stitch), 0 (empty) and -1 (not known yet).
export type Shape = { w: number; h: number; rows: number[][]; cols: number[][] };
export const clue = (line: number[]) => { const out: number[] = []; let run = 0; for (const v of [...line, 0]) if (v === 1) run++; else { if (run) out.push(run); run = 0; } return out; };
/** What every possible way to fill this line agrees on, or null if no way fits. */
export function deduce(line: number[], runs: number[]): number[] | null {
  const n = line.length, can1 = new Array(n).fill(false), can0 = new Array(n).fill(false), seen = new Map<number, boolean>();
  const go = (at: number, k: number): boolean => {
    if (at >= n) return k === runs.length;
    const key = at * 100 + k, old = seen.get(key); if (old !== undefined) return old;
    let ok = false;
    if (line[at] !== 1 && go(at + 1, k)) { can0[at] = true; ok = true; }
    const len = runs[k], end = at + len;
    if (k < runs.length && end <= n && !line.slice(at, end).includes(0) && (end === n || line[end] !== 1) && go(end + 1, k + 1)) { for (let i = at; i < end; i++) can1[i] = true; if (end < n) can0[end] = true; ok = true; }
    seen.set(key, ok); return ok;
  };
  return go(0, 0) ? line.map((_, i) => (can1[i] && can0[i] ? -1 : can1[i] ? 1 : 0)) : null;
}
/** The squares of row n (0 and up), or of column n - h. */
export const cellsOf = (p: Shape, n: number) => (n < p.h ? Array.from({ length: p.w }, (_, x) => n * p.w + x) : Array.from({ length: p.h }, (_, y) => y * p.w + n - p.h));
export const runsOf = (p: Shape, n: number) => (n < p.h ? p.rows[n] : p.cols[n - p.h]);
/** Solves by looking at one line at a time, as a person does. A round is one look at every row, or at every column. */
export function reason(p: Shape, start: number[]) {
  const g = [...start]; let rounds = 0, still = 0;
  while (still < 2 && g.includes(-1)) {
    let moved = false; const across = rounds % 2 === 0; rounds++;
    for (let n = across ? 0 : p.h; n < (across ? p.h : p.h + p.w); n++) { const at = cellsOf(p, n), next = deduce(at.map(i => g[i]), runsOf(p, n)); if (!next) throw new Error('impossible line'); next.forEach((v, k) => { if (v !== g[at[k]]) { g[at[k]] = v; moved = true; } }); }
    still = moved ? 0 : still + 1;
  }
  return { g, rounds, done: !g.includes(-1) };
}
export function shape(w: number, h: number, on: number[]): Shape {
  return { w, h, rows: Array.from({ length: h }, (_, y) => clue(on.slice(y * w, y * w + w))), cols: Array.from({ length: w }, (_, x) => clue(Array.from({ length: h }, (_, y) => on[y * w + x]))) };
}
/** How hard: rounds of looking, times the length of a side. */
export const hardness = (p: Shape, rounds: number) => Math.round(rounds * Math.sqrt(p.w * p.h));
/** Which numbers of a line are done. A run of stitches crosses off a number when it can only be that one. */
export function crossed(line: number[], runs: number[]): boolean[] {
  if (`${clue(line)}` === `${runs}`) return runs.map(() => true);
  const out = runs.map(() => false), n = line.length;
  const fits = (part: number[], r: number[]) => deduce(part, r) !== null;
  for (let a = 0; a < n; a++) {
    if (line[a] !== 1 || line[a - 1] === 1) continue; let b = a; while (line[b] === 1) b++;
    const left = line.slice(0, Math.max(0, a - 1)), right = line.slice(b + 1), may = runs.flatMap((r, k) => (r === b - a && fits(left, runs.slice(0, k)) && fits(right, runs.slice(k + 1)) ? [k] : []));
    if (may.length === 1) out[may[0]] = true;
  }
  return out;
}
/** The line that is easiest to go on with: the one that gives the most, small numbers of squares left first. -1 if none. */
export function nudge(p: Shape, g: number[]): { line: number; cells: number[] } | null {
  let best: { line: number; cells: number[] } | null = null, score = -1;
  for (let n = 0; n < p.h + p.w; n++) { const at = cellsOf(p, n), next = deduce(at.map(i => g[i]), runsOf(p, n)); if (!next) continue; const cells = at.filter((i, k) => g[i] === -1 && next[k] !== -1), open = at.filter(i => g[i] === -1).length; if (!cells.length) continue; const s = cells.length / open + cells.length / 50; if (s > score) { score = s; best = { line: n, cells }; } }
  return best;
}
/** The squares of a line that plain counting gives: a line whose numbers just fit, or that has all its stitches, or the overlap of its
 *  numbers pushed to one end and then to the other. 0 finished or just fits, 1 overlap, 2 more thinking than that. */
export function ease(line: number[], runs: number[], next: number[]): 0 | 1 | 2 {
  const sum = runs.reduce((a, b) => a + b, 0), stitched = line.filter(v => v === 1).length, a = line.findIndex(v => v !== 0), b = line.length - [...line].reverse().findIndex(v => v !== 0);
  if (stitched === sum || line.filter(v => v !== 0).length === sum || b - a === sum + runs.length - 1) return 0;
  const fit = (l: number[], r: number[]) => { const at: number[] = []; let from = 0; for (const n of r) { while (l.slice(from, from + n).includes(0)) from++; at.push(from); from += n + 1; } return at; }; // pushed to one end, going round known gaps
  const left = fit(line, runs), right = fit([...line].reverse(), [...runs].reverse()).map((v, i) => line.length - v - runs[runs.length - 1 - i]).reverse(), sure = new Set<number>();
  runs.forEach((n, k) => { for (let i = right[k]; i < left[k] + n; i++) sure.add(i); });
  return next.some((v, i) => v === 1 && line[i] === -1 && sure.has(i)) ? 1 : 2;
}
/** Plays a picture the way a person does, always taking the plainest line there is. `effort` adds up, for every step, how many lines a person
 *  looks at before finding it, times how much thinking it takes. `tight`: moments with at most two lines to go on with. `deep`: steps beyond overlap. */
export function person(p: Shape): { effort: number; tight: number; deep: number; steps: number; open: number } {
  const g = new Array<number>(p.w * p.h).fill(-1); let effort = 0, tight = 0, deep = 0, steps = 0, open = 0;
  while (g.includes(-1)) {
    const live: { at: number[]; next: number[]; kind: number; gain: number }[] = []; let left = 0;
    for (let n = 0; n < p.h + p.w; n++) { const at = cellsOf(p, n), line = at.map(i => g[i]); if (!line.includes(-1)) continue; left++; const next = deduce(line, runsOf(p, n)); if (!next) throw new Error('impossible line'); const gain = next.filter((v, i) => v !== line[i]).length; if (gain) live.push({ at, next, kind: ease(line, runsOf(p, n), next), gain }); }
    if (!live.length) return { effort: Infinity, tight, deep, steps, open }; const kind = Math.min(...live.map(l => l.kind)), same = live.filter(l => l.kind === kind), pick = same.reduce((a, b) => (b.gain > a.gain ? b : a));
    steps++; open += live.reduce((a, l) => a + l.gain, 0); if (live.length <= 2 && left > 4) tight++; if (kind === 2) deep++;
    effort += (left + 1) / (same.length + 1) * [0.5, 1, 2.5][kind]; pick.at.forEach((i, k) => { g[i] = pick.next[k]; });
  }
  return { effort: Math.round(effort), tight, deep, steps, open: Math.round(open / steps) };
}
