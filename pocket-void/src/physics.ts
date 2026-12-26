// A small rigid body world made for one job: things resting on the ground, tipping over the edge of a moving hole, and falling in.
// No drawing here. Fixed steps of 1/120 s, so the same input always gives the same result.
import { len } from './random.ts';
import { KINDS, isLong, type Kind } from './kinds.ts';

export const DT = 1 / 120;
const GRAVITY = 24, ITERATIONS = 7, SLOP = 0.008, FRICTION = 0.55;

export type Point = [number, number];
export type Rect = { x0: number; z0: number; x1: number; z1: number };
export type Hole = { x: number; z: number; vx: number; vz: number; r: number; size: number; pull: number };

const POINTS = new Map<string, number[]>();
export class Body {
  kind: Kind;
  hx: number; hy: number; hz: number;
  /** Radius of the circle around its footprint, and of the ball around all of it. */
  foot: number; round: number; low: number; long: boolean;
  holds: Body | null = null; // hidden inside until this is swallowed
  x = 0; y = 0; z = 0; ox = 0; oy = 0; oz = 0; // o = where it was one step ago, for smooth drawing
  qx = 0; qy = 0; qz = 0; qw = 1;
  vx = 0; vy = 0; vz = 0; wx = 0; wy = 0; wz = 0;
  m = [1, 0, 0, 0, 1, 0, 0, 0, 1]; // rotation, by rows
  im: number; ix: number; iy: number; iz: number;
  awake = false; still = 0; over = 0; falling = false; gone = false;
  path: Point[] | null = null; leg = 0; speed = 0;
  pts: number[]; // the same list for every thing of a kind: thousands of small arrays piled up in Safari
  constructor(kind: Kind) {
    this.kind = kind;
    this.hx = kind.w / 2; this.hy = kind.h / 2; this.hz = kind.d / 2;
    const box = kind.shape === 'box', mass = kind.w * kind.h * kind.d * (box ? 1 : 0.75) + 0.05;
    this.foot = box ? len(this.hx, this.hz) : this.hx;
    this.round = kind.shape === 'ball' ? this.hx : len(this.foot, this.hy);
    this.low = Math.min(this.hx, this.hy, this.hz);
    this.long = isLong(kind);
    this.im = 1 / mass;
    const { hx, hy, hz } = this;
    if (kind.shape === 'ball') this.ix = this.iy = this.iz = 1 / (0.4 * mass * hx * hx);
    else if (box) { this.ix = 3 / (mass * (hy * hy + hz * hz)); this.iy = 3 / (mass * (hx * hx + hz * hz)); this.iz = 3 / (mass * (hx * hx + hy * hy)); }
    else { this.ix = this.iz = 1 / (mass * (hx * hx / 4 + hy * hy / 3)); this.iy = 2 / (mass * hx * hx); }
    const known = POINTS.get(kind.id), p: number[] = known ?? [];
    if (!known) {
    if (box) for (const a of [-0.95, 0.95]) for (const b of [-1, 1]) for (const c of [-0.95, 0.95]) p.push(a * hx, b * hy, c * hz);
    else if (kind.shape === 'can') for (const b of [-1, 1]) for (let i = 0; i < 8; i++) { const t = (i + 0.5) * Math.PI / 4; p.push(Math.cos(t) * hx * 0.95, b * hy, Math.sin(t) * hx * 0.95); }
    POINTS.set(kind.id, p); }
    this.pts = p;
  }
  get bomb() { return this.kind.id === 'bomb'; }
  turn(yaw: number) { this.qy = Math.sin(yaw / 2); this.qw = Math.cos(yaw / 2); this.spin(); }
  /** Works the rotation table out again from the quaternion. */
  spin() {
    const { qx: x, qy: y, qz: z, qw: w, m } = this;
    m[0] = 1 - 2 * (y * y + z * z); m[1] = 2 * (x * y - z * w); m[2] = 2 * (x * z + y * w);
    m[3] = 2 * (x * y + z * w); m[4] = 1 - 2 * (x * x + z * z); m[5] = 2 * (y * z - x * w);
    m[6] = 2 * (x * z - y * w); m[7] = 2 * (y * z + x * w); m[8] = 1 - 2 * (x * x + y * y);
  }
  /** Half its height as it lies now. */
  get up() {
    if (this.kind.shape === 'ball') return this.hx;
    const m = this.m; return Math.abs(m[3]) * this.hx + Math.abs(m[4]) * this.hy + Math.abs(m[5]) * this.hz;
  }
}

