// A small rigid-body simulation: boxes and circles, fixed steps, y grows downwards.
// The same shot must give the same result on every phone, and processors may differ in the last digits. So Math.sin and friends are not allowed here,
// and everything that lives on to the next step is rounded in every step, before a difference can grow:
// places and speeds to 1/4096, angles to 1/65536, pushes (which are large) to whole numbers. The coarser the grid, the rarer a value sits right on an edge.
export const DT = 1 / 120;
// Not the usual half: a place plus a 120th of a speed lands exactly on a half once in 120 times, and then the last digit would decide.
const EDGE = 0.4871, round = (v: number) => Math.floor(v * 4096 + EDGE) / 4096, fine = (v: number) => Math.floor(v * 65536 + EDGE) / 65536, whole = (v: number) => Math.floor(v + EDGE);
const SLOP = 0.25, MARGIN = 0.5, EVEN = 1e-6, LOOPS = 14, STILL = 0.4;
export type Body = {
  id: number; kind: string; x: number; y: number; a: number; vx: number; vy: number; w: number;
  hw: number; hh: number; /** Above 0 for a circle. */ r: number; m: number; im: number; ii: number; mu: number; e: number;
  grav: number; asleep: boolean; still: number; c: number; s: number; bx: number; by: number; bw: number; /** The hardest knock in this step, as a speed. */ knock: number; /** The hardest push in this step, in thousands and whole, and what gave it. */ blow: number; from: Body | null; /** Lies on something that drives, and moves along with it. */ rides: boolean; /** What it can still take. Infinite for animals and the room. */ hp: number; full: number;
};
type Point = { x: number; y: number; sep: number; id: number; jn: number; jt: number; mn: number; mt: number; want: number; fix: number; jb: number; /** A knock, not a rest. */ hard: boolean; was: number };
export type Contact = { a: Body; b: Body; nx: number; ny: number; mu: number; pts: Point[] };

const PI = 3.141592653589793;
/** Sine by its series after folding the angle, so the last digit is the same everywhere. */
export function sin(a: number): number {
  let x = a - Math.floor(a / (2 * PI) + 0.5) * 2 * PI;
  if (x > PI / 2) x = PI - x; else if (x < -PI / 2) x = -PI - x;
  const q = x * x;
  return x * (1 + q * (-1 / 6 + q * (1 / 120 + q * (-1 / 5040 + q * (1 / 362880 + q * (-1 / 39916800 + q / 6227020800))))));
}
export const cos = (a: number) => sin(a + PI / 2);

export class World {
  bodies: Body[] = []; contacts = new Map<number, Contact>(); gravity: number; /** For tests: a processor with other last digits. */ digits: ((v: number) => number) | null = null; /** A thing that drives to and fro by itself (it has no weight and cannot be stopped), and where it will be after this step. */ driver: Body | null = null; to = 0; private next = 1;
  constructor(gravity = 700) { this.gravity = gravity; }

  add(kind: string, x: number, y: number, o: { w?: number; h?: number; r?: number; density?: number; mu?: number; e?: number; a?: number }): Body {
    const b: Body = { id: this.next++, kind, x, y, a: o.a ?? 0, vx: 0, vy: 0, w: 0, hw: (o.w ?? 0) / 2, hh: (o.h ?? 0) / 2, r: o.r ?? 0, m: 0, im: 0, ii: 0, mu: o.mu ?? 0.6, e: o.e ?? 0, grav: 1, asleep: false, still: 0, c: 1, s: 0, bx: 0, by: 0, bw: 0, knock: 0, blow: 0, from: null, rides: false, hp: Infinity, full: Infinity };
    b.x = round(b.x); b.y = round(b.y); weigh(b, o.density ?? 0); turn(b); this.bodies.push(b); return b;
  }
  remove(b: Body) { this.bodies = this.bodies.filter(o => o !== b); this.drop(b); this.wake(); }
  /** Forgets what a body touched, after its shape changed or it left. */
  drop(b: Body) { for (const [k, c] of this.contacts) if (c.a === b || c.b === b) this.contacts.delete(k); }
  wake() { for (const b of this.bodies) if (b.im) { b.asleep = false; b.still = 0; } }
  quiet() { return this.bodies.every(b => !b.im || b.asleep || (b.rides && b.still >= STILL)); }
  /** Movement and height together; `floor` is y 0. */
  energy() { let e = 0; for (const b of this.bodies) if (b.im) e += b.m * ((b.vx * b.vx + b.vy * b.vy) / 2 - this.gravity * b.grav * b.y) + (b.ii ? b.w * b.w / b.ii / 2 : 0); return e; }

