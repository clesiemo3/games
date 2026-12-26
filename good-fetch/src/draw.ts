// Draws a level. Things that stand still are painted once onto `ground` and `layer`; only what moves is drawn each time.
import { DOGS, FROM, H, R, RIM, SNOW, W, globeAim, swing, windOn } from './sim.ts';
import type { Event, Game, Pt } from './sim.ts';
import type { Built } from './levels.ts';
import { INK, THINGS, YARN, catLying, dogTrot, hasTongue, icicle, paw, yarn } from './art.ts';
import { SCENES } from './scenes.ts';
import { pic, stock } from './sprites.ts';
import type { Want } from './sprites.ts';
import { COLOURS } from './words.ts';
type Bit = { x: number; y: number; vx: number; vy: number; life: number; max: number; k: 'spark' | 'ring' | 'text' | 'fluff'; c: string; text?: string; size: number };
export type Look = { angle: number; path: Pt[] | null; trick: boolean; live: boolean; close: boolean; idle: number };
type State = 'd' | 'm' | 'l' | 's'; // dark, dark and wished for, just lit, part of the picture
const TAU = Math.PI * 2, CAT = 0.68, calm = matchMedia('(prefers-reduced-motion: reduce)');
const mix = (a: string, b: string, f: number) => '#' + [1, 3, 5].map(i => Math.round(parseInt(a.slice(i, i + 2), 16) * (1 - f) + parseInt(b.slice(i, i + 2), 16) * f).toString(16).padStart(2, '0')).join('');
const FONT = 'ui-rounded, "SF Pro Rounded", system-ui, sans-serif';

export class Stage {
  s = 1; ox = 0; oy = 0; ready = false; dirty = true; won = -1;
  private dpr = 1; private t = 0; private turn = 0; private canvas: HTMLCanvasElement; private level: Built;
  private g2: CanvasRenderingContext2D; private ground = document.createElement('canvas'); private layer = document.createElement('canvas'); private bulbs = new Map<string, HTMLCanvasElement>();
  private bits: Bit[] = []; private prints: { x: number; side: number }[] = []; private trails = new Map<object, Pt[]>(); private shown = new Set<number>(); private popped = new Map<number, number>(); private from: Pt = [200, 280];
  private spin = 0; private swat = 0; private zoom = 1; private zx = 200; private zy = 280; private blink = 2; private blep = false;
  constructor(canvas: HTMLCanvasElement, level: Built) { this.canvas = canvas; this.level = level; this.g2 = canvas.getContext('2d')!; }
  close() { this.ready = false; this.turn++; for (const c of [this.ground, this.layer, this.canvas, ...this.bulbs.values()]) c.width = c.height = 0; this.bulbs.clear(); }