class Contact {
  a!: Body; b: Body | null = null;
  rx = 0; ry = 0; rz = 0; sx = 0; sy = 0; sz = 0; // from each centre to the touching point
  nx = 0; ny = 0; nz = 0; tx = 0; ty = 0; tz = 0; ux = 0; uy = 0; uz = 0;
  gx = 0; gz = 0; // speed of the thing touched, when it is the edge of the hole
  bias = 0; mn = 0; mt = 0; mu = 0; jn = 0; jt = 0; ju = 0;
}

export class World {
  bodies: Body[] = [];
  walls: Rect[] = [];
  hw: number; hd: number;
  private pool: Contact[] = []; private n = 0;
  /** Hardest landing since last asked, for sound. */
  thud = 0;
  /** On a big map only what is near the hole, or moving, is looked at. */
  big = false; private live: Body[] = []; private look = 0;
  constructor(width: number, depth: number) { this.hw = width / 2; this.hd = depth / 2; }

  add(id: string, x: number, z: number, base = 0, yaw = 0) {
    const b = new Body(KINDS[id]);
    b.x = b.ox = x; b.z = b.oz = z; b.y = b.oy = base + b.hy;
    if (yaw) b.turn(yaw);
    this.bodies.push(b);
    return b;
  }

  /** Wakes a body and whatever stands on it. */
  wake(b: Body) {
    if (b.awake || b.gone) return;
    b.awake = true; b.still = 0;
    const up = b.up;
    for (const o of this.around) if (!o.awake && !o.gone && !o.path && o.y > b.y) {
      const dx = o.x - b.x, dz = o.z - b.z, reach = o.foot + b.foot;
      if (o.y - b.y < up + o.up + 0.12 && dx * dx + dz * dz < reach * reach) this.wake(o);
    }
  }