  step() {
    const all = this.bodies, g = this.gravity * DT;
    for (const b of all) { b.knock = 0; b.blow = 0; b.from = null; b.bx = b.by = b.bw = 0; }
    const d = this.driver; if (d) d.vx = (this.to - d.x) / DT;
    this.collide(); if (d) this.carry(d);
    const list = [...this.contacts.values()].filter(c => !resting(c.a) || !resting(c.b)).sort((p, q) => round(q.pts[0].y) - round(p.pts[0].y) || p.a.id - q.a.id || p.b.id - q.b.id); // from the floor up: stacks settle sooner
    for (const c of list) this.ready(c); // reads the speeds from before gravity, so that resting things never bounce
    for (const b of all) if (b.im && !b.asleep) b.vy += g * b.grav;
    for (const c of list) for (const p of c.pts) push(c, p, p.jn, p.jt);
    for (let i = 0; i < LOOPS; i++) for (const c of list) { solve(c); if (this.digits) { c.b.vx = this.digits(c.b.vx); c.a.vy = this.digits(c.a.vy); c.b.w = this.digits(c.b.w); } }
    for (let i = 0; i < 6; i++) for (const c of list) correct(c);
    for (const c of list) { let hit = 0; const im = c.a.im + c.b.im; for (const p of c.pts) { if (this.digits) { p.jn = this.digits(p.jn); p.jt = this.digits(p.jt); } p.jn = whole(p.jn); p.jt = whole(p.jt); hit += p.jn; if (p.jn * im > 60 && p.jn > p.was * 2.5) p.hard = true; } // a knock passed on through a stack counts too
      c.a.knock = Math.max(c.a.knock, hit * im); c.b.knock = Math.max(c.b.knock, hit * im);
      const blow = Math.floor(hit / 1000); if (blow > c.a.blow) { c.a.blow = blow; c.a.from = c.b; } if (blow > c.b.blow) { c.b.blow = blow; c.b.from = c.a; } }
    for (const b of all) {
      if (!b.im || b.asleep) continue;
      const slow = b.r ? 1 - 2.2 * DT : 1 - 0.4 * DT; b.w *= slow; if (b.r && b.w * b.w < 0.12) b.w *= 0.8; // soft round things do not creep
      b.x += (b.vx + b.bx) * DT; b.y += (b.vy + b.by) * DT; b.a += (b.w + b.bw) * DT;
      if (this.digits) { const d = this.digits; b.x = d(b.x); b.y = d(b.y); b.a = d(b.a); b.vx = d(b.vx); b.vy = d(b.vy); b.w = d(b.w); }
      b.x = round(b.x); b.y = round(b.y); b.a = fine(b.a); b.vx = round(b.vx); b.vy = round(b.vy); b.w = fine(b.w); turn(b);
      const vx = b.rides && d ? b.vx - d.vx : b.vx; if (vx * vx + b.vy * b.vy < 30 && b.w * b.w < 0.03) b.still += DT; else b.still = 0;
    }
    if (d) { d.x = this.to; }
    this.rest(list);
  }