  async fit(g: Game) {
    const mine = ++this.turn, box = this.canvas.parentElement!.getBoundingClientRect(); if (box.width < 40 || box.height < 40) return;
    const w = box.width, h = box.height, dpr = Math.min(2, devicePixelRatio || 1), s = Math.min(w / W, h / H), ox = (w - W * s) / 2, oy = (h - H * s) / 2;
    const wants: Want[] = [], unit = (key: string, art: string, bx: number, by: number, bw: number, bh: number, scale = 1, edge = false) => wants.push({ key, art, box: [bx, by, bw, bh], width: bw * scale * s, edge }), cat = g.cat;
    for (const mood of ['head', 'shut', 'blep'] as const) if (mood !== 'blep' || hasTongue(cat)) unit(`cat-${mood}`, catLying(cat, mood), -22, -8, 146, 114, CAT, cat === 'cassian');
    unit('paw', paw(cat), -14, -10, 28, 48, CAT, cat === 'cassian'); const half = DOGS[g.dog.who].width / 2;
    for (const step of [0, 1, 2] as const) for (const shut of [0, 1]) unit(`dog-${step}${shut}`, dogTrot(g.dog.who, step, !!shut), -half - 16, -36, half * 2 + 66, 92, 1, true);
    unit('yarn', yarn('#ff7f8f'), -12, -12, 24, 24); unit('trick', yarn(YARN[cat]), -12, -12, 24, 24, 1.6);
    for (const k of new Set(g.level.things.map(t => t.k))) if (k === 'bell' || k === 'pillow' || k === 'globe' || k === 'moon' || k === 'door') unit(k, THINGS[k], -24, -24, 48, 52); else if (k === 'warm') unit(k, THINGS.chimney, -22, -6, 44, 44);
    for (const t of g.level.things) if (t.k === 'ice' && !wants.some(w => w.key === `ice-${t.len}`)) unit(`ice-${t.len}`, icicle(t.len), -10, -3, 20, t.len + 8);
    // The place fills the whole stage, however tall or wide it is.
    const pw = Math.round(w * dpr), ph = Math.round(h * dpr), img = new Image(pw, ph);
    img.src = 'data:image/svg+xml,' + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="${pw}" height="${ph}" viewBox="${-ox / s} ${-oy / s} ${w / s} ${h / s}">${SCENES[this.level.place].art}</svg>`);
    await img.decode().catch(() => {}); if (mine !== this.turn || !await stock(wants, dpr) || mine !== this.turn) return;
    Object.assign(this, { dpr, s, ox, oy });
    for (const c of [this.canvas, this.ground, this.layer]) { c.width = pw; c.height = ph; } this.ground.getContext('2d')!.drawImage(img, 0, 0, pw, ph);
    for (const c of this.bulbs.values()) c.width = c.height = 0; this.bulbs.clear(); this.dirty = true; this.ready = true;
  }
  toBoard(cx: number, cy: number): Pt { const r = this.canvas.getBoundingClientRect(); return [(cx - r.left - this.ox) / this.s, (cy - r.top - this.oy) / this.s]; }

  private bulb(c: string, state: State): HTMLCanvasElement {
    const key = c + state, had = this.bulbs.get(key); if (had) return had;
    const k = this.s * this.dpr, p = document.createElement('canvas'), g = p.getContext('2d')!, col = COLOURS[c]; p.width = p.height = Math.ceil(52 * k); g.scale(k, k); g.translate(26, 26);
    const disc = (r: number, f: string | CanvasGradient) => { g.fillStyle = f; g.beginPath(); g.arc(0, 0, r, 0, TAU); g.fill(); }, ring = (r: number, w: number, f: string) => { g.strokeStyle = f; g.lineWidth = w; g.beginPath(); g.arc(0, 0, r, 0, TAU); g.stroke(); };
    if (state === 'd' || state === 'm') {
      disc(8, mix('#3a4166', col, 0.3)); if (state === 'd') ring(7.3, 1.4, '#aab4dccc'); else { ring(8.6, 3, INK); ring(8, 2.6, '#ffd257'); g.fillStyle = '#ffd257'; g.beginPath(); for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, r = i % 2 ? 1.7 : 4; g.lineTo(Math.cos(a) * r, Math.sin(a) * r); } g.fill(); }
      g.fillStyle = '#ffffff88'; g.beginPath(); g.ellipse(-3.2, -4, 2, 1.2, -0.6, 0, TAU); g.fill();
    } else {
      const glow = g.createRadialGradient(0, 0, 4, 0, 0, state === 'l' ? 25 : 20); glow.addColorStop(0, col + (state === 'l' ? 'b0' : '70')); glow.addColorStop(1, col + '00'); disc(26, glow);
      const body = g.createRadialGradient(-1.5, -2, 0.5, 0, 0, 8); body.addColorStop(0, '#fffdf4'); body.addColorStop(0.45, mix(col, '#ffffff', 0.3)); body.addColorStop(1, col); disc(state === 'l' ? 8 : 6.4, body); if (state === 'l') ring(8, 1.4, '#ffffffcc');
    }
    this.bulbs.set(key, p); return p;
  }
  private put(c: CanvasRenderingContext2D, img: HTMLCanvasElement | undefined, x: number, y: number, w: number, h: number) { if (img?.width) c.drawImage(img, x, y, w, h); }
  private stamp(c: CanvasRenderingContext2D, col: string, state: State, x: number, y: number, z = 1) { this.put(c, this.bulb(col, state), x - 26 * z, y - 26 * z, 52 * z, 52 * z); }
  /** Board units, zoomed around zx, zy. */
  private board(c: CanvasRenderingContext2D, z = 1) { const k = this.s * this.dpr; c.setTransform(k * z, 0, 0, k * z, this.ox * this.dpr + this.zx * k * (1 - z), this.oy * this.dpr + this.zy * k * (1 - z)); }

  private paint(g: Game) {
    this.dirty = false; const c = this.layer.getContext('2d')!; c.setTransform(1, 0, 0, 1, 0, 0); c.drawImage(this.ground, 0, 0); this.board(c);
    // Out in the street the windows come back on, one by one.
    const scene = SCENES[this.level.place], wished = g.bulbs.filter(b => b.mark), part = wished.length ? wished.filter(b => b.lit).length / wished.length : 0, on = this.won >= 0 ? scene.lamps.length : Math.floor(part * scene.lamps.length);
    scene.lamps.slice(0, on).forEach(([x, y, w, h]) => { c.save(); c.shadowColor = scene.glow; c.shadowBlur = 14 * this.s * this.dpr; c.fillStyle = scene.glow; c.fillRect(x, y, w, h); c.restore(); });
    c.lineJoin = c.lineCap = 'round';
    for (const w of this.level.wires) {
      const go = () => { c.beginPath(); w.pts.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y))); c.stroke(); };
      c.strokeStyle = '#0d1022aa'; c.lineWidth = w.fuse ? 4.5 : 3; go(); c.strokeStyle = this.won >= 0 ? COLOURS[w.c] + '99' : w.fuse ? '#e0a92e' : '#77809fbb'; c.lineWidth = w.fuse ? 2.4 : 1.3; if (w.fuse) c.setLineDash([4, 4]); go(); c.setLineDash([]);
    }
    const still = g.bulbs.filter(b => b.track < 0), lit = (b: { i: number; lit: number }) => b.lit === 2 || (!b.lit && this.shown.has(b.i));
    for (const b of still) if (lit(b)) this.stamp(c, b.c, 's', b.x, b.y);
    for (const t of g.level.things) {
      if (t.k === 'bar') { const go = () => { c.beginPath(); c.moveTo(t.x, t.y); c.lineTo(t.x2, t.y2); c.stroke(); }; c.strokeStyle = INK; c.lineWidth = 10; go(); c.strokeStyle = '#fff6ec'; c.lineWidth = 7; go(); c.strokeStyle = '#d8433f'; c.lineCap = 'butt'; c.setLineDash([6, 6]); go(); c.setLineDash([]); c.lineCap = 'round'; }
      else if (t.k === 'warm') this.put(c, pic('warm'), t.x - 22, t.y - 6, 44, 44); else if (t.k === 'door') for (const [x, y] of [[t.x, t.y], [t.x2, t.y2]]) this.put(c, pic('door'), x - 24, y - 24, 48, 52);
      else if (t.k === 'bell') { c.fillStyle = '#c9cfe8'; c.beginPath(); c.arc(t.x, t.y, 2.5, 0, TAU); c.fill(); }
    }
    for (const b of still) if (!b.lit && !this.shown.has(b.i)) this.stamp(c, b.c, b.mark ? 'm' : 'd', b.x, b.y);
    for (const b of still) if (b.lit === 1) this.stamp(c, b.c, 'l', b.x, b.y);
    c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = `900 11px ${FONT}`;
    for (const b of still) if (b.order && !b.lit) { c.fillStyle = INK; c.beginPath(); c.arc(b.x, b.y, 6.6, 0, TAU); c.fill(); c.fillStyle = '#ffe6a8'; c.fillText(String(b.order), b.x, b.y + 0.5); }
  }

  /** Words above the board, kept inside it. */
  say(text: string, x: number, y: number, size = 17, c = '#fff6dc') { const half = text.length * size * 0.3; this.bits = this.bits.filter(b => b.k !== 'text' || Math.abs(b.y - y) > 24); this.bits.push({ x: Math.max(8 + half, Math.min(W - 8 - half, x)), y: Math.max(96, y), vx: 0, vy: -20, life: 0, max: 1.3, k: 'text', c, text, size }); }
  hearts(n = 5) { for (let i = 0; i < n; i++) this.bits.push({ x: 240 + Math.random() * 40, y: 44, vx: 8 + Math.random() * 16, vy: -14 - Math.random() * 14, life: -i * 0.12, max: 1, k: 'text', c: '#ff9fc0', text: '♥', size: 14 }); }
  show(e: Event) {
    const spark = (n: number, c: string, force = 90) => { for (let i = 0; i < n && this.bits.length < 170; i++) { const a = Math.random() * TAU, v = force * (0.3 + Math.random()); this.bits.push({ x: e.x, y: e.y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 20, life: 0, max: 0.4 + Math.random() * 0.4, k: 'spark', c, size: 1.4 + Math.random() * 1.6 }); } }, ring = (c: string, size: number, max = 0.35) => this.bits.push({ x: e.x, y: e.y, vx: 0, vy: 0, life: 0, max, k: 'ring', c, size });
    switch (e.k) {
      case 'lit': this.dirty = true; this.popped.set(e.b!.i, this.t); ring(COLOURS[e.b!.c], 9); spark(e.b!.mark ? 6 : 3, COLOURS[e.b!.c]); if (e.n === 10) this.say('Ten in one throw!', e.x, e.y - 26); break;
      case 'garland': this.say('A garland! One more ball', e.x, e.y - 30, 17, '#ffd257'); break; case 'far': this.say('Long shot!', e.x, e.y - 24, 17, '#bff0ff'); break; case 'wrong': this.say(`${e.n} first`, e.x, e.y - 22, 15, '#ffd257'); break;
      case 'throw': this.swat = 0.28; this.trails.clear(); break; case 'bat': spark(10, '#b79cff', 120); this.say('Second paw!', e.x, e.y - 24, 17, '#d8c9ff'); break;
      case 'ice': spark(12, '#c9f0ff', 110); break; case 'pillow': ring('#ffd257', 18); break; case 'bell': ring('#ffe08a', 14, 0.7); break;
      case 'door': case 'globe': case 'shoot': spark(6, '#fff6dc', 60); break; case 'split': this.say('Now there are two!', e.x, e.y - 24, 17, '#ffe08a'); break;
      case 'fetch': spark(18, '#ffd257', 150); break; case 'nose': this.say('Boop!', e.x, e.y - 30, 20); break;
      case 'land': for (let i = 0; i < 7; i++) this.bits.push({ x: e.x + (Math.random() - 0.5) * 14, y: SNOW, vx: (Math.random() - 0.5) * 60, vy: -30 - Math.random() * 40, life: 0, max: 0.5, k: 'fluff', c: '#ffffff', size: 2 + Math.random() * 2 }); break;
      case 'end': this.dirty = true; this.trails.clear(); break; case 'won': this.from = [e.x, e.y]; this.won = 0; this.dirty = true; spark(40, '#fff0c0', 200); break;
    }
  }

  frame(g: Game, dt: number, look: Look) {
    if (!this.ready) return; const c = this.g2; this.t += dt; const t = this.t;
    if (this.won >= 0) { // the light runs outwards from the last bulb through the rest of the picture
      this.won += dt; for (const b of g.bulbs) if (!b.lit && !this.shown.has(b.i) && Math.hypot(b.x - this.from[0], b.y - this.from[1]) < (this.won - 0.5) * 330) { this.shown.add(b.i); this.popped.set(b.i, t); this.dirty = true; }
    }
    if (this.dirty) this.paint(g);
    const near = look.close && !calm.matches; if (near && g.flight[0]) { const b = g.flight[0], f = this.zoom === 1 ? 1 : Math.min(1, dt * 8); this.zx += (b.x - this.zx) * f; this.zy += (b.y - this.zy) * f; }
    this.zoom += ((near ? 1.32 : 1) - this.zoom) * Math.min(1, dt * (near ? 7 : 4)); if (this.zoom < 1.002) this.zoom = 1;
    const z = this.zoom, k = this.s * this.dpr; c.setTransform(z, 0, 0, z, (this.ox * this.dpr + this.zx * k) * (1 - z), (this.oy * this.dpr + this.zy * k) * (1 - z)); c.drawImage(this.layer, 0, 0);
    c.setTransform(k * z, 0, 0, k * z, this.ox * this.dpr * 1 + this.zx * k * (1 - z), this.oy * this.dpr + this.zy * k * (1 - z)); c.lineCap = c.lineJoin = 'round';
    if (this.level.place > 1) { // paw prints stay behind in the snow for a while
      const last = this.prints.at(-1); if (look.live && (!last || Math.abs(last.x - g.dog.x) > 13)) { this.prints.push({ x: g.dog.x, side: this.prints.length ? 1 - last!.side : 0 }); if (this.prints.length > 46) this.prints.shift(); }
      c.fillStyle = '#6f82b4'; this.prints.forEach((p, i) => { c.globalAlpha = 0.5 * Math.min(1, (i + 1) / 20); c.beginPath(); c.ellipse(p.x, 549 + p.side * 5, 3, 2, 0, 0, TAU); c.fill(); }); c.globalAlpha = 1;
    }
    this.air(c, g, t);
    for (const b of g.bulbs) if (b.track >= 0) this.stamp(c, b.c, b.lit === 1 ? 'l' : b.lit || this.shown.has(b.i) ? 's' : b.mark ? 'm' : 'd', b.x, b.y);
    this.things(c, g);
    for (const [i, p] of this.popped) { const b = g.bulbs[i], a = (t - p) / 0.3; if (a > 1) this.popped.delete(i); else this.stamp(c, b.c, 'l', b.x, b.y, 1 + 0.45 * Math.sin(a * Math.PI)); }
    if (!g.over) { // a wished-for bulb twinkles now and then, and the next number pulses
      const want = g.bulbs.filter(b => b.mark && !b.lit), round = (x: number, y: number, r: number) => { c.beginPath(); c.arc(x, y, r, 0, TAU); c.stroke(); };
      if (want.length) { const b = want[Math.floor(t / 1.1) % want.length], a = (t / 1.1) % 1; c.strokeStyle = `rgba(255,226,140,${0.8 * (1 - a)})`; c.lineWidth = 1.6; round(b.x, b.y, 9 + a * 9); }
      const nx = g.bulbs.find(b => b.order === g.next); if (nx) { c.strokeStyle = '#fff6dc'; c.lineWidth = 2; round(nx.x, nx.y, 12 + Math.sin(t * 5) * 1.5); }
    }
    if (this.won > 1.9 && this.won < 2.35) this.wink(c, g);
    this.dog(c, g, t); if (look.path && !g.flight.length && !g.over) this.line(c, look.path, look.trick ? YARN[g.cat] : '#fff6dc'); this.cat(c, g, dt, look); this.yarn(c, g, dt); this.dust(c, dt);
  }
  private things(c: CanvasRenderingContext2D, g: Game) {
    g.level.things.forEach((th, i) => {
      const s = g.state[i], age = (g.tick - s.hit) / 120, kick = age < 0.25 ? 1 + 0.25 * Math.sin(age / 0.25 * Math.PI) : 1;
      if (th.k === 'pillow' || th.k === 'moon' || th.k === 'globe') {
        c.save(); c.translate(th.x, th.y); c.scale(kick, kick);
        if (th.k === 'globe') { c.globalAlpha = s.used && !g.flight.some(b => b.held > 0) ? 0.55 : 1; const a = globeAim(th, g.tick), x = Math.sin(a), y = Math.cos(a), go = () => { c.beginPath(); c.moveTo(x * 23, y * 23); c.lineTo(x * 36, y * 36); c.moveTo(x * 36 - (x - y) * 6, y * 36 - (y + x) * 6); c.lineTo(x * 36, y * 36); c.lineTo(x * 36 - (x + y) * 6, y * 36 - (y - x) * 6); c.stroke(); }; c.strokeStyle = INK; c.lineWidth = 6; go(); c.strokeStyle = '#ffe08a'; c.lineWidth = 3; go(); }
        this.put(c, pic(th.k), -24, -24, 48, 52); c.restore();
      } else if (th.k === 'bell') {
        const a = swing(th, g.tick); c.strokeStyle = INK; c.lineWidth = 3.5; c.beginPath(); c.moveTo(th.x, th.y); c.lineTo(s.x, s.y); c.stroke(); c.strokeStyle = '#d8b35a'; c.lineWidth = 1.6; c.stroke();
        c.save(); c.translate(s.x, s.y); c.rotate(-a + (age < 0.6 ? Math.sin(age * 40) * 0.6 * (0.6 - age) : 0)); this.put(c, pic('bell'), -24, -24, 48, 52); c.restore();
      } else if (th.k === 'ice' && (!s.gone || s.fall)) this.put(c, pic(`ice-${th.len}`), th.x - 10, (s.fall || th.y) - 3, 20, th.len + 8);
    });
  }
  /** Every face in lights shuts one eye, just once. */
  private wink(c: CanvasRenderingContext2D, g: Game) {
    const eyes = g.bulbs.filter(b => b.eye); if (!eyes.length) return;
    const x = Math.max(...eyes.map(b => b.x)), one = eyes.filter(b => b.x > x - (eyes.length < 9 ? 5 : 72)), xs = one.map(b => b.x), ys = one.map(b => b.y), a = Math.min(...xs) - 3, d = Math.max(...xs) + 3, y = (Math.min(...ys) + Math.max(...ys)) / 2;
    c.fillStyle = '#23284a'; for (const b of one) { c.beginPath(); c.arc(b.x, b.y, 11, 0, TAU); c.fill(); } c.strokeStyle = COLOURS[one[0].c]; c.lineWidth = 6; c.beginPath(); c.moveTo(a - 4, y); c.quadraticCurveTo((a + d) / 2, y + 14, d + 4, y); c.stroke();
  }
  /** Wind, warm air and the pull of a moon can be seen. */
  private air(c: CanvasRenderingContext2D, g: Game, t: number) {
    for (const th of g.level.things) {
      if (th.k === 'wind') {
        const p = windOn(g.tick), dir = Math.sign(th.push); c.fillStyle = `rgba(210,228,255,${0.05 + p * 0.06})`; c.fillRect(th.x, th.y, th.w, th.h); c.strokeStyle = `rgba(255,255,255,${0.16 + p * 0.5})`; c.lineWidth = 1.8; c.beginPath();
        for (let i = 0; i < 12; i++) { const y = th.y + 6 + (i * 53 % (th.h - 12)), len = 5 + p * 22, run = th.w - 28, x = th.x + ((((i * 97 + g.tick / 120 * dir * (60 + i % 3 * 40)) % run) + run) % run); c.moveTo(x, y); c.lineTo(x + len, y); } c.stroke();
        const ax = th.x + th.w / 2, ay = th.y + 13; c.strokeStyle = `rgba(255,255,255,${0.35 + p * 0.5})`; c.lineWidth = 3; c.beginPath(); c.moveTo(ax - 12 * dir, ay); c.lineTo(ax + 12 * dir, ay); c.moveTo(ax + 5 * dir, ay - 6); c.lineTo(ax + 12 * dir, ay); c.lineTo(ax + 5 * dir, ay + 6); c.stroke();
      } else if (th.k === 'warm') {
        const w = c.createLinearGradient(0, th.y, 0, th.y - th.h); w.addColorStop(0, '#ffb05a55'); w.addColorStop(1, '#ffb05a00'); c.fillStyle = w; c.fillRect(th.x - 22, th.y - th.h, 44, th.h); c.lineWidth = 2;
        for (let i = 0; i < 4; i++) { const a = (t * 0.45 + i / 4) % 1, y = th.y - a * th.h; c.strokeStyle = `rgba(255,226,190,${0.55 * (1 - a)})`; c.beginPath(); c.moveTo(th.x - 12, y); c.quadraticCurveTo(th.x - 6, y - 7, th.x, y); c.quadraticCurveTo(th.x + 6, y + 7, th.x + 12, y); c.stroke(); }
      } else if (th.k === 'moon') { c.lineWidth = 1.5; for (const q of [(t * 0.6) % 1, (t * 0.6 + 0.5) % 1]) { c.strokeStyle = `rgba(255,230,160,${0.35 * (1 - q) * Math.min(1, q * 4)})`; c.beginPath(); c.arc(th.x, th.y, 105 - q * 85, 0, TAU); c.stroke(); } }
      else if (th.k === 'door') { c.strokeStyle = '#ffe6a833'; c.lineWidth = 2; c.setLineDash([2, 9]); c.beginPath(); c.moveTo(th.x, th.y); c.lineTo(th.x2, th.y2); c.stroke(); c.setLineDash([]); }
    }
  }
  private dog(c: CanvasRenderingContext2D, g: Game, t: number) {
    const d = g.dog, half = DOGS[d.who].width / 2, party = this.won > 0.4, glad = party || d.happy > 0, jump = glad ? Math.abs(Math.sin(t * 7)) * 8 : 0, moving = d.speed > 12 || party;
    c.fillStyle = '#0003'; c.beginPath(); c.ellipse(d.x + d.dir * 14, 545, half + 24, 4, 0, 0, TAU); c.fill();
    c.save(); c.translate(d.x, RIM - jump); c.scale(d.dir, 1); this.put(c, pic(`dog-${moving ? [0, 1, 0, 2][Math.floor(t * (3 + d.speed / 22)) % 4] : 0}${glad ? 1 : 0}`), -half - 16, -36, half * 2 + 66, 92); c.restore();
  }
  private line(c: CanvasRenderingContext2D, path: Pt[], colour: string) {
    const dots: Pt[] = []; let run = 0, next = 14;
    for (let k = 1; k < path.length; k++) { const [x, y] = path[k - 1], [x2, y2] = path[k], d = Math.hypot(x2 - x, y2 - y); if (d > 60) { next = run + 13; continue; } while (run + d >= next) { const f = (next - run) / d; dots.push([x + (x2 - x) * f, y + (y2 - y) * f]); next += 13; } run += d; }
    dots.forEach(([x, y], i) => { c.globalAlpha = 1 - 0.55 * i / dots.length; c.fillStyle = INK; c.beginPath(); c.arc(x, y, 3.8, 0, TAU); c.fill(); c.fillStyle = colour; c.beginPath(); c.arc(x, y, 2.5, 0, TAU); c.fill(); }); c.globalAlpha = 1;
  }
  private cat(c: CanvasRenderingContext2D, g: Game, dt: number, look: Look) {
    this.blink -= dt; if (this.blink < -0.13) { this.blink = 1.6 + Math.random() * 4; this.blep = Math.random() < 0.45; } if (this.swat > 0) this.swat -= dt;
    const asleep = look.idle > 14 && !g.flight.length && !g.over, mood = asleep || this.blink < 0 || this.won > 0.5 ? 'shut' : this.blep && hasTongue(g.cat) ? 'blep' : 'head', up = this.swat > 0 ? Math.sin(this.swat / 0.28 * Math.PI) * 1.3 : 0;
    this.put(c, pic(`cat-${mood}`), 200 - 72 * CAT, 50 - 88 * CAT + (asleep ? Math.sin(this.t * 2) * 0.6 : 0), 146 * CAT, 114 * CAT);
    if (!g.flight.length && !g.over && g.balls > 0) { const r = (look.trick && g.cat === 'toby' ? 11 : R) * 1.22; c.save(); c.translate(FROM.x, FROM.y); c.rotate(look.angle * 0.8); this.put(c, pic(look.trick ? 'trick' : 'yarn'), -r, -r, r * 2, r * 2); c.restore(); }
    const lean = Math.max(-0.5, Math.min(0.5, look.angle * 0.35)) * 0.4, right = look.angle >= 0, arm = (x: number, a: number) => { c.save(); c.translate(x, 51); c.rotate(asleep ? 0 : a); this.put(c, pic('paw'), -14 * CAT, -10 * CAT, 28 * CAT, 48 * CAT); c.restore(); };
    arm(185, -0.18 - lean - (right ? up : 0)); arm(215, 0.18 - lean + (right ? 0 : up));
    if (asleep) { c.fillStyle = '#fff6dc'; c.textAlign = 'center'; for (let i = 0; i < 3; i++) { const a = (this.t * 0.35 + i / 3) % 1; c.globalAlpha = Math.sin(a * Math.PI) * 0.9; c.font = `900 ${8 + a * 7}px ${FONT}`; c.fillText('z', 236 + a * 16, 30 - a * 20); } c.globalAlpha = 1; }
  }
  private yarn(c: CanvasRenderingContext2D, g: Game, dt: number) {
    this.spin += dt * 7;
    for (const b of g.flight) {
      const tail = this.trails.get(b) ?? []; this.trails.set(b, tail); const end = tail.at(-1), gone = end ? Math.hypot(end[0] - b.x, end[1] - b.y) : 99; if (gone > 70) tail.length = 0; if (gone > 5) tail.push([b.x, b.y]); if (tail.length > 22) tail.shift();
      c.strokeStyle = g.trick ? YARN[g.cat] : '#ff9fac'; c.lineWidth = 1.8; for (let i = 1; i < tail.length; i++) { c.globalAlpha = i / tail.length * 0.75; c.beginPath(); c.moveTo(...tail[i - 1]); c.lineTo(...tail[i]); c.stroke(); } c.globalAlpha = b.ghost ? 0.6 : 1;
      const r = b.r * 1.22; c.save(); c.translate(b.x, b.y); c.rotate(this.spin * Math.sign(b.vx || 1)); this.put(c, pic(g.trick ? 'trick' : 'yarn'), -r, -r, r * 2, r * 2); c.restore(); c.globalAlpha = 1;
    }
  }
  private dust(c: CanvasRenderingContext2D, dt: number) {
    for (const b of this.bits) {
      b.life += dt; const f = b.life / b.max; if (f < 0 || f >= 1) continue; b.x += b.vx * dt; b.y += b.vy * dt; if (b.k === 'spark' || b.k === 'fluff') b.vy += 160 * dt; c.globalAlpha = b.k === 'text' ? Math.min(1, (1 - f) * 3) : 1 - f;
      if (b.k === 'ring') { c.strokeStyle = b.c; c.lineWidth = 2.5; c.beginPath(); c.arc(b.x, b.y, b.size + f * 20, 0, TAU); c.stroke(); } else if (b.k === 'text') { c.font = `900 ${b.size}px ${FONT}`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineWidth = 4.5; c.strokeStyle = INK; c.strokeText(b.text!, b.x, b.y); c.fillStyle = b.c; c.fillText(b.text!, b.x, b.y); } else { c.fillStyle = b.c; c.beginPath(); c.arc(b.x, b.y, b.size, 0, TAU); c.fill(); }
    }
    c.globalAlpha = 1; this.bits = this.bits.filter(b => b.life < b.max);
  }
}