  private get around() { return this.big && this.live.length ? this.live : this.bodies; }
  private gather(hole: Hole) {
    if (this.look-- > 0) return;
    this.look = 11; const far = (hole.r + 11) ** 2; this.live = this.bodies.filter(b => !b.gone && (b.awake || b.falling || b.path || (b.x - hole.x) ** 2 + (b.z - hole.z) ** 2 < far));
  }
  /** Sets something hidden down beside the hole, wherever there is room. It drops from a little way up, so it is seen. */
  reveal(b: Body, hole: Hole) {
    const r = hole.r + b.foot + 0.4, turn = Math.atan2(-hole.z, -hole.x); let x = hole.x, z = hole.z;
    for (let i = 0; i < 16; i++) {
      const t = turn + Math.ceil(i / 2) * (i % 2 ? 1 : -1) * 0.39, a = hole.x + Math.cos(t) * r, c = hole.z + Math.sin(t) * r;
      if (Math.abs(a) > this.hw - b.foot - 0.2 || Math.abs(c) > this.hd - b.foot - 0.2) continue;
      if (this.walls.some(w => a > w.x0 - b.foot && a < w.x1 + b.foot && c > w.z0 - b.foot && c < w.z1 + b.foot)) continue;
      if (this.bodies.some(o => !o.gone && o !== b && (o.x - a) ** 2 + (o.z - c) ** 2 < (o.foot + b.foot) ** 2)) continue;
      x = a; z = c; break;
    }
    b.x = b.ox = x; b.z = b.oz = z; b.y = b.oy = b.hy + 1.1; b.gone = false; b.awake = true; b.still = 0; this.look = 0;
  }
  step(hole: Hole, swallowed: (b: Body) => void) {
    this.n = 0;
    if (this.big) this.gather(hole);
    const R = hole.r, bodies = this.around;
    for (const b of bodies) {
      if (b.gone) continue;
      b.ox = b.x; b.oy = b.y; b.oz = b.z;
      if (b.falling) { this.fall(b, hole, swallowed); continue; }
      const dx = hole.x - b.x, dz = hole.z - b.z, d2 = dx * dx + dz * dz, fits = b.kind.size <= hole.size;
      if (b.path) {
        this.walk(b);
        if (fits && d2 < R * R * 0.72) { b.path = null; this.wake(b); }
        continue;
      }
      const reach = R + b.round, near = d2 < reach * reach;
      let touch = false;
      if (near) {
        const m = b.m, hy = -b.y, lx = m[0] * dx + m[3] * hy + m[6] * dz, ly = m[1] * dx + m[4] * hy + m[7] * dz, lz = m[2] * dx + m[5] * hy + m[8] * dz;
        let ex, ey, ez;
        if (b.kind.shape === 'ball') { ex = Math.max(0, Math.sqrt(d2) - b.hx * 0.3); ey = ez = 0; }
        else if (b.kind.shape === 'box') { ex = Math.max(0, Math.abs(lx) - b.hx); ey = Math.max(0, Math.abs(ly) - b.hy - 0.05); ez = Math.max(0, Math.abs(lz) - b.hz); }
        else { ex = Math.max(0, len(lx, lz) - b.hx); ey = Math.max(0, Math.abs(ly) - b.hy - 0.05); ez = 0; }
        touch = ex * ex + ey * ey + ez * ez < R * R && b.y - b.up < 0.1;
        if (touch && !b.awake) this.wake(b);
      }
      if (hole.pull > 0 && fits && !b.bomb && d2 < (R + hole.pull) ** 2 && d2 > 0.01) {
        this.wake(b);
        const d = Math.sqrt(d2); b.vx += dx / d * 34 * DT; b.vz += dz / d * 34 * DT; b.still = 0;
      }
      if (!b.awake) continue;
      b.vy -= GRAVITY * DT;
      if (touch) b.still = 0;
      // Over the middle but propped up by its corners: after a moment it gives way. Long things have to be tipped in from one end.
      if (fits && d2 < R * R * 0.8 && touch) { b.over += DT; if (b.over > (b.long ? 1.8 : 0.8)) b.falling = true; } else b.over = 0;
      if (fits && d2 < R * R * 0.92 && b.y < b.low * 0.5) b.falling = true;
      this.ground(b, hole, fits);
    }
    for (let i = 0; i < bodies.length; i++) {
      const a = bodies[i];
      if (!a.awake || a.gone || a.falling) continue;
      for (let j = 0; j < bodies.length; j++) {
        const b = bodies[j];
        if (i === j || b.gone || b.falling || (b.awake && j < i)) continue;
        const dx = a.x - b.x, dz = a.z - b.z, dy = a.y - b.y, r = a.round + b.round;
        if (dx * dx + dz * dz + dy * dy < r * r) this.pair(a, b);
      }
    }
    this.solve();
    for (const b of bodies) if (b.awake && !b.gone && !b.falling) this.move(b);
  }

  private walk(b: Body) {
    const [tx, tz] = b.path![b.leg], dx = tx - b.x, dz = tz - b.z, d = len(dx, dz), go = b.speed * DT;
    if (d <= go) { b.x = tx; b.z = tz; b.leg = (b.leg + 1) % b.path!.length; return; }
    b.vx = dx / d * b.speed; b.vz = dz / d * b.speed; b.x += b.vx * DT; b.z += b.vz * DT;
    // Turn to face the way it walks. Things are drawn facing +z.
    const want = Math.atan2(dx, dz), now = 2 * Math.atan2(b.qy, b.qw), off = Math.atan2(Math.sin(want - now), Math.cos(want - now));
    b.qx = b.qz = 0; b.turn(now + off * Math.min(1, DT * 9));
  }

  private fall(b: Body, h: Hole, swallowed: (b: Body) => void) {
    b.vy = Math.max(-26, b.vy - GRAVITY * 1.25 * DT);
    b.y += b.vy * DT;
    // Carried along with the hole, and gently kept inside its wall.
    b.x += h.vx * DT; b.z += h.vz * DT;
    const dx = b.x - h.x, dz = b.z - h.z, d = len(dx, dz), room = Math.max(0.02, h.r - b.foot * 0.85);
    if (d > room) { const k = Math.min(1, 14 * DT) * (d - room) / d; b.x -= dx * k; b.z -= dz * k; }
    b.vx *= 0.97; b.vz *= 0.97; b.x += (b.vx - h.vx) * DT * 0.2; b.z += (b.vz - h.vz) * DT * 0.2;
    this.rotate(b);
    if (b.y < -(1 + Math.min(b.up, 2.2))) { b.gone = true; b.awake = false; swallowed(b); }
  }

