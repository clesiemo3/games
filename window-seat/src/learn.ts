// The lesson: four small fixed boards, learnt by doing. Nothing here is random, and a wrong drop only shows again what to do.
import { CELLS, SIZE, newDay, squares, type Game, type Piece } from './logic.ts';
export type Step = { title: string; say: string; again: string; done: string; line: number[]; aim: number[]; good: (g: Game, p: Piece, x: number, y: number) => boolean; board: () => Game };
const row = (y: number) => Array.from({ length: SIZE }, (_, x) => y * SIZE + x), column = (x: number) => Array.from({ length: SIZE }, (_, y) => y * SIZE + x);
const cat = (kind: number, cells: string): Piece => ({ kind, way: '', cells: cells.split(' ').map(c => [+c[0], +c[1]]) });
/** A window with these cats asleep and these in the tray. */
function lay(asleep: [Piece, number, number][], tray: (Piece | null)[], sun: number[] = []): Game {
  const g = newDay(1); Object.assign(g, { grid: new Array(CELLS).fill(0), sun, curtain: -1, tray, goal: sun.length ? { what: 'light', n: 0 } : { what: 'cats', n: 99 } });
  for (const [p, x, y] of asleep) { for (const i of squares(p, x, y)) g.grid[i] = g.next; g.cats.set(g.next++, { ...p, x, y, naps: 1 }); }
  return g;
}
const fills = (cells: number[]) => (_: Game, p: Piece, x: number, y: number) => { const at = squares(p, x, y); return cells.every(i => at.includes(i)); };
const SUN = 4 * SIZE + 3;
export const STEPS: Step[] = [
  { title: 'Drag a cat into the window', say: 'Pick up the cat below and drag it into the window. Anywhere will do.', again: 'Hold the cat and drag it up into the window.', done: 'That is a cat well placed.', line: [], aim: [26, 27, 28], good: () => true, board: () => lay([], [null, cat(0, '00 10 20'), null]) },
  { title: 'Fill the whole row', say: 'This row is almost full. Put the cat in the gap.', again: 'Not there. The gap in the bright row is the place.', done: 'The row was full, so every cat touching it got up, even the one sticking out.', line: row(5), aim: [43, 44, 45], good: fills([43, 44, 45]), board: () => lay([[cat(1, '00 10 20'), 0, 5], [cat(2, '01 11 10'), 6, 4]], [null, cat(5, '00 10 20'), null]) },
  { title: 'Fill the whole column', say: 'Columns count too, from top to bottom. Fill this one.', again: 'Not there. The gap in the bright column is the place.', done: 'Only whole rows and whole columns count. The square block of cats sleeps on.', line: column(5), aim: [29, 37], good: fills([29, 37]), board: () => lay([[cat(3, '00 01 02'), 5, 0], [cat(0, '02 01 00'), 5, 5], [cat(4, '00 10 11 01'), 1, 2], [cat(2, '00 10 20'), 1, 4]], [null, cat(1, '00 01'), null]) },
  { title: 'Lay a cat in the sun', say: 'Sunlight falls on this square. It is not in the way: lay a cat right on it.', again: 'The cat goes on the sunny square itself.', done: 'Warm all through. Lay a cat in the sun, and fill its row or its column.', line: [], aim: [SUN], good: (g, p, x, y) => (g.puts ? fills([36, 37]) : fills([SUN]))(g, p, x, y), board: () => lay([[cat(5, '00 10 20'), 0, 4], [cat(3, '10 00'), 6, 4]], [null, cat(4, '00 01'), null], [SUN]) },
];
/** The second half of the sun lesson: the rest of its row. */
export const SECOND = { title: 'Now fill the sun’s row', say: 'The light shows on her fur. Fill the rest of the row to warm it.', again: 'Not there. Two squares are still free in the bright row.', cat: cat(2, '10 00'), line: row(4), aim: [36, 37] };
