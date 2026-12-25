// Turns a thumb on the joystick, or a mouse pointing at the ground, into steering. No drawing here.
export type Spot = { x: number; z: number };
export type Way = { x: number; z: number };
/** The joystick at the bottom of a phone. x, y: from its middle to the thumb, where 1 is its rim. Full speed comes well before the rim. */
export function thumb(x: number, y: number): Way {
  const d = Math.hypot(x, y); if (d <= REST) return { x: 0, z: 0 };
  const power = Math.min(1, Math.max(0.15, (d - REST) / (FULL - REST))); return { x: x / d * power, z: y / d * power };
}
/** A floating joystick trails a thumb that slides past its rim, so turning back answers at once. */
export function trail(middle: { x: number; y: number; r: number }, x: number, y: number) {
  const dx = x - middle.x, dy = y - middle.y, d = Math.hypot(dx, dy), over = d - middle.r;
  if (over > 0) { middle.x += dx / d * over; middle.y += dy / d * over; }
}
const REST = 0.14, FULL = 0.65;
const TAP = 0.24, STALL = 0.5; // seconds
/** For a mouse. Hold: keep going towards the pointer. Tap: travel to that spot and stop there. */
export class Steer {
  goal: Spot | null = null; private held = 0; private near = Infinity; private stuck = 0; private down = false;
  press() { this.down = true; this.held = 0; this.goal = null; }
  /** The finger lifts over `spot` on the ground. Only a quick tap sets off for it. */
  lift(spot: Spot | null, w: number, d: number) {
    const tap = this.down && this.held < TAP; this.down = false;
    if (tap && spot) { this.goal = { x: clamp(spot.x, w / 2 - 0.4), z: clamp(spot.z, d / 2 - 0.4) }; this.near = Infinity; this.stuck = 0; }
  }
  clear() { this.goal = null; this.down = false; }
  /** Which way and how hard, length 0 to 1. `finger`: the ground under a finger that is down. */
  way(dt: number, hole: Spot & { r: number }, finger: Spot | null): Way {
    if (this.down) { this.held += dt; if (!finger) return { x: 0, z: 0 }; return towards(hole, finger, Math.min(0.45, hole.r * 0.5), 0.9); }
    const g = this.goal; if (!g) return { x: 0, z: 0 };
    const far = Math.hypot(g.x - hole.x, g.z - hole.z);
    if (far < this.near - 0.02) { this.near = far; this.stuck = 0; } else this.stuck += dt; // a wall or a current in the way
    if (far < 0.12 || this.stuck > STALL) { this.goal = null; return { x: 0, z: 0 }; }
    return towards(hole, g, 0, 0.7);
  }
}
const clamp = (v: number, m: number) => Math.max(-m, Math.min(m, v));
function towards(from: Spot, to: Spot, still: number, ramp: number): Way {
  const x = to.x - from.x, z = to.z - from.z, d = Math.hypot(x, z); if (d <= still || d < 1e-6) return { x: 0, z: 0 };
  const power = Math.min(1, Math.max(0.15, (d - still) / ramp)); return { x: x / d * power, z: z / d * power };
}