  private touchAt(a: Body, b: Body | null, x: number, y: number, z: number, nx: number, ny: number, nz: number, pen: number, gx = 0, gz = 0) {
    if (this.n === this.pool.length) this.pool.push(new Contact());
    const c = this.pool[this.n++];
    c.a = a; c.b = b && b.awake ? b : null; c.gx = gx; c.gz = gz;
    if (b?.path) { c.gx = b.vx; c.gz = b.vz; }
    c.rx = x - a.x; c.ry = y - a.y; c.rz = z - a.z;
    if (b) { c.sx = x - b.x; c.sy = y - b.y; c.sz = z - b.z; }
    c.nx = nx; c.ny = ny; c.nz = nz;
    // Two directions along the surface, for friction.
    if (Math.abs(ny) > 0.7) { const l = len(ny, nz) || 1; c.tx = 0; c.ty = nz / l; c.tz = -ny / l; }
    else { const l = len(nx, nz) || 1; c.tx = nz / l; c.ty = 0; c.tz = -nx / l; }
    c.ux = ny * c.tz - nz * c.ty; c.uy = nz * c.tx - nx * c.tz; c.uz = nx * c.ty - ny * c.tx;
    c.jn = c.jt = c.ju = 0;
    c.mn = 1 / this.mass(c, nx, ny, nz); c.mt = 1 / this.mass(c, c.tx, c.ty, c.tz); c.mu = 1 / this.mass(c, c.ux, c.uy, c.uz);
    const v = this.speed(c, nx, ny, nz);
    c.bias = Math.min(3, 0.18 / DT * Math.max(0, pen - SLOP));
    if (v < -2.2) { c.bias = Math.max(c.bias, -v * 0.18); if (-v > this.thud) this.thud = -v; }
    if (b && !b.awake && !b.path && v < -0.9) this.wake(b);
  }
  private mass(c: Contact, x: number, y: number, z: number) {
    return this.inv(c.a, c.ry * z - c.rz * y, c.rz * x - c.rx * z, c.rx * y - c.ry * x)
      + (c.b ? this.inv(c.b, c.sy * z - c.sz * y, c.sz * x - c.sx * z, c.sx * y - c.sy * x) : 0);
  }
  private inv(b: Body, x: number, y: number, z: number) {
    const m = b.m, p = m[0] * x + m[3] * y + m[6] * z, q = m[1] * x + m[4] * y + m[7] * z, r = m[2] * x + m[5] * y + m[8] * z;
    return b.im + p * p * b.ix + q * q * b.iy + r * r * b.iz;
  }
  private speed(c: Contact, x: number, y: number, z: number) {
    const a = c.a, b = c.b;
    let vx = a.vx + a.wy * c.rz - a.wz * c.ry - c.gx, vy = a.vy + a.wz * c.rx - a.wx * c.rz, vz = a.vz + a.wx * c.ry - a.wy * c.rx - c.gz;
    if (b) { vx -= b.vx + b.wy * c.sz - b.wz * c.sy; vy -= b.vy + b.wz * c.sx - b.wx * c.sz; vz -= b.vz + b.wx * c.sy - b.wy * c.sx; }
    return vx * x + vy * y + vz * z;
  }
  private push(b: Body, jx: number, jy: number, jz: number, rx: number, ry: number, rz: number) {
    b.vx += jx * b.im; b.vy += jy * b.im; b.vz += jz * b.im;
    const x = ry * jz - rz * jy, y = rz * jx - rx * jz, z = rx * jy - ry * jx, m = b.m;
    const p = (m[0] * x + m[3] * y + m[6] * z) * b.ix, q = (m[1] * x + m[4] * y + m[7] * z) * b.iy, r = (m[2] * x + m[5] * y + m[8] * z) * b.iz;
    b.wx += m[0] * p + m[1] * q + m[2] * r; b.wy += m[3] * p + m[4] * q + m[5] * r; b.wz += m[6] * p + m[7] * q + m[8] * r;
  }
  private both(c: Contact, j: number, x: number, y: number, z: number) {
    this.push(c.a, j * x, j * y, j * z, c.rx, c.ry, c.rz);
    if (c.b) this.push(c.b, -j * x, -j * y, -j * z, c.sx, c.sy, c.sz);
  }
  private solve() {
    for (let k = 0; k < ITERATIONS; k++) for (let i = 0; i < this.n; i++) {
      const c = this.pool[i];
      let j = (c.bias - this.speed(c, c.nx, c.ny, c.nz)) * c.mn;
      const old = c.jn; c.jn = Math.max(0, old + j); j = c.jn - old;
      if (j) this.both(c, j, c.nx, c.ny, c.nz);
      const most = c.jn * FRICTION;
      j = -this.speed(c, c.tx, c.ty, c.tz) * c.mt; let was = c.jt; c.jt = Math.max(-most, Math.min(most, was + j)); j = c.jt - was;
      if (j) this.both(c, j, c.tx, c.ty, c.tz);
      j = -this.speed(c, c.ux, c.uy, c.uz) * c.mu; was = c.ju; c.ju = Math.max(-most, Math.min(most, was + j)); j = c.ju - was;
      if (j) this.both(c, j, c.ux, c.uy, c.uz);
    }
  }

