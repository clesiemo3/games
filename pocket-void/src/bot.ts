// The automatic player. It steers the hole just as a finger would, and only knows what a player can see.
// The tests use it to prove every stage can be won, and the title screen uses it to play quietly by itself.
import { SQUARE, type Run } from './game.ts';
import { isLong } from './kinds.ts';
import type { Body } from './physics.ts';
import { len, random } from './random.ts';

const CELL = 0.5, SIDES = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]];
export class Bot {
  run: Run; sx = 0; sz = 0; target: Body | null = null;
  private wait = 0; private since = 0; private shun = new Map<Body, number>(); private path: [number, number][] = [];
  private cols: number; private rows: number; private pace: number; private patience = 3.5;
  private prev: Int32Array; private walls: Uint8Array; private wallsFor = -1;
  /** squint below 1: notices less of what is on screen, as people do while they steer. */
  constructor(run: Run, pace = 0.9, squint = 1) {
    run.squint = squint;
    this.run = run; this.pace = pace;
    this.cols = Math.ceil(run.stage.w / CELL); this.rows = Math.ceil(run.stage.d / CELL); this.prev = new Int32Array(this.cols * this.rows); this.walls = new Uint8Array(this.cols * this.rows);
  }
  step() {
    const { run } = this, now = run.clock;
    if (run.clock >= this.wait) { this.wait = now + 0.2; this.think(now); }
    this.run.step(this.sx, this.sz);
  }
  /** On a big map it knows only what has been on screen, or where the arrow points. */
  private knows(b: Body) { return !this.run.stage.search || this.run.spotted.has(b) || b === this.helped; }
  private helped: Body | null = null; private mustGrow = false;
  private worth(b: Body) {
    const { run } = this, k = b.kind;
    if (k.size > run.hole.size || b.gone || b.falling || b.bomb) return 0;
    if (b.y - b.up > 0.4) return 0;
    if (!this.knows(b)) return 0;
    return (run.wanted(b) ? 5 : 0) + (this.mustGrow ? Math.min(6, k.xp) : 0) + (k.id === 'clock' && !run.relaxed ? 5 : 0) + (k.id === 'magnet' ? 4 : 0);
  }
  private think(now: number) {
    const { run } = this, h = run.hole, bodies = run.world.bodies;
    const blocked = this.danger(), sizeNow = h.size;
    this.helped = run.aid;
    this.mustGrow = sizeNow < run.most && bodies.some(o => !o.gone && run.wanted(o) && o.kind.size > sizeNow) || run.open.some(o => !o);
    const t = this.target;
    if (t && (t.gone || t.falling || !this.worth(t))) this.target = null;
    else if (t && now - this.since > this.patience) { this.shun.set(t, now + 5); this.target = null; }
    if (!this.target || now - this.since > 0.8) {
      const ranked = bodies.map(b => {
        if ((this.shun.get(b) ?? 0) > now) return { b, v: 0 };
        let v = this.worth(b); if (!v) return { b, v };
        for (const o of bodies) if (o !== b && Math.abs(o.x - b.x) < h.r + 0.6 && Math.abs(o.z - b.z) < h.r + 0.6) v += this.worth(o) * 0.35;
        return { b, v: v / (len(b.x - h.x, b.z - h.z) + 1.5) * (b === this.target ? 1.3 : 1) };
      }).filter(o => o.v > 0).sort((a, b) => b.v - a.v).slice(0, 8);
      for (const { b } of ranked) {
        const p = this.route(b, blocked);
        if (p) { if (b !== this.target) { this.since = now; this.patience = 3 + p.length * CELL * 1.6 / (run.speed * this.pace); } this.target = b; this.path = p; break; }
        this.shun.set(b, now + 1.5);
      }
    } else { const p = this.route(this.target, blocked); if (p) this.path = p; else { this.shun.set(this.target, now + 1.5); this.target = null; } }
    if (run.stage.search && (!this.target || !run.wanted(this.target) && !this.mustGrow)) { const p = this.explore(blocked); if (p) { this.target = null; this.path = p; } }
    // Head for the furthest point of the path that can be reached in a straight line.
    let gx = 0, gz = 0;
    const from = this.cell(h.x, h.z);
    if (blocked[from] >= 2) { // too close to a bomb: back off first
      for (const b of bodies) if (b.bomb && !b.gone) { const dx = h.x - b.x, dz = h.z - b.z, d = len(dx, dz) || 1; if (d < h.r + 2) { gx += dx / d / d; gz += dz / d / d; } }
    } else if ((this.target || run.stage.search) && this.path.length) {
      let aim = this.path[0];
      for (const p of this.path) if (this.clear(h.x, h.z, p[0], p[1], blocked)) aim = p;
      gx = aim[0] - h.x; gz = aim[1] - h.z;
    }
    const d = len(gx, gz), slow = Math.min(1, d / 0.35);
    this.sx = d > 0.02 ? gx / d * this.pace * slow : 0; this.sz = d > 0.02 ? gz / d * this.pace * slow : 0;
  }
  /** The way to the nearest ground that has not been on screen yet. */
  private explore(g: Uint8Array): [number, number][] | null {
    const { run, cols, rows } = this, start = this.cell(run.hole.x, run.hole.z), prev = this.prev.fill(-1), queue = [start]; prev[start] = start;
    for (let q = 0; q < queue.length; q++) {
      const i = queue[q], c = i % cols, r = (i - c) / cols, at = Math.floor((r + 0.5) * CELL / SQUARE) * run.cols + Math.floor((c + 0.5) * CELL / SQUARE);
      if (!run.seen[at]) { const path: [number, number][] = []; for (let j = i; j !== start; j = prev[j]) path.unshift(this.centre(j)); return path; }
      for (const [dc, dr] of SIDES) { const c2 = c + dc, r2 = r + dr, j = r2 * cols + c2; if (c2 < 0 || r2 < 0 || c2 >= cols || r2 >= rows || prev[j] >= 0 || g[j]) continue; prev[j] = i; queue.push(j); }
    }
    return null;
  }
  private cell(x: number, z: number) {
    const c = Math.max(0, Math.min(this.cols - 1, Math.floor((x + this.run.stage.w / 2) / CELL))), r = Math.max(0, Math.min(this.rows - 1, Math.floor((z + this.run.stage.d / 2) / CELL)));
    return r * this.cols + c;
  }
  private centre(i: number): [number, number] { return [(i % this.cols + 0.5) * CELL - this.run.stage.w / 2, (Math.floor(i / this.cols) + 0.5) * CELL - this.run.stage.d / 2]; }
  /** 0 free, 1 wall, 2 bomb, for each square the middle of the hole could be in. */
  private danger() {
    const { run } = this, g = new Uint8Array(this.cols * this.rows), h = run.hole, body = Math.min(h.r, 1.6);
    const bombs: [number, number, number][] = [];
    for (const b of run.world.bodies) if (b.bomb && !b.gone && !b.falling) {
      const keep = h.r + 0.2;
      bombs.push([b.x, b.z, keep]);
      if (b.path) for (const s of [0.25, 0.5, 0.75]) bombs.push([b.x + b.vx * s, b.z + b.vz * s, keep]);
    }
    // Walls change only as the hole grows or a gate opens, so they are kept.
    const now = body * 1000 + run.world.walls.length;
    if (now !== this.wallsFor) { this.wallsFor = now; for (let i = 0; i < g.length; i++) { const [x, z] = this.centre(i); this.walls[i] = run.world.walls.some(w => len(x - Math.max(w.x0, Math.min(w.x1, x)), z - Math.max(w.z0, Math.min(w.z1, z))) < body) ? 1 : 0; } }
    g.set(this.walls);
    for (const [bx, bz, k] of bombs) {
      const c0 = Math.max(0, Math.floor((bx - k + run.stage.w / 2) / CELL)), c1 = Math.min(this.cols - 1, Math.floor((bx + k + run.stage.w / 2) / CELL)), r0 = Math.max(0, Math.floor((bz - k + run.stage.d / 2) / CELL)), r1 = Math.min(this.rows - 1, Math.floor((bz + k + run.stage.d / 2) / CELL));
      for (let r = r0; r <= r1; r++) for (let c = c0; c <= c1; c++) { const i = r * this.cols + c, [x, z] = this.centre(i); if (!g[i] && (x - bx) ** 2 + (z - bz) ** 2 < k * k) g[i] = 2; }
    }
    return g;
  }
  private clear(x0: number, z0: number, x1: number, z1: number, g: Uint8Array) {
    const n = Math.ceil(len(x1 - x0, z1 - z0) / 0.25);
    for (let i = 1; i <= n; i++) if (g[this.cell(x0 + (x1 - x0) * i / n, z0 + (z1 - z0) * i / n)]) return false;
    return true;
  }
  /** Shortest way to where the thing can be swallowed from. */
  private route(b: Body, g: Uint8Array) { return this.way(b, g, 0.45) ?? (this.run.stage.search ? this.way(b, g, 0.75) : null); } // beside a wall, the rim has to do
  private way(b: Body, g: Uint8Array, reach: number): [number, number][] | null {
    const h = this.run.hole, { cols, rows } = this;
    let tx = b.x, tz = b.z, close = Math.max(0.3, h.r * reach);
    if (b.path) { const s = Math.min(1.2, len(b.x - h.x, b.z - h.z) / this.run.speed); tx += b.vx * s; tz += b.vz * s; }
    if (isLong(b.kind) && b.kind.w > h.r * 2) { // go for the nearer end
      const ax = b.m[0] * b.hx * 0.5, az = b.m[6] * b.hx * 0.5, s = len(b.x + ax - h.x, b.z + az - h.z) < len(b.x - ax - h.x, b.z - az - h.z) ? 1 : -1;
      tx += ax * s; tz += az * s; close = 0.25;
    }
    if (len(tx - h.x, tz - h.z) < CELL * 1.5 && !g[this.cell(tx, tz)]) return [[tx, tz]];
    const start = this.cell(h.x, h.z), prev = this.prev.fill(-1), queue = [start]; prev[start] = start;
    for (let q = 0; q < queue.length; q++) {
      const i = queue[q], [x, z] = this.centre(i);
      if (len(x - tx, z - tz) < close) {
        const path: [number, number][] = g[this.cell(tx, tz)] ? [] : [[tx, tz]];
        for (let j = i; j !== start; j = prev[j]) path.unshift(this.centre(j));
        return path.length ? path : [[x, z]];
      }
      const c = i % cols, r = (i - c) / cols;
      for (const [dc, dr] of SIDES) {
        const c2 = c + dc, r2 = r + dr, j = r2 * cols + c2;
        if (c2 < 0 || r2 < 0 || c2 >= cols || r2 >= rows || prev[j] >= 0 || g[j] && !(g[i] === 2 && g[j] === 2)) continue;
        prev[j] = i; queue.push(j);
      }
    }
    return null;
  }
}

