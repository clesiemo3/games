// Tools for arranging a stage. A stage is a plain list of things and places, so it can be checked without drawing it.
import { KINDS } from './kinds.ts';
import type { Point, Rect } from './physics.ts';
import { len, random } from './random.ts';

export type Put = { id: string; x: number; z: number; y: number; yaw: number; path?: Point[]; speed?: number; holds?: string }; // holds: what comes out when it is swallowed
export type Gate = Rect & { size: number };
export type Current = Rect & { fx: number; fz: number };
export type Puddle = { x: number; z: number; r: number };
export type ThemeId = 'picnic' | 'toys' | 'kitchen' | 'harbour' | 'market' | 'garden' | 'lost' | 'snow';
export type Floor = { look: 'water' | 'soil' | 'sand' | 'stone' | 'rug' | 'snow' | 'grass'; x: number; z: number; w: number; d: number; round: boolean };
export type Zone = { name: string; x: number; z: number; w: number; d: number };
export type Stage = {
  id: string; theme: ThemeId; name: string; tip: string; w: number; d: number; time: number;
  need: Record<string, number>; puts: Put[]; walls: Rect[]; gates: Gate[]; puddles: Puddle[]; currents: Current[]; startX: number; startZ: number;
  /** Only in later stages. search: a big map to look round. most: the hole grows no further. dim: how far one can see, from the rim. */
  search?: boolean; most?: number; dim?: number; ice?: Puddle[]; floors?: Floor[]; zones?: Zone[];
};

const FEET: Record<string, number> = Object.fromEntries(Object.values(KINDS).map(k => [k.id, k.shape === 'box' ? len(k.w, k.d) / 2 : k.w / 2]));
const foot = (id: string) => FEET[id];