  /** What stands on the driver, and what stands on that. */
  private carry(d: Body) {
    for (const b of this.bodies) b.rides = false;
    for (let more = true; more;) { more = false; for (const c of this.contacts.values()) for (const [a, b] of [[c.a, c.b], [c.b, c.a]]) if ((a === d || a.rides) && b.im && !b.rides && b.y < a.y - 2) { const up = c.ny < 0 ? -c.ny : c.ny; if (up > 0.7) { b.rides = true; b.asleep = false; more = true; } } }
  }
  private collide() {
    const all = this.bodies, n = all.length;
    for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) {
      const a = all[i], b = all[j]; if (!a.im && !b.im) continue;
      if (resting(a) && resting(b) && a !== this.driver && b !== this.driver) continue; // keeps what it knew
      const key = a.id * 4096 + b.id, old = this.contacts.get(key);
      const ra = a.r || reachX(a), rb = b.r || reachX(b), ta = a.r || reachY(a), tb = b.r || reachY(b), dx = b.x - a.x, dy = b.y - a.y;
      const vx = b.vx - a.vx, vy = b.vy - a.vy, m = MARGIN + Math.sqrt(vx * vx + vy * vy) * DT, R = ra + rb + m, T = ta + tb + m; // fast things are seen one step early, so they never sink in
      const found = dx > R || -dx > R || dy > T || -dy > T ? null : touch(a, b, m);
      if (!found) { if (old) this.contacts.delete(key); continue; }
      if (old) for (const p of found.pts) { const was = old.pts.find(q => q.id === p.id); if (was && !was.hard) { p.jn = was.jn; p.jt = was.jt; } } // what is left of a hard knock must not push again
      this.contacts.delete(key); this.contacts.set(key, found);
    }
    // Whatever moves wakes everything it touches, and what that touches, all in the same step: a push into something half asleep would be lost.
    if (this.driver) for (const c of this.contacts.values()) { const o = c.a === this.driver ? c.b : c.b === this.driver ? c.a : null; if (o?.asleep && this.driver.vx) { o.asleep = false; o.still = 0; } }
    for (let more = true; more;) { more = false; for (const c of this.contacts.values()) if (c.a.im && c.b.im && c.a.asleep !== c.b.asleep) { const b = c.a.asleep ? c.a : c.b; b.asleep = false; b.still = 0; more = true; } }
  }
  private ready(c: Contact) {
    const { a, b, nx, ny } = c, e = Math.max(a.e, b.e);
    for (const p of c.pts) {
      if (this.digits) { p.x = this.digits(p.x); p.y = this.digits(p.y); p.sep = this.digits(p.sep); }
      const ax = p.x - a.x, ay = p.y - a.y, bx = p.x - b.x, by = p.y - b.y, an = ax * ny - ay * nx, bn = bx * ny - by * nx, at = ax * nx + ay * ny, bt = bx * nx + by * ny;
      p.mn = 1 / (a.im + b.im + a.ii * an * an + b.ii * bn * bn); p.mt = 1 / (a.im + b.im + a.ii * at * at + b.ii * bt * bt);
      const vn = (b.vx - b.w * by - a.vx + a.w * ay) * nx + (b.vy + b.w * bx - a.vy - a.w * ax) * ny;
      p.hard = vn < -40; p.was = p.jn; p.want = e && vn < -70 ? -e * vn : p.sep > 0 ? -p.sep / DT : 0;
      const deep = -p.sep - SLOP; p.fix = deep > 0 ? Math.min(150, deep * 0.15 / DT) : p.sep > 0 ? -p.sep / DT : 0; p.jb = 0;
    }
  }
  /** Things that touch fall asleep together or not at all. */
  private rest(list: Contact[]) {
    const root = new Map<Body, Body>(), top = (b: Body): Body => { let r = b; while (root.get(r) && root.get(r) !== r) r = root.get(r)!; return r; };
    for (const c of list) if (c.a.im && c.b.im) { const p = top(c.a), q = top(c.b); if (p !== q) root.set(p, q); }
    const busy = new Set<Body>(); for (const b of this.bodies) if (b.im && !b.asleep && (b.still < STILL || b.rides)) busy.add(top(b));
    for (const b of this.bodies) if (b.im && !b.asleep && !busy.has(top(b))) { b.asleep = true; b.vx = b.vy = b.w = 0; }
  }
}
/** Mass from the area. Density 0 never moves. */
export function weigh(b: Body, density: number) {
  if (b.r) { b.m = density * PI * b.r * b.r; b.im = b.m ? 1 / b.m : 0; b.ii = b.m ? 2 / (b.m * b.r * b.r) : 0; }
  else { b.m = density * 4 * b.hw * b.hh; b.im = b.m ? 1 / b.m : 0; b.ii = b.m ? 3 / (b.m * (b.hw * b.hw + b.hh * b.hh)) : 0; }
}
/** After a change of shape while it moves: a wider thing turns more slowly, or it would gain energy from nothing. */
export function reshape(b: Body, density: number) { const was = b.ii; weigh(b, density); if (was) b.w = fine(b.w * (b.ii / was)); }
export function turn(b: Body) { b.c = cos(b.a); b.s = sin(b.a); }
const resting = (b: Body) => !b.im || b.asleep, abs = (v: number) => v < 0 ? -v : v;
export const reachX = (b: Body) => b.r || abs(b.c) * b.hw + abs(b.s) * b.hh, reachY = (b: Body) => b.r || abs(b.s) * b.hw + abs(b.c) * b.hh;

