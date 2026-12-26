// When nothing has been touched for a while, the box of the cat that is up next opens by itself.
export const WAIT = 4, OFTEN = 2;
export class Idle {
  open = false; /** Seconds. Longer where watching is part of the game. */ wait = WAIT; private waited = 0; private cat = ''; private times: Record<string, number> = {}; private level = '';
  /** Call it for every frame. `free`: the player's turn, with no drag, flight, dialog, lesson or other text about. True when `open` has changed. */
  tick(dt: number, free: boolean, cat: string | undefined, level: string): boolean {
    const was = this.open; if (level !== this.level) { this.level = level; this.times = {}; this.close(); }
    if (!free || !cat) this.close(); else {
      if (cat !== this.cat) { this.close(); this.cat = cat; }
      if (!this.open) { this.waited += dt; if (this.waited >= this.wait && (this.times[cat] ?? 0) < OFTEN) { this.times[cat] = (this.times[cat] ?? 0) + 1; this.open = true; } }
    }
    return was !== this.open;
  }
  /** Something was touched: the wait starts again. What is open stays open until the player aims. */
  touched() { this.waited = 0; }
  close() { this.open = false; this.waited = 0; }
}
