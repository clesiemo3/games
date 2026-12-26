// Where everybody stands, as shares of the stage. Feet, not middles. No drawing, so test/layout.test.ts can check it.
export type Spot = { x: number; y: number };
const BACK: Spot[] = [{ x: 0.1, y: 0.745 }, { x: 0.205, y: 0.86 }, { x: 0.095, y: 0.975 }];
const FRONT: Spot[] = [{ x: 0.335, y: 0.755 }, { x: 0.42, y: 0.87 }, { x: 0.325, y: 0.985 }];
const TWO = [0.8, 0.95];
export function catSpot(row: 0 | 1, at: number, inRow: number): Spot {
  const list = row ? BACK : FRONT; if (inRow === 1) return { x: row ? 0.13 : 0.37, y: 0.89 };
  return inRow === 2 ? { x: list[at].x, y: TWO[at] } : list[at];
}
const FOES: Spot[] = [{ x: 0.655, y: 0.83 }, { x: 0.87, y: 0.745 }, { x: 0.8, y: 0.965 }, { x: 0.89, y: 0.865 }, { x: 0.6, y: 0.975 }];
const BESIDE: Spot[] = [{ x: 0.75, y: 0.93 }, { x: 0.89, y: 0.745 }, { x: 0.605, y: 0.975 }, { x: 0.89, y: 0.965 }, { x: 0.6, y: 0.76 }];
export const foeSpot = (at: number, big: boolean): Spot => (big ? BESIDE : FOES)[Math.min(at, 4)];
/** Widths of the drawings, for a stage of this size. A cat's box is 124 x 140 and a monster's 120 x 122. */
export const unit = (w: number, h: number) => Math.min(h / 270, w / 370);
export const catWidth = (w: number, h: number) => 84 * unit(w, h);
export const foeWidth = (size: number, big: boolean, w: number, h: number) => (big ? 172 : size < 0.7 ? 72 : size < 1.15 ? 84 : size < 1.45 ? 92 : 102) * unit(w, h);