function push(c: Contact, p: Point, jn: number, jt: number) {
  const { a, b, nx, ny } = c, ix = nx * jn - ny * jt, iy = ny * jn + nx * jt;
  a.vx -= ix * a.im; a.vy -= iy * a.im; a.w -= ((p.x - a.x) * iy - (p.y - a.y) * ix) * a.ii;
  b.vx += ix * b.im; b.vy += iy * b.im; b.w += ((p.x - b.x) * iy - (p.y - b.y) * ix) * b.ii;
}
function solve(c: Contact) {
  const { a, b, nx, ny } = c;
  for (const p of c.pts) {
    const ax = p.x - a.x, ay = p.y - a.y, bx = p.x - b.x, by = p.y - b.y;
    let dx = b.vx - b.w * by - a.vx + a.w * ay, dy = b.vy + b.w * bx - a.vy - a.w * ax;
    const most = c.mu * p.jn, t = Math.max(-most, Math.min(most, p.jt - (dy * nx - dx * ny) * p.mt)); push(c, p, 0, t - p.jt); p.jt = t;
    dx = b.vx - b.w * by - a.vx + a.w * ay; dy = b.vy + b.w * bx - a.vy - a.w * ax;
    const n = Math.max(0, p.jn - (dx * nx + dy * ny - p.want) * p.mn); push(c, p, n - p.jn, 0); p.jn = n;
  }
}
/** Pushes overlapping things apart with a speed that is forgotten at once, so it adds no energy. */
function correct(c: Contact) {
  const { a, b, nx, ny } = c;
  for (const p of c.pts) {
    if (p.fix <= 0 && !p.jb) continue;
    const ax = p.x - a.x, ay = p.y - a.y, bx = p.x - b.x, by = p.y - b.y, v = (b.bx - b.bw * by - a.bx + a.bw * ay) * nx + (b.by + b.bw * bx - a.by - a.bw * ax) * ny;
    const j = Math.max(0, p.jb - (v - p.fix) * p.mn), d = j - p.jb, ix = nx * d, iy = ny * d; p.jb = j;
    a.bx -= ix * a.im; a.by -= iy * a.im; a.bw -= (ax * iy - ay * ix) * a.ii; b.bx += ix * b.im; b.by += iy * b.im; b.bw += (bx * iy - by * ix) * b.ii;
  }
}

