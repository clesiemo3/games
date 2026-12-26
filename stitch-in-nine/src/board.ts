// The picture being stitched: numbers, squares, zoom, and everything a finger or mouse does. It knows no menus and saves nothing.
import type { Puzzle } from './book.ts';
import { cellsOf, crossed, runsOf } from './logic.ts';
import { LINEN, rich, stitch } from './draw.ts';
export type Tool = 1 | 2;
export type Stroke = { cells: number[]; from: number; to: number };
type Hooks = { change: (s: Stroke, lines: number[]) => void; feel: (what: 'stitch' | 'mark' | 'unpick' | 'hold', n: number) => void; view: () => void };
const FACE = 'ui-rounded, "SF Pro Rounded", "Nunito", system-ui, sans-serif', LIFT = 62; // how far above the finger the needle is, if the player likes that
export class Board {
  g: number[]; past: number[][] = []; tool: Tool = 1; auto = false; above = false; won = -1; bad: number[] = []; hint = -1; only: Set<number> | null = null; pulse: number[] = []; key = -1; z = 1;
  private ox = 0; private oy = 0; private W = 0; private H = 0; private dpr = 1; private base = 20; private rowW = 0; private colH = 0; private font = 13;
  private marks: boolean[][] = []; private dirty = true; private gone = false; private flash = new Map<number, number>();
  private fingers = new Map<number, { x: number; y: number }>(); private how: '' | 'aim' | 'stroke' | 'pan' = ''; private from = -1; private at = -1; private to = 0; private way = ''; private touch = false; private hold = 0; private spread = 0; private early: { cells: number[]; from: number; to: number; id: number; t: number; at: Map<number, { x: number; y: number }> } | null = null; private pan = { x: 0, y: 0 };
  private needle = { x: 0, y: 0 }; private rest = 0; private start = 0; private ctx: CanvasRenderingContext2D; private still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  readonly el: HTMLCanvasElement; readonly p: Puzzle; private thread: string; private hooks: Hooks;
  constructor(el: HTMLCanvasElement, p: Puzzle, thread: string, g: number[] | null, hooks: Hooks) {
    this.el = el; this.p = p; this.thread = thread; this.hooks = hooks; this.g = g && g.length === p.on.length ? [...g] : p.on.map(() => 0); this.ctx = el.getContext('2d')!; this.rest = Math.floor(p.h / 2) * p.w + Math.floor(p.w / 2);
    this.count(); this.fit(); this.needle = this.centre(this.rest);
    el.addEventListener('pointerdown', this.down); el.addEventListener('pointermove', this.move); el.addEventListener('pointerup', this.up); el.addEventListener('pointercancel', this.cancel); el.addEventListener('contextmenu', e => e.preventDefault());
    requestAnimationFrame(this.tick);
  }
  stop() { this.gone = true; }
  redraw() { this.dirty = true; }
  // ---- Sizes ----
  fit() {
    const r = this.el.getBoundingClientRect(); if (!r.width || !r.height) return; const { p } = this; this.W = r.width; this.H = r.height; this.dpr = Math.min(3, devicePixelRatio || 1);
    this.el.width = Math.round(r.width * this.dpr); this.el.height = Math.round(r.height * this.dpr);
    const most = Math.max(1, ...p.cols.map(c => c.length)), wide = (f: number) => Math.max(...p.rows.map(c => (c.length ? c : [0]).reduce((n, v) => n + `${v}`.length * f * 0.6 + f * 0.55, 0))) + 7;
    for (this.font = 18; ; this.font--) { this.rowW = Math.max(26, wide(this.font)); this.colH = most * this.font * 1.12 + 8; this.base = Math.min(46, (this.W - 4 - this.rowW) / p.w, (this.H - 8 - this.colH) / p.h); if (this.font <= 12 || this.font <= this.base * 0.66) break; }
    this.clamp(); this.dirty = true;
  }
  get side() { return this.cs; }
  get closest() { return Math.max(1, 34 / this.base); }
  private get k() { return this.won < 0 ? 1 : Math.max(0, 1 - this.won / 0.7); } // the numbers make room when the picture is finished
  private get rw() { return this.rowW * this.k; }
  private get ch() { return this.colH * this.k; }
  private get cs() { const { p } = this; return this.k === 1 ? this.base * this.z : Math.min(46, (this.W - 16 - this.rw) / (p.w + 1), (this.H - 16 - this.ch) / (p.h + 1)); }
  private box() { const s = this.cs, w = Math.min(s * this.p.w, this.W - 4 - this.rw), h = Math.min(s * this.p.h, this.H - 8 - this.ch); return { x: (this.W - w - this.rw) / 2 + this.rw, y: (this.H - h - this.ch) / 2 + this.ch, w, h }; }
  private clamp() { const s = this.cs, b = this.box(); this.ox = Math.max(0, Math.min(s * this.p.w - b.w, this.ox)); this.oy = Math.max(0, Math.min(s * this.p.h - b.h, this.oy)); }
  private centre(i: number) { const b = this.box(), s = this.cs; return { x: b.x - this.ox + (i % this.p.w + 0.5) * s, y: b.y - this.oy + (Math.floor(i / this.p.w) + 0.5) * s }; }
  /** Where a square is in the window, for tests and the lesson. */
  where(i: number) { const r = this.el.getBoundingClientRect(), c = this.centre(i); return { x: r.left + c.x, y: r.top + c.y }; }
  /** Nearer or further, keeping the point under the finger, or the last stitch, in view. */
  zoom(z: number, x?: number, y?: number) {
    const c = this.centre(this.rest), px = x ?? c.x, py = y ?? c.y, b = this.box(), s = this.cs, fx = (px - b.x + this.ox) / s, fy = (py - b.y + this.oy) / s;
    this.z = Math.max(1, Math.min(this.closest, z)); const n = this.box(), t = this.cs, mid = x === undefined; this.ox = fx * t - (mid ? n.w / 2 : px - n.x); this.oy = fy * t - (mid ? n.h / 2 : py - n.y); this.clamp(); this.dirty = true; this.hooks.view();
  }
  // ---- Fingers ----
  /** The square at a point. Just outside still counts; far outside counts too unless `strict`. */
  private find(x: number, y: number, strict = false) {
    const b = this.box(), s = this.cs, off = strict ? Math.min(12, s * 0.6) : 1e4; if (x < b.x - off || y < b.y - off || x > b.x + b.w + off || y > b.y + b.h + off) return -1;
    const cx = Math.max(b.x, Math.min(b.x + b.w - 1, x)), cy = Math.max(b.y, Math.min(b.y + b.h - 1, y));
    return Math.max(0, Math.min(this.p.h - 1, Math.floor((cy - b.y + this.oy) / s))) * this.p.w + Math.max(0, Math.min(this.p.w - 1, Math.floor((cx - b.x + this.ox) / s)));
  }
  private get lift() { return this.touch && this.above ? LIFT : 0; }
  private point(e: PointerEvent) { const r = this.el.getBoundingClientRect(); return { x: (e.clientX - r.left) * this.W / r.width, y: (e.clientY - r.top) * this.H / r.height }; }
  private word() { return this.to === 1 ? 'stitch' : this.to ? 'mark' : 'unpick'; }
  private begin(i: number, tool: Tool) { this.from = this.at = i; this.to = this.g[i] === 0 ? tool : 0; this.way = ''; this.how = 'stroke'; if (!this.only || this.only.has(i)) this.hooks.feel(this.word(), 0); }
  private down = (e: PointerEvent) => {
    if (this.won >= 0) return; e.preventDefault(); const q = this.point(e); this.fingers.set(e.pointerId, q); try { this.el.setPointerCapture(e.pointerId); } catch { /* fine without */ }
    this.dirty = true; this.key = -1;
    // A second finger is a pinch, or simply the next stitch of somebody quick. Until the fingers move, the first stitch is kept.
    if (this.fingers.size === 2) { const cells = this.run(), first = [...this.fingers.keys()][0]; this.early = cells.length ? { cells, from: this.g[this.from], to: this.to, id: first, t: performance.now(), at: new Map([...this.fingers].map(([k, v]) => [k, { ...v }])) } : null; this.drop(); this.how = 'pan'; const [a, b] = [...this.fingers.values()]; this.spread = Math.hypot(a.x - b.x, a.y - b.y); this.pan = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 }; return; }
    if (this.fingers.size > 2) { this.early = null; return; } this.touch = e.pointerType === 'touch';
    const i = this.find(q.x, q.y - this.lift, !this.lift);
    if (i < 0) { if (this.z > 1) { this.how = 'pan'; this.pan = q; this.spread = 0; } return; }
    this.rest = i; if (this.lift) { this.how = 'aim'; this.at = this.from = i; this.hold = performance.now(); } else this.begin(i, e.button === 2 ? (this.tool === 1 ? 2 : 1) : this.tool);
  };
  private move = (e: PointerEvent) => {
    const f = this.fingers.get(e.pointerId); if (!f) return; const q = this.point(e); f.x = q.x; f.y = q.y; this.dirty = true;
    if (this.how === 'pan') {
      const o = this.early?.at.get(e.pointerId); if (o) { if (Math.hypot(q.x - o.x, q.y - o.y) < 10) return; this.early = null; }
      const all = [...this.fingers.values()], c = all.length > 1 ? { x: (all[0].x + all[1].x) / 2, y: (all[0].y + all[1].y) / 2 } : q;
      if (all.length > 1) { const d = Math.hypot(all[0].x - all[1].x, all[0].y - all[1].y); if (this.spread > 0 && d > 0) this.zoom(this.z * d / this.spread, c.x, c.y); this.spread = d; }
      this.ox -= c.x - this.pan.x; this.oy -= c.y - this.pan.y; this.pan = { ...c }; this.clamp(); return;
    }
    if (this.how) this.aim(q);
  };
  private aim(q: { x: number; y: number }) {
    const i = this.find(q.x, q.y - this.lift), w = this.p.w; if (i < 0) return;
    if (this.how === 'aim') { if (i !== this.at) { this.at = this.from = this.rest = i; this.hold = performance.now(); } return; }
    const fx = this.from % w, fy = Math.floor(this.from / w), x = i % w, y = Math.floor(i / w);
    if (x === fx && y === fy) this.way = ''; else if (!this.way) this.way = Math.abs(x - fx) >= Math.abs(y - fy) ? 'row' : 'col';
    const to = this.way === 'row' ? fy * w + x : this.way === 'col' ? y * w + fx : this.from;
    if (to !== this.at) { const n = this.run().length; this.at = this.rest = to; const m = this.run().length; if (m > n) this.hooks.feel(this.word(), m - 1); }
  }
  /** The squares this drag would change. It only touches squares that look like its first one, and going back makes it shorter again. */
  private run(): number[] {
    if (this.how !== 'stroke' || this.from < 0) return []; const was = this.g[this.from], step = this.way === 'col' ? this.p.w : 1, d = Math.sign(this.at - this.from) * step, out: number[] = [];
    for (let i = this.from; ; i += d) { if (this.g[i] === was && (!this.only || this.only.has(i))) out.push(i); if (i === this.at || !d) break; } return out;
  }
  private up = (e: PointerEvent) => {
    if (!this.fingers.delete(e.pointerId)) return; this.dirty = true;
    const two = this.early; this.early = null; if (two && this.how === 'pan' && performance.now() - two.t < 400) return this.both(two, e.pointerId);
    if (this.how === 'pan') { if (!this.fingers.size) this.how = ''; else { const [a] = this.fingers.values(); this.pan = { ...a }; this.spread = 0; } return; }
    if (this.how === 'aim') this.begin(this.at, this.tool); if (this.how !== 'stroke') return;
    const cells = this.run(), from = this.g[this.from], to = this.to; this.drop(); if (cells.length) this.put(cells, from, to);
  };
  /** Two quick stitches that overlapped: the first is done now, the second now too, or when its finger lifts. */
  private both(two: NonNullable<Board['early']>, lifted: number) {
    this.how = ''; this.put(two.cells, two.from, two.to); const o = [...two.at].find(([k]) => k !== two.id)![1], i = this.find(o.x, o.y, true); if (this.won >= 0 || i < 0) return;
    this.rest = i; this.begin(i, this.tool); if (lifted === two.id) return; const cells = this.run(), from = this.g[i], to = this.to; this.drop(); if (cells.length) this.put(cells, from, to);
  }
  private cancel = (e: PointerEvent) => { this.early = null; this.fingers.delete(e.pointerId); this.drop(); };
  private drop() { this.how = ''; this.from = this.at = -1; this.way = ''; this.dirty = true; }
  // ---- Changes ----
  put(cells: number[], from: number, to: number) {
    this.past.push([...this.g]); if (this.past.length > 200) this.past.shift(); const was = this.marks.map(m => m.every(Boolean)); for (const i of cells) this.g[i] = to; this.bad = this.bad.filter(i => !cells.includes(i)); this.hint = -1;
    this.count(); const lines = this.marks.flatMap((m, n) => (m.every(Boolean) && !was[n] && to === 1 ? [n] : [])); if (this.auto) this.fill();
    for (const n of lines) this.flash.set(n, performance.now()); this.rest = cells.at(-1)!; this.dirty = true; this.hooks.change({ cells, from, to }, lines);
  }
  /** Marks what is left of every finished line. */
  fill() { for (let n = 0; n < this.p.h + this.p.w; n++) if (this.marks[n].every(Boolean)) for (const i of cellsOf(this.p, n)) if (!this.g[i]) this.g[i] = 2; this.count(); this.dirty = true; }
  undo() { const o = this.past.pop(); if (!o) return false; this.g = o; this.bad = []; this.hint = -1; this.count(); this.dirty = true; return true; }
  private count() { this.marks = Array.from({ length: this.p.h + this.p.w }, (_, n) => { const r = runsOf(this.p, n), at = cellsOf(this.p, n); return r.length ? crossed(at.map(i => (this.g[i] === 1 ? 1 : this.g[i] === 2 ? 0 : -1)), r) : [at.every(i => this.g[i] !== 1)]; }); }
  /** Reasoning gives one answer for every picture, so all numbers done means it is right. */
  get solved() { return this.p.on.every((v, i) => (this.g[i] === 1) === (v === 1)); }
  finish() { this.won = 0; this.start = performance.now(); this.z = 1; this.ox = this.oy = 0; this.bad = []; this.hint = -1; this.pulse = []; this.flash.clear(); this.dirty = true; }
  /** Keyboard: moves a square cursor, and changes the square under it. */
  step(dx: number, dy: number) { const { w, h } = this.p, k = this.key < 0 ? this.rest : this.key, x = (k % w + dx + w) % w, y = (Math.floor(k / w) + dy + h) % h; this.key = this.rest = y * w + x; this.dirty = true; }
  press(tool: Tool) { if (this.key < 0 || this.won >= 0 || (this.only && !this.only.has(this.key))) return; const was = this.g[this.key]; this.to = was === 0 ? tool : 0; this.hooks.feel(this.word(), 0); this.put([this.key], was, this.to); }
  // ---- Drawing ----
  private tick = (now: number) => {
    if (this.gone) return; requestAnimationFrame(this.tick);
    if (this.how === 'aim' && now - this.hold > 300) { this.hooks.feel('hold', 0); this.begin(this.at, this.tool); this.dirty = true; }
    if (this.how === 'stroke' && this.z > 1) { // at the edge of a zoomed picture, a drag takes the cloth along
      const f = [...this.fingers.values()][0], b = this.box(), push = (v: number, lo: number, hi: number) => (v < lo + 22 ? -4 : v > hi - 22 ? 4 : 0), ox = this.ox, oy = this.oy;
      if (f) { if (this.way === 'row') this.ox += push(f.x, b.x, b.x + b.w); if (this.way === 'col') this.oy += push(f.y - this.lift, b.y, b.y + b.h); this.clamp(); if (ox !== this.ox || oy !== this.oy) { this.aim(f); this.dirty = true; } }
    }
    if (this.won >= 0 && this.won < 4) { this.won = this.still ? 4 : Math.max(0, (now - this.start) / 1000); // never below 0, which means unfinished: a frame can be older than the finger that ended it
      this.dirty = true; }
    const c = this.centre(this.how === 'stroke' || this.how === 'aim' ? this.at : this.rest), dx = c.x - this.needle.x, dy = c.y - this.needle.y; if (Math.abs(dx) + Math.abs(dy) > 0.4) { const v = this.still ? 1 : 0.34; this.needle.x += dx * v; this.needle.y += dy * v; this.dirty = true; }
    for (const [n, t] of this.flash) if (now - t > 700) this.flash.delete(n); if (this.flash.size || this.pulse.length) this.dirty = true;
    if (this.dirty) { this.dirty = this.flash.size > 0; this.paint(now); }
  };
  private paint(now: number) {
    const { ctx: g, p, cs: s, dpr } = this, b = this.box(), { w, h } = p, run = new Set(this.run()), held = this.how === 'stroke' || this.how === 'aim', at = held ? this.at : this.key, lx = at < 0 ? -1 : at % w, ly = at < 0 ? -1 : Math.floor(at / w), k = this.k;
    g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, this.W, this.H);
    const x0 = b.x - this.ox, y0 = b.y - this.oy, seen = (x: number, y: number) => this.won > 0.3 && this.won - 0.3 > (x + (h - y)) * 0.045;
    const line = (n: number, col: string) => { g.fillStyle = col; if (n < h) g.fillRect(x0, y0 + n * s, s * w, s); else g.fillRect(x0 + (n - h) * s, y0, s, s * h); };
    const grid = (heavy: boolean) => { g.beginPath(); for (let x = 0; x <= w; x++) if ((x % 5 === 0 || x === w) === heavy) { g.moveTo(x0 + x * s, y0); g.lineTo(x0 + x * s, y0 + h * s); } for (let y = 0; y <= h; y++) if ((y % 5 === 0 || y === h) === heavy) { g.moveTo(x0, y0 + y * s); g.lineTo(x0 + w * s, y0 + y * s); } g.stroke(); };
    const squares = () => {
      g.fillStyle = LINEN; g.fillRect(x0, y0, s * w, s * h);
      if (at >= 0) { line(ly, '#f6d98a88'); line(h + lx, '#f6d98a88'); } if (this.hint >= 0) line(this.hint, '#9fd8b8aa');
      for (const [n, t] of this.flash) line(n, `rgba(243,191,62,${0.5 * Math.max(0, 1 - (now - t) / 700)})`);
      if (this.won >= 0) for (let y = -1; y <= h; y++) for (let x = -1; x <= w; x++) if (seen(x, y)) { g.fillStyle = p.cloth; g.fillRect(x0 + x * s - 0.3, y0 + y * s - 0.3, s + 0.6, s + 0.6); }
      if (k > 0) { g.globalAlpha = k; g.strokeStyle = '#d3c19c'; g.lineWidth = 1; grid(false); g.strokeStyle = '#8d7a58'; g.lineWidth = 1.8; grid(true); g.globalAlpha = 1; }
      for (let i = 0; i < w * h; i++) {
        const x = i % w, y = Math.floor(i / w), px = x0 + x * s, py = y0 + y * s; if (this.won >= 0 && seen(x, y)) { if (p.paint[i]) rich(g, p.paint[i], px, py, s, dpr); continue; }
        if (run.has(i)) { g.fillStyle = '#f3bf3e66'; g.fillRect(px, py, s, s); } const v = run.has(i) ? this.to : this.g[i];
        if (v === 1) stitch(g, this.thread, px, py, s, dpr); else if (v === 2 && k === 1) { g.fillStyle = '#a08d68'; g.beginPath(); g.arc(px + s / 2, py + s / 2, Math.max(1.8, s * 0.11), 0, 7); g.fill(); }
      }
      g.lineWidth = 2.6; g.strokeStyle = '#d9641e'; for (const i of this.bad) g.strokeRect(x0 + i % w * s + 1.6, y0 + Math.floor(i / w) * s + 1.6, s - 3.2, s - 3.2);
      if (this.pulse.length) { g.strokeStyle = `rgba(30,125,90,${0.6 + 0.4 * Math.sin(now / 230)})`; for (const i of this.pulse) if (!run.has(i)) g.strokeRect(x0 + i % w * s + 3, y0 + Math.floor(i / w) * s + 3, s - 6, s - 6); }
      if (at >= 0) { g.strokeStyle = '#33304a'; g.lineWidth = 2; g.strokeRect(x0 + lx * s + 1, y0 + ly * s + 1, s - 2, s - 2); }
    };
    g.save(); if (this.won < 0) { g.beginPath(); g.rect(b.x - 1, b.y - 1, b.w + 2, b.h + 2); g.clip(); } squares(); g.restore();
    if (k > 0) { // the numbers: done ones are pale, with a thread through them
      g.globalAlpha = k; const f = this.font, wide = (v: number) => `${v}`.length * f * 0.6; g.textBaseline = 'middle'; g.textAlign = 'center'; g.font = `800 ${f}px ${FACE}`;
      const number = (v: number, x: number, y: number, ok: boolean) => { g.fillStyle = ok ? '#93a4bb' : '#fff6e2'; g.fillText(`${v}`, x, y + 0.5); if (ok) { g.strokeStyle = '#d98f98'; g.lineWidth = 1.6; g.beginPath(); g.moveTo(x - wide(v) / 2 - 1, y + f * 0.24); g.lineTo(x + wide(v) / 2 + 1, y - f * 0.24); g.stroke(); } };
      const band = (n: number, x: number, y: number, a: number, c: number) => { g.fillStyle = this.hint === n ? '#23704f' : n === ly || n - h === lx && lx >= 0 ? '#80601c' : this.marks[n].every(Boolean) ? '#2b3b52' : '#3f5678'; g.beginPath(); g.roundRect(x, y, a, c, 5); g.fill(); };
      g.save(); g.beginPath(); g.rect(b.x, 0, b.w, this.H); g.clip();
      p.cols.forEach((c, x) => { const px = x0 + x * s, l = c.length ? c : [0]; band(h + x, px + 0.8, b.y - this.ch + 1, s - 1.6, this.ch - 3); l.forEach((v, i) => number(v, px + s / 2, b.y - 5 - (l.length - i - 0.5) * f * 1.12, this.marks[h + x][i])); }); g.restore();
      g.save(); g.beginPath(); g.rect(0, b.y, this.W, b.h); g.clip();
      p.rows.forEach((c, y) => { const py = y0 + y * s, l = c.length ? c : [0]; band(y, b.x - this.rw + 1, py + 0.8, this.rw - 3, s - 1.6); let x = b.x - 5; for (let i = l.length - 1; i >= 0; i--) { x -= wide(l[i]) / 2; number(l[i], x, py + s / 2, this.marks[y][i]); x -= wide(l[i]) / 2 + f * 0.55; } }); g.restore(); g.globalAlpha = 1;
    }
    if (this.won < 0) this.sew(g, s); if (!held) return; const f = [...this.fingers.values()][0], c = this.centre(this.at); if (!f) return;
    if (!this.touch) { if (run.size > 1) this.tag(g, run.size, c.x + (c.x > this.W - 50 ? -26 : 26), c.y + 26); return; }
    // Nothing can be seen under a finger, so what is there is shown larger above it, with the length of the drag.
    if (s < 32 && !this.above) {
      const r = 46, up = 34 / s; let x = Math.max(r + 4, Math.min(this.W - r - 4, f.x)), y = f.y - 96; if (y < r + 4) { y = Math.max(r + 4, f.y - 30); x = f.x > this.W / 2 ? f.x - 104 : f.x + 104; }
      g.save(); g.beginPath(); g.arc(x, y, r, 0, 7); g.clip(); g.fillStyle = '#4a6285'; g.fill(); g.translate(x, y); g.scale(up, up); g.translate(-c.x, -c.y); squares(); g.restore();
      g.strokeStyle = '#33304a'; g.lineWidth = 3.5; g.beginPath(); g.arc(x, y, r, 0, 7); g.stroke(); if (run.size > 1) this.tag(g, run.size, Math.min(this.W - 18, x + 36), Math.max(18, y - 36));
    } else if (run.size > 1) this.tag(g, run.size, c.x + (c.x > this.W - 60 ? -30 : 30), Math.max(18, c.y - 40));
  }
  private tag(g: CanvasRenderingContext2D, n: number, x: number, y: number) { g.fillStyle = '#33304a'; g.beginPath(); g.arc(x, y, 15, 0, 7); g.fill(); g.fillStyle = '#ffe08a'; g.font = `900 16px ${FACE}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(`${n}`, x, y + 1); }
  /** What is in the hand, its tip in the last square: the needle with its thread, or a pencil while marking empty squares. */
  private sew(g: CanvasRenderingContext2D, s: number) {
    const { x, y } = this.needle, l = 34, a = this.how ? -0.7 : -0.95, ex = x + Math.cos(a) * l, ey = y + Math.sin(a) * l, b = this.box(); if (x < b.x || y < b.y || x > b.x + b.w || y > b.y + b.h) return;
    const line = (col: string, w: number, draw: () => void) => { g.strokeStyle = col; g.lineWidth = w; g.lineCap = 'round'; g.beginPath(); draw(); g.stroke(); };
    if (this.tool === 2) {
      const u = Math.cos(a), v = Math.sin(a), at = (d: number) => [x + u * d, y + v * d] as const, bar = (col: string, w: number, from: number, to: number) => { g.lineCap = 'butt'; g.strokeStyle = col; g.lineWidth = w; g.beginPath(); g.moveTo(...at(from)); g.lineTo(...at(to)); g.stroke(); };
      const point = (col: string, from: number, to: number, w: number) => { g.fillStyle = col; g.beginPath(); g.moveTo(...at(from)); g.lineTo(at(to)[0] - v * w, at(to)[1] + u * w); g.lineTo(at(to)[0] + v * w, at(to)[1] - u * w); g.fill(); };
      bar('#33304a', 13, 11, 45); point('#33304a', -1, 13, 6.5); bar('#f2b632', 9, 13, 36); bar('#dfe4ea', 9, 34, 38); bar('#e58a8f', 9, 38, 43); point('#f6e3c0', 2, 13, 4.5); point('#33304a', 0, 6, 2.4); return;
    }
    line(this.thread, 2, () => { g.moveTo(ex, ey); g.bezierCurveTo(ex + 14, ey + 4, ex + 20, ey + 22, ex + 9, ey + 30 + s * 0.2); }); line('#4a4d5c', 4.6, () => { g.moveTo(x + 1, y - 1); g.lineTo(ex, ey); }); line('#dfe4ea', 2.6, () => { g.moveTo(x + 2, y - 2); g.lineTo(ex, ey); }); line('#4a4d5c', 1.6, () => { g.moveTo(ex - 4, ey + 5); g.lineTo(ex - 1, ey + 1); });
    g.lineCap = 'butt';
  }
}