  /** The ground, the edge of the hole, and the wall just inside it. */
  private ground(b: Body, h: Hole, fits: boolean) {
    const R = h.r, cx = b.x - h.x, cz = b.z - h.z, d = len(cx, cz);
    // Too big to fall in: the ground under it dips a little, so it rocks as the hole passes below.
    const dip = fits ? 0 : Math.min(0.22, 0.09 * b.foot + 0.05) * Math.min(1, R / b.foot + 0.3);
    if (b.kind.shape === 'ball') {
      if (b.y > b.hx + 0.05) return;
      if (!fits) { const floor = d < R ? -dip * (1 - d * d / R / R) : 0; if (b.y - b.hx < floor) this.touchAt(b, null, b.x, floor, b.z, 0, 1, 0, floor - b.y + b.hx); return; }
      if (d >= R) { if (b.y < b.hx) this.touchAt(b, null, b.x, 0, b.z, 0, 1, 0, b.hx - b.y); return; }
      if (d < 0.01) return;
      const ex = cx / d * R, ez = cz / d * R, nx = cx - ex, nz = cz - ez, l = len(nx, b.y, nz);
      if (l < b.hx && l > 0.001) this.touchAt(b, null, h.x + ex, 0, h.z + ez, nx / l, b.y / l, nz / l, b.hx - l);
      return;
    }
    const m = b.m, p = b.pts;
    if (b.y - b.round > 0.05) return;
    for (let i = 0; i < p.length; i += 3) {
      const y = b.y + m[3] * p[i] + m[4] * p[i + 1] + m[5] * p[i + 2];
      if (y > 0.01) continue;
      const x = b.x + m[0] * p[i] + m[1] * p[i + 1] + m[2] * p[i + 2], z = b.z + m[6] * p[i] + m[7] * p[i + 1] + m[8] * p[i + 2];
      const ox = x - h.x, oz = z - h.z, o = len(ox, oz);
      if (o < R) {
        if (!fits) { const floor = -dip * (1 - o * o / R / R); if (y < floor) this.touchAt(b, null, x, floor, z, 0, 1, 0, floor - y); }
      } else if (fits && y < -0.25) this.touchAt(b, null, x, y, z, -ox / o, 0, -oz / o, Math.min(0.25, o - R), h.vx, h.vz);
      else this.touchAt(b, null, x, 0, z, 0, 1, 0, -y);
    }
    if (!fits || d > R + b.round) return;
    const box = b.kind.shape === 'box';
    for (let i = 0; i < 20; i++) {
      const t = i * Math.PI / 10, x = h.x + Math.cos(t) * R, z = h.z + Math.sin(t) * R, dx = x - b.x, dy = -b.y, dz = z - b.z;
      this.inside(b, box, dx, dy, dz, x, 0, z, null, h.vx, h.vz);
    }
  }

