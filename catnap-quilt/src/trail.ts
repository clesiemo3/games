// The Quilt Trail: chosen quilts in chapters, and the two gentle twists some of them have. Plain logic, no page.
// A twist lies on top of a quilt and never changes how it is made.
import { CHAPTERS, EXTRAS } from './trail-data.ts';
import { nextStep, blockedBy, neighbours, dogZone, type Puzzle } from './puzzle.ts';

export const TRAIL: string[] = CHAPTERS.flatMap(c => c.codes.split(' '));
export const PER = 10;
export const onTrail = (code: string) => TRAIL.indexOf(code); // -1 if not
export const extra = (code: string) => EXTRAS[code] ?? {};
/** Finished trail quilts: those written down, plus any finished under the same code before. */
export function finishedTrail(save: any): string[] {
  const kept = new Set<string>(Array.isArray(save?.trail) ? save.trail : []);
  for (const code of TRAIL) if (save?.games?.[code]?.done) kept.add(code);
  return [...kept].filter(c => typeof c === 'string').sort();
}
/** Where to carry on: the first quilt not yet finished, or -1 when all are. */
export const nextOnTrail = (done: string[]) => TRAIL.findIndex(c => !done.includes(c));
export const chapterDone = (k: number, done: string[]) => CHAPTERS[k].codes.split(' ').every(c => done.includes(c));

export const covered = (p: Puzzle, patches: number[] | undefined) => new Set(patches ? p.region.flatMap((g, i) => (patches.includes(g) ? [i] : [])) : []);
/** The blanket slides off once a cat is found beside it (not under it). */
export const lifted = (n: number, under: Set<number>, cats: number[]) => !under.size || cats.some(c => !under.has(c) && neighbours(n, c, true).some(j => under.has(j)));
/** The patches as far as anyone can tell: each covered square could be its own. */
export const seen = (p: Puzzle, under: Set<number>, cats: number[]) => (lifted(p.n, under, cats) ? p.region : p.region.map((g, i) => (under.has(i) ? -(i + 1) : g)));

/** Solves a quilt the way hints do, with its twist, and says how much work it took. */
export function trace(p: Puzzle, twist = extra(p.code)) {
  const { n } = p, under = covered(p, twist.blanket), shut = dogZone(n, p.dogs);
  const open = p.region.map((_, i) => !shut.has(i)), cats: number[] = [], levels: number[] = [];
  let liftAt = -1;
  const sleep = (cell: number) => {
    cats.push(cell); open[cell] = false;
    for (const i of blockedBy(n, seen(p, under, cats), cell)) open[i] = false;
  };
  const uncover = () => {
    if (liftAt >= 0 || !lifted(n, under, cats)) return;
    liftAt = levels.length;
    for (const c of cats) for (const i of blockedBy(n, p.region, c)) open[i] = false;
  };
  if (twist.asleep !== undefined) sleep(twist.asleep);
  uncover();
  while (cats.length < n) {
    const step = nextStep(n, seen(p, under, cats), cats, open);
    if (!step) break;
    levels.push(step.level);
    for (const i of step.remove) open[i] = false;
    if (step.place !== undefined) sleep(step.place);
    uncover();
  }
  const work = levels.reduce((sum, l) => sum + [0, 1, 3, 6, 10][l], 0);
  return { solved: cats.length === n, cats, hardest: Math.max(0, ...levels), steps: levels.length, work, liftAt };
}
