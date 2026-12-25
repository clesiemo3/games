// Turns a finger or a mouse into a place on the road. No page code, so tests can run it.
// One promise: the squad never moves further than the hand did (times 1.6), whatever happened in between.
import { ROAD } from './data.ts';
import { clamp } from './sim.ts';
const EDGE = ROAD - 0.5, FINGER = 1.15;
export class Steer {
  target = 0;
  private finger: { id: number; x: number } | null = null;
  private mouse: number | null = null; // where the mouse was last seen; null after anything that breaks the thread
  /** A run began or carried on: whatever comes next is only a starting point. */
  letGo() { this.finger = null; this.mouse = null; }
  /** The mouse left, or the window changed under it. A finger that is down keeps its hold. */
  loseMouse() { this.mouse = null; }
  set(x: number) { this.target = clamp(x, -EDGE, EDGE); }
  keys(dx: number) { this.set(this.target + dx); this.mouse = null; }
  down(id: number, x: number) { this.finger ??= { id, x }; }
  up(id: number) { if (this.finger?.id === id) this.finger = null; }
  /** `x` is in road units, measured from the middle of the screen. */
  drag(id: number, x: number) {
    if (this.finger?.id !== id) return;
    this.set(this.target + (x - this.finger.x) * FINGER); this.finger.x = x;
  }
  /** The squad follows the mouse. If the two are apart, the gap closes bit by bit while the mouse moves, never in a leap. */
  hover(x: number) {
    if (this.mouse !== null) {
      const moved = x - this.mouse, gap = x - (this.target + moved), most = Math.abs(moved) * 0.6;
      this.set(this.target + moved + clamp(gap, -most, most));
    }
    this.mouse = x;
  }
}