  /** If a point (given from b's centre) is inside b, push b off it. With `other`, push `other` off b instead. */
  private inside(b: Body, box: boolean, dx: number, dy: number, dz: number, x: number, y: number, z: number, other: Body | null, gx = 0, gz = 0) {
    const m = b.m, ly = m[1] * dx + m[4] * dy + m[7] * dz, py = b.hy - Math.abs(ly);
    if (py < -0.004) return;
    const lx = m[0] * dx + m[3] * dy + m[6] * dz, lz = m[2] * dx + m[5] * dy + m[8] * dz;
    let nx = 0, ny = 0, nz = 0, pen = py, side = false;
    if (box) {
      const px = b.hx - Math.abs(lx), pz = b.hz - Math.abs(lz);
      if (px < 0 || pz < 0) return;
      if (px < pen && px <= pz) { nx = Math.sign(lx); pen = px; side = true; } else if (pz < pen) { nz = Math.sign(lz); pen = pz; side = true; }
    } else {
      const l = len(lx, lz), pr = b.hx - l;
      if (pr < 0) return;
      if (pr < pen && l > 0.001) { nx = lx / l; nz = lz / l; pen = pr; side = true; }
    }
    if (!side) ny = Math.sign(ly) || 1;
    const wx = m[0] * nx + m[1] * ny + m[2] * nz, wy = m[3] * nx + m[4] * ny + m[5] * nz, wz = m[6] * nx + m[7] * ny + m[8] * nz;
    if (other) this.touchAt(other, b, x, y, z, wx, wy, wz, pen);
    else this.touchAt(b, null, x, y, z, -wx, -wy, -wz, pen, side ? gx : 0, side ? gz : 0);
  }

  private pair(a: Body, b: Body) {
    const ab = a.kind.shape === 'ball', bb = b.kind.shape === 'ball';
    if (ab && bb) {
      const dx = a.x - b.x, dy = a.y - b.y, dz = a.z - b.z, l = len(dx, dy, dz) || 1;
      if (l < a.hx + b.hx) this.touchAt(a, b, b.x + dx / l * b.hx, b.y + dy / l * b.hx, b.z + dz / l * b.hx, dx / l, dy / l, dz / l, a.hx + b.hx - l);
      return;
    }
    if (ab || bb) { this.ballOn(ab ? a : b, ab ? b : a, ab); return; }
    this.corners(a, b, true); this.corners(b, a, false);
  }
  /** Corners of `a` inside `b`. `first` says whether a is the awake one the contact is written for. */
  private corners(a: Body, b: Body, first: boolean) {
    const m = a.m, p = a.pts, box = b.kind.shape === 'box', reach = b.round * b.round;
    for (let i = 0; i < p.length; i += 3) {
      const x = a.x + m[0] * p[i] + m[1] * p[i + 1] + m[2] * p[i + 2], y = a.y + m[3] * p[i] + m[4] * p[i + 1] + m[5] * p[i + 2], z = a.z + m[6] * p[i] + m[7] * p[i + 1] + m[8] * p[i + 2];
      const dx = x - b.x, dy = y - b.y, dz = z - b.z;
      if (dx * dx + dy * dy + dz * dz > reach) continue;
      const before = this.n;
      if (first) this.inside(b, box, dx, dy, dz, x, y, z, a);
      else {
        // b is awake for certain, a may be asleep: write the same touch from b's side.
        this.inside(b, box, dx, dy, dz, x, y, z, null);
        if (this.n > before) {
          const c = this.pool[this.n - 1];
          this.n--; const { nx, ny, nz } = c, pen = c.bias * DT / 0.18 + SLOP;
          this.touchAt(b, a, x, y, z, nx, ny, nz, c.bias ? pen : 0);
        }
      }
    }
  }
  private ballOn(ball: Body, b: Body, ballFirst: boolean) {
    const m = b.m, dx = ball.x - b.x, dy = ball.y - b.y, dz = ball.z - b.z;
    const lx = m[0] * dx + m[3] * dy + m[6] * dz, ly = m[1] * dx + m[4] * dy + m[7] * dz, lz = m[2] * dx + m[5] * dy + m[8] * dz;
    let cx, cy = Math.max(-b.hy, Math.min(b.hy, ly)), cz;
    if (b.kind.shape === 'box') { cx = Math.max(-b.hx, Math.min(b.hx, lx)); cz = Math.max(-b.hz, Math.min(b.hz, lz)); }
    else { const l = len(lx, lz), k = l > b.hx ? b.hx / l : 1; cx = lx * k; cz = lz * k; }
    let ex = lx - cx, ey = ly - cy, ez = lz - cz, l = len(ex, ey, ez), pen = ball.hx - l;
    if (pen < 0) return;
    if (l < 0.001) { ex = 0; ey = 1; ez = 0; l = 1; pen = ball.hx; }
    ex /= l; ey /= l; ez /= l;
    const nx = m[0] * ex + m[1] * ey + m[2] * ez, ny = m[3] * ex + m[4] * ey + m[5] * ez, nz = m[6] * ex + m[7] * ey + m[8] * ez;
    const x = ball.x - nx * ball.hx, y = ball.y - ny * ball.hx, z = ball.z - nz * ball.hx;
    if (ballFirst) this.touchAt(ball, b, x, y, z, nx, ny, nz, pen); else this.touchAt(b, ball, x, y, z, -nx, -ny, -nz, pen);
  }