/** Wanders about without looking: heads for one random place after another. */
export class Wanderer {
  run: Run; private rnd: () => number; private x = 0; private z = 0; private until = 0;
  constructor(run: Run, seed: number) { this.run = run; this.rnd = random(seed); }
  step() {
    const { run } = this, h = run.hole;
    if (run.clock >= this.until || len(this.x - h.x, this.z - h.z) < 0.4) { this.x = (this.rnd() - 0.5) * run.stage.w; this.z = (this.rnd() - 0.5) * run.stage.d; this.until = run.clock + 4; }
    const dx = this.x - h.x, dz = this.z - h.z, d = len(dx, dz) || 1;
    run.step(dx / d, dz / d);
  }
}
/** Mows the whole floor in strips, bombs and all: careful about ground, careless about everything else. */
export class Mower {
  run: Run; private leg = 0;
  constructor(run: Run) { this.run = run; }
  step() {
    const { run } = this, h = run.hole, { w, d } = run.stage, gap = 1.8, lines = Math.floor(d / gap);
    const n = this.leg % (lines * 2), up = Math.floor(this.leg / (lines * 2)) % 2, line = Math.floor(n / 2), z0 = d / 2 - 0.7 - line * gap, z = up ? -z0 : z0, side = (line % 2 ? -1 : 1) * (n % 2 ? 1 : -1), x = side * (w / 2 - 0.8);
    const dx = x - h.x, dz = z - h.z, l = len(dx, dz) || 1;
    if (l < 0.4 || (this.stuck += len(h.vx, h.vz) < 0.6 && run.stun <= 0 ? 1 : -this.stuck) > 60) { this.leg++; this.stuck = 0; }
    run.step(dx / l, dz / l);
  }
  private stuck = 0;
}