export class Layout {
  puts: Put[] = []; walls: Rect[] = []; gates: Gate[] = []; puddles: Puddle[] = []; currents: Current[] = []; ice: Puddle[] = []; floors: Floor[] = [];
  rnd: () => number; w: number; d: number; startX = 0; startZ: number;
  constructor(w: number, d: number, seed: number) { this.w = w; this.d = d; this.rnd = random(seed); this.startZ = d / 2 - 2.2; }
  at(id: string, x: number, z: number, y = 0, yaw = 0) { this.puts.push({ id, x, z, y, yaw }); return this; }
  /** Things in a straight line, from one point to another. */
  row(id: string, x0: number, z0: number, x1: number, z1: number, n: number, yaw = 0) {
    for (let i = 0; i < n; i++) { const t = n === 1 ? 0 : i / (n - 1); this.at(id, x0 + (x1 - x0) * t, z0 + (z1 - z0) * t, 0, yaw); }
    return this;
  }
  ring(id: string, x: number, z: number, r: number, n: number, from = 0, to = Math.PI * 2, face = false) {
    const full = to - from > 6.2;
    for (let i = 0; i < n; i++) { const t = from + (to - from) * (full ? i / n : n === 1 ? 0 : i / (n - 1)); this.at(id, x + Math.cos(t) * r, z + Math.sin(t) * r, 0, face ? -t : 0); }
    return this;
  }
  block(id: string, x: number, z: number, cols: number, rows: number, gap: number, yaw = 0) {
    for (let i = 0; i < cols; i++) for (let j = 0; j < rows; j++) this.at(id, x + (i - (cols - 1) / 2) * gap, z + (j - (rows - 1) / 2) * gap, 0, yaw);
    return this;
  }
  /** One on top of another, from the bottom up. */
  stack(ids: string[], x: number, z: number) {
    let y = 0;
    for (const id of ids) { this.at(id, x, z, y, (this.rnd() - 0.5) * 0.3); y += KINDS[id].h + 0.002; }
    return this;
  }
  /** A stepped heap: 3 by 3, then 2 by 2, then 1. */
  heap(id: string, x: number, z: number, base = 3) {
    const k = KINDS[id], gap = Math.max(k.w, k.d) * 1.04;
    for (let n = base, y = 0; n > 0; n--, y += k.h + 0.002)
      for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) this.at(id, x + (i - (n - 1) / 2) * gap, z + (j - (n - 1) / 2) * gap, y);
    return this;
  }
  wall(x0: number, z0: number, x1: number, z1: number) { this.walls.push({ x0, z0, x1, z1 }); return this; }
  gate(size: number, x0: number, z0: number, x1: number, z1: number) { this.gates.push({ x0, z0, x1, z1, size }); return this; }
  puddle(x: number, z: number, r: number) { this.puddles.push({ x, z, r }); return this; }
  slippery(x: number, z: number, r: number) { this.ice.push({ x, z, r }); return this; }
  floor(look: Floor['look'], x: number, z: number, w: number, d: number, round = false) { this.floors.push({ look, x, z, w, d, round }); return this; }
  /** Something with something else hidden inside. */
  cover(id: string, holds: string, x: number, z: number, yaw = 0) { this.puts.push({ id, x, z, y: 0, yaw, holds }); return this; }
  current(x0: number, z0: number, x1: number, z1: number, fx: number, fz: number) { this.currents.push({ x0, z0, x1, z1, fx, fz }); return this; }
  /** Something that walks round and round a loop. Several share the loop, evenly spaced. */
  walk(id: string, path: Point[], speed: number, n = 1) {
    // There and back is really a thin loop, so two on the same line never walk through each other.
    if (path.length === 2) { const [[ax, az], [bx, bz]] = path, l = len(bx - ax, bz - az), ox = (bz - az) / l * 0.65, oz = -(bx - ax) / l * 0.65; path = [[ax - ox, az - oz], [bx - ox, bz - oz], [bx + ox, bz + oz], [ax + ox, az + oz]]; }
    const legs = path.map((p, i) => { const q = path[(i + 1) % path.length]; return len(q[0] - p[0], q[1] - p[1]); }), all = legs.reduce((a, b) => a + b);
    for (let i = 0; i < n; i++) {
      let go = all * i / n, leg = 0;
      while (go > legs[leg]) go -= legs[leg++];
      const p = path[leg], q = path[(leg + 1) % path.length], t = go / legs[leg];
      this.puts.push({ id, x: p[0] + (q[0] - p[0]) * t, z: p[1] + (q[1] - p[1]) * t, y: 0, yaw: Math.atan2(q[0] - p[0], q[1] - p[1]), path: [...path.slice(leg + 1), ...path.slice(0, leg + 1)], speed });
    }
    return this;
  }
  circle(x: number, z: number, r: number, turn = 1): Point[] { return Array.from({ length: 20 }, (_, i) => [x + Math.cos(i * Math.PI / 10 * turn) * r, z + Math.sin(i * Math.PI / 10 * turn) * r]); }

  /** A thing's footprint as circles: one for most, several along the length for long ones. */
  private known = new WeakMap<Put, [number, number, number][]>();
  private roundsOf(p: Put) { let r = this.known.get(p); if (!r) this.known.set(p, r = this.rounds(p.id, p.x, p.z, p.yaw)); return r; }
  private rounds(id: string, x: number, z: number, yaw: number): [number, number, number][] {
    const k = KINDS[id];
    if (k.shape !== 'box' || k.w < k.d * 1.7) return [[x, z, foot(id)]];
    const r = k.d * 0.62, n = Math.ceil(k.w / k.d) + 1, half = k.w / 2 - r * 0.7, c = Math.cos(yaw), s = -Math.sin(yaw);
    return Array.from({ length: n }, (_, i) => { const t = (i / (n - 1) * 2 - 1) * half; return [x + c * t, z + s * t, r]; });
  }
  free(id: string, x: number, z: number, gap = 0.12, yaw = 0) {
    const k = KINDS[id];
    if (k.shape !== 'box' || k.w < k.d * 1.7) return this.spot(id, x, z, foot(id), x, z, gap);
    if (!this.spot(id, x, z, k.d * 0.62, x, z, gap)) return false;
    for (const [ax, az, f] of this.rounds(id, x, z, yaw)) if (!this.spot(id, ax, az, f, x, z, gap)) return false;
    return true;
  }
  /** Is there room for one circle of a thing whose middle is at mx, mz? Runs many thousands of times, so it makes no new objects. */
  private spot(id: string, x: number, z: number, f: number, mx: number, mz: number, gap: number) {
    if (Math.abs(x) > this.w / 2 - f - 0.1 || Math.abs(z) > this.d / 2 - f - 0.1) return false;
    if (len(x - this.startX, z - this.startZ) < f + (id === 'bomb' ? 4 : 1.3)) return false;
    for (let g = 0; g < 2; g++) { const list = g ? this.gates : this.walls; for (let i = 0; i < list.length; i++) { const r = list[i]; if (x > r.x0 - f - 0.1 && x < r.x1 + f + 0.1 && z > r.z0 - f - 0.1 && z < r.z1 + f + 0.1) return false; } }
    const own = foot(id);
    for (let n = 0; n < this.puts.length; n++) {
      const p = this.puts[n], space = id === 'bomb' || p.id === 'bomb' ? Math.max(gap, 0.9) : gap, theirs = foot(p.id);
      if (!p.path) {
        if (len(p.x - mx, p.z - mz) > own + theirs + space) continue;
        const rounds = this.roundsOf(p);
        for (let i = 0; i < rounds.length; i++) { const o = rounds[i]; if (len(x - o[0], z - o[1]) < f + o[2] + space) return false; }
      } else for (let i = 0; i < p.path.length; i++) {
        const a = p.path[i], b = p.path[(i + 1) % p.path.length], dx = b[0] - a[0], dz = b[1] - a[1], l = dx * dx + dz * dz;
        const t = l ? Math.max(0, Math.min(1, ((x - a[0]) * dx + (z - a[1]) * dz) / l)) : 0;
        if (len(a[0] + dx * t - x, a[1] + dz * t - z) < f + theirs + space) return false;
      }
    }
    return true;
  }
  /** Spreads things over an area wherever there is room. */
  strew(id: string, n: number, x0 = -this.w / 2, z0 = -this.d / 2, x1 = this.w / 2, z1 = this.d / 2, gap = 0.12) {
    for (let i = 0, tries = 0; i < n && tries < n * 60; tries++) {
      const x = x0 + (x1 - x0) * this.rnd(), z = z0 + (z1 - z0) * this.rnd();
      const yaw = KINDS[id].shape === 'box' ? this.rnd() * 6.28 : 0;
      if (this.free(id, x, z, gap, yaw)) { this.at(id, x, z, 0, yaw); i++; }
    }
    return this;
  }
  /** Little groups of the same thing, set down close together wherever there is room. */
  patches(id: string, groups: number, each: number, x0 = -this.w / 2, z0 = -this.d / 2, x1 = this.w / 2, z1 = this.d / 2) {
    const k = KINDS[id], long = k.shape === 'box' && k.w > k.d * 1.7, step = (long ? k.d * 1.35 : foot(id) * 2) + 0.16;
    for (let g = 0, tries = 0; g < groups && tries < 400; tries++) {
      const x = x0 + (x1 - x0) * this.rnd(), z = z0 + (z1 - z0) * this.rnd(), turn = this.rnd() * 6.28;
      if (!this.free(id, x, z, 0.05, k.shape === 'box' ? turn : 0)) continue;
      const spots: Point[] = [[x, z]];
      if (long) for (let i = 1; i < each; i++) spots.push([x + Math.sin(turn) * step * i, z + Math.cos(turn) * step * i]);
      else for (let i = 1, r = step; i < each; r += step) { const n = Math.min(each - i, Math.floor(6.28 * r / step)); for (let j = 0; j < n; j++, i++) { const t = turn + j * step / r; spots.push([x + Math.cos(t) * r, z + Math.sin(t) * r]); } }
      const ok = spots.filter(([a, b]) => this.free(id, a, b, 0.05, k.shape === 'box' ? turn : 0));
      if (ok.length < each * 0.8) continue;
      for (const [a, b] of ok) this.at(id, a, b, 0, KINDS[id].shape === 'box' ? turn : 0);
      g++;
    }
    return this;
  }
}