const point = (x: number, y: number, sep: number, id: number): Point => ({ x, y, sep, id, jn: 0, jt: 0, mn: 0, mt: 0, want: 0, fix: 0, jb: 0, hard: false, was: 0 });
const made = (a: Body, b: Body, nx: number, ny: number, pts: Point[]): Contact => ({ a, b, nx, ny, mu: Math.sqrt(a.mu * b.mu), pts });
/** Where two things touch; the direction points from a to b. */
export function touch(a: Body, b: Body, m = MARGIN): Contact | null {
  if (a.r && b.r) {
    const dx = b.x - a.x, dy = b.y - a.y, d = Math.sqrt(dx * dx + dy * dy), sep = d - a.r - b.r; if (sep > m) return null;
    const nx = d > 1e-6 ? dx / d : 0, ny = d > 1e-6 ? dy / d : 1; return made(a, b, nx, ny, [point(a.x + nx * a.r, a.y + ny * a.r, sep, 1)]);
  }
  if (a.r) { const c = roundBox(b, a, m); return c && made(a, b, -c.nx, -c.ny, c.pts); }
  return b.r ? roundBox(a, b, m) : boxes(a, b, m);
}
function roundBox(a: Body, b: Body, m: number): Contact | null {
  const dx = b.x - a.x, dy = b.y - a.y, lx = a.c * dx + a.s * dy, ly = -a.s * dx + a.c * dy, px = Math.max(-a.hw, Math.min(a.hw, lx)), py = Math.max(-a.hh, Math.min(a.hh, ly));
  let nx: number, ny: number, sep: number;
  if (px === lx && py === ly) { // the middle is inside the box: out through the nearest side
    const ox = a.hw - abs(lx), oy = a.hh - abs(ly); if (ox < oy) { nx = lx < 0 ? -1 : 1; ny = 0; sep = -ox - b.r; } else { nx = 0; ny = ly < 0 ? -1 : 1; sep = -oy - b.r; }
  } else { const ex = lx - px, ey = ly - py, d = Math.sqrt(ex * ex + ey * ey); if (d - b.r > m) return null; nx = ex / d; ny = ey / d; sep = d - b.r; }
  const wx = a.c * nx - a.s * ny, wy = a.s * nx + a.c * ny;
  return made(a, b, wx, wy, [point(b.x - wx * b.r, b.y - wy * b.r, sep, 1)]);
}
type Corner = { x: number; y: number; id: number };
/** Keeps the part of a side that is on the near side of a line. */
function clip(p: Corner[], nx: number, ny: number, far: number, id: number): Corner[] {
  const d0 = p[0].x * nx + p[0].y * ny - far, d1 = p[1].x * nx + p[1].y * ny - far, out: Corner[] = [];
  if (d0 <= EVEN) out.push(p[0]); if (d1 <= EVEN) out.push(p[1]); // edges in line count as inside, whatever the last digit says
  if ((d0 > EVEN && d1 < -EVEN) || (d1 > EVEN && d0 < -EVEN)) { const t = d0 / (d0 - d1); const cut = { x: p[0].x + (p[1].x - p[0].x) * t, y: p[0].y + (p[1].y - p[0].y) * t, id }; if (d0 > 0) out.unshift(cut); else out.push(cut); }
  return out;
}
function boxes(a: Body, b: Body, m: number): Contact | null {
  const dx = b.x - a.x, dy = b.y - a.y, ax = a.c * dx + a.s * dy, ay = -a.s * dx + a.c * dy, bx = b.c * dx + b.s * dy, by = -b.s * dx + b.c * dy;
  const c = a.c * b.c + a.s * b.s, s = a.c * b.s - a.s * b.c, C = abs(c), S = abs(s); // the turn from a to b
  const gaps = [abs(ax) - a.hw - C * b.hw - S * b.hh, abs(ay) - a.hh - S * b.hw - C * b.hh, abs(bx) - b.hw - C * a.hw - S * a.hh, abs(by) - b.hh - S * a.hw - C * a.hh];
  let side = 0; if (gaps[0] > m || gaps[1] > m || gaps[2] > m || gaps[3] > m) return null;
  for (let i = 1; i < 4; i++) if (gaps[i] > gaps[side] + 0.15) side = i; // a clear winner only, so that the choice does not flicker
  const flip = side > 1, R = flip ? b : a, I = flip ? a : b, along = side % 2 === 0, near = flip ? (along ? -bx : -by) : (along ? ax : ay), sign = near < 0 ? -1 : 1;
  const nx = (along ? R.c : -R.s) * sign, ny = (along ? R.s : R.c) * sign, tx = -ny, ty = nx, far = nx * R.x + ny * R.y + (along ? R.hw : R.hh), half = along ? R.hh : R.hw, mid = tx * R.x + ty * R.y;
  // The side of the other box that faces this one most.
  const lx = -(I.c * nx + I.s * ny), ly = -(-I.s * nx + I.c * ny); let p: Corner[];
  const at = (u: number, v: number, id: number): Corner => ({ x: I.x + I.c * u - I.s * v, y: I.y + I.s * u + I.c * v, id });
  if (abs(lx) > abs(ly)) { const k = lx > 0 ? 1 : -1; p = [at(k * I.hw, -I.hh, k > 0 ? 1 : 2), at(k * I.hw, I.hh, k > 0 ? 3 : 4)]; } else { const k = ly > 0 ? 1 : -1; p = [at(-I.hw, k * I.hh, k > 0 ? 4 : 2), at(I.hw, k * I.hh, k > 0 ? 3 : 1)]; }
  p = clip(p, tx, ty, mid + half, 5); if (p.length < 2) return null; p = clip(p, -tx, -ty, half - mid, 6); if (p.length < 2) return null;
  const pts: Point[] = [], face = (side * 2 + (sign > 0 ? 1 : 0)) * 8;
  for (const q of p) { const sep = q.x * nx + q.y * ny - far; if (sep <= m) pts.push(point(q.x - nx * sep, q.y - ny * sep, sep, face + q.id)); }
  return pts.length ? made(a, b, flip ? -nx : nx, flip ? -ny : ny, pts) : null;
}