  private rotate(b: Body) {
    const { qx, qy, qz, qw } = b, h = DT / 2;
    b.qx += h * (b.wx * qw + b.wy * qz - b.wz * qy); b.qy += h * (b.wy * qw + b.wz * qx - b.wx * qz);
    b.qz += h * (b.wz * qw + b.wx * qy - b.wy * qx); b.qw -= h * (b.wx * qx + b.wy * qy + b.wz * qz);
    const l = 1 / Math.sqrt(b.qx * b.qx + b.qy * b.qy + b.qz * b.qz + b.qw * b.qw); b.qx *= l; b.qy *= l; b.qz *= l; b.qw *= l;
    b.spin();
  }
  private move(b: Body) {
    const ball = b.kind.shape === 'ball', drag = ball && b.y < b.hx + 0.1 ? 0.991 : 0.997;
    b.vx *= drag; b.vz *= drag; b.wx *= drag; b.wy *= 0.985; b.wz *= drag;
    // Nothing here should ever fly: keep surprises small.
    const v = len(b.vx, b.vy, b.vz), w = len(b.wx, b.wy, b.wz);
    if (v > 22) { b.vx *= 22 / v; b.vy *= 22 / v; b.vz *= 22 / v; }
    if (w > 14) { b.wx *= 14 / w; b.wy *= 14 / w; b.wz *= 14 / w; }
    if (b.vy > 5) b.vy = 5;
    b.x += b.vx * DT; b.y += b.vy * DT; b.z += b.vz * DT;
    this.rotate(b);
    const f = Math.min(b.foot, this.hw * 0.5);
    if (b.x < f - this.hw) { b.x = f - this.hw; b.vx = Math.abs(b.vx) * 0.3; } else if (b.x > this.hw - f) { b.x = this.hw - f; b.vx = -Math.abs(b.vx) * 0.3; }
    if (b.z < f - this.hd) { b.z = f - this.hd; b.vz = Math.abs(b.vz) * 0.3; } else if (b.z > this.hd - f) { b.z = this.hd - f; b.vz = -Math.abs(b.vz) * 0.3; }
    for (const r of this.walls) if (b.y - b.up < 0.9) {
      const g = b.foot * 0.85, x0 = b.x - (r.x0 - g), x1 = r.x1 + g - b.x, z0 = b.z - (r.z0 - g), z1 = r.z1 + g - b.z, least = Math.min(x0, x1, z0, z1);
      if (least <= 0) continue;
      if (least === x0) { b.x = r.x0 - g; if (b.vx > 0) b.vx *= -0.3; } else if (least === x1) { b.x = r.x1 + g; if (b.vx < 0) b.vx *= -0.3; }
      else if (least === z0) { b.z = r.z0 - g; if (b.vz > 0) b.vz *= -0.3; } else { b.z = r.z1 + g; if (b.vz < 0) b.vz *= -0.3; }
    }
    if (b.vx * b.vx + b.vy * b.vy + b.vz * b.vz + (b.wx * b.wx + b.wy * b.wy + b.wz * b.wz) * b.low < 0.06) {
      b.still += DT; if (b.still > 0.35) { b.awake = false; b.vx = b.vy = b.vz = b.wx = b.wy = b.wz = 0; }
    } else b.still = 0;
  }
}
