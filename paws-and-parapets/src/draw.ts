// Draws one battle on a canvas: still background once, then everything that moves, back to front by how far down it stands.
import { FOES, HEROES } from './data.ts';
import type { FoeId, HeroId } from './data.ts';
import { heroPart, HERO_BOX, sticksOut } from './art-heroes.ts';
import type { HeroPart } from './art-heroes.ts';
import { foeArt, GULL_WING, LEAF, WING } from './art-foes.ts';
import { DOOR, GATE_ART, HAT_ART, HEAP, keepArt, LIGHTHOUSE, spotArt } from './art-world.ts';
import { endlessKinds, H, LETTER, W, waveText } from './maps.ts';
import type { GameMap } from './maps.ts';
import { INK, paintGround, thingWants } from './ground.ts';
import { pointAt } from './path.ts';
import { pic, stock } from './sprites.ts';
import type { Want } from './sprites.ts';
import { beamAt, BEAM, buried, covered, flooded, GATE, gust, heroAt, pathsOf, postOf, reach, spotKind, stats, statsOf } from './sim.ts';
import type { Battle, Event, FoeUnit, HeroUnit } from './sim.ts';

const calm = matchMedia('(prefers-reduced-motion: reduce)');
const HERO_W = 62, SCALE = 0.5;
type Bit = { x: number; y: number; vx: number; vy: number; g: number; life: number; age: number; size: number; color: string; shape: 'dot' | 'star' | 'puff' | 'note' | 'heart' | 'z' };
type Ghost = { id: FoeId; x: number; y: number; dir: number; age: number; life: number; size: number; exit: 'run' | 'sleep' | 'poof' };
type Text = { x: number; y: number; text: string; age: number; color: string; size: number; d20?: boolean };
type Ring = { x: number; y: number; r: number; age: number; life: number; color: string; fill?: boolean };
type Look = { x: number; y: number; dir: number; px: number; walk: number; said?: number };
export type Aim = { spot: number; cls?: HeroId; hero?: HeroUnit; branch?: 0 | 1; moving?: boolean; spell?: { x: number; y: number }; hint?: number };

export class Stage {
  c: CanvasRenderingContext2D; s = 1; ox = 0; oy = 0; w = 0; h = 0; dpr = 1; t = 0; ready = false;
  private back = document.createElement('canvas'); private bits: Bit[] = []; private ghosts: Ghost[] = []; private texts: Text[] = []; private rings: Ring[] = []; private zaps: { pts: { x: number; y: number }[]; age: number }[] = [];
  private looks = new WeakMap<object, Look>(); private shake = 0; private keepHit = -9; private dark = 0; bubble: { h: HeroUnit; text: string; left: number } | null = null; private quiet = 4;
  private map: GameMap; canvas: HTMLCanvasElement;
  private tides = new Map<number, [number, number]>(); private lobs: { x: number; y: number; tx: number; ty: number; age: number; color: string }[] = [];
  constructor(canvas: HTMLCanvasElement, map: GameMap) { this.canvas = canvas; this.map = map; this.c = canvas.getContext('2d')!; }

  /** Fits the map to the space, and makes the pictures at that size. */
  async fit(foes: FoeId[], heroes: HeroId[], flag = 0, style = 0) {
    const box = this.canvas.parentElement!.getBoundingClientRect(); if (box.width < 10 || box.height < 10) return;
    this.w = box.width; this.h = box.height; this.dpr = Math.min(devicePixelRatio || 1, 2); this.s = Math.min(this.w / W, this.h / (H + 24), 1.5); this.ox = (this.w - W * this.s) / 2; this.oy = (this.h - H * this.s) / 2 + 8 * this.s; // a little more room above, for hats
    this.canvas.width = Math.round(this.w * this.dpr); this.canvas.height = Math.round(this.h * this.dpr);
    const wants: Want[] = [], hb: Want['box'] = [HERO_BOX.x, HERO_BOX.y, HERO_BOX.w, HERO_BOX.h];
    for (const id of heroes) {
      for (const p of ['body', 'head', 'shut', 'arm', ...(sticksOut(id) ? ['blep'] : [])] as HeroPart[]) wants.push({ key: `${id}-${p}`, art: heroPart(id, p), box: hb, width: HERO_W });
      for (const b of [-1, 0, 1]) wants.push({ key: `${id}-back${b}`, art: heroPart(id, 'back', b), box: hb, width: HERO_W });
    }
    for (const id of new Set([...foes, ...foes.flatMap(f => FOES[f].into ?? []), 'dust' as FoeId])) for (const shut of [false, true]) wants.push({ key: `foe-${id}${shut ? '-shut' : ''}`, art: foeArt(id, shut), box: [-4, -8, 108, 108], width: FOES[id].size * 1.15 });
    wants.push({ key: 'wing-pigeon', art: WING, box: [-4, -8, 108, 108], width: 48 }, ...(foes.includes('gull') ? [{ key: 'wing-gull', art: GULL_WING, box: [-4, -8, 108, 108], width: 50 } as Want] : []), { key: 'hat', art: HAT_ART, box: [-2, 2, 52, 36], width: 26 }, { key: 'leaf', art: LEAF, box: [-2, 0, 104, 104], width: 40 }, { key: 'keep', art: keepArt(flag), box: [-4, -8, 128, 128], width: 104 });
    for (const k of ['plain', 'perch', 'sun', 'catnip', 'dim'] as const) wants.push({ key: `spot-${k}`, art: spotArt(k, this.map.region, style), box: [-4, -4, 88, 88], width: 62 });
    const m = this.map; if (m.kinds && Object.values(m.kinds).includes('moon')) wants.push({ key: 'spot-moon', art: spotArt('moon', m.region), box: [-4, -4, 88, 88], width: 62 });
    if (m.buried) wants.push({ key: 'heap', art: HEAP, box: [-4, -4, 88, 88], width: 68 }); if (m.beam) wants.push({ key: 'light', art: LIGHTHOUSE, box: [-2, -2, 74, 120], width: 66 });
    if (m.hides === 'doors') wants.push({ key: 'door', art: DOOR, box: [-2, -4, 64, 88], width: 46 }); if (m.opens) wants.push({ key: 'gate', art: GATE_ART, box: [-2, -2, 74, 62], width: 58 });
    wants.push(...thingWants(m));
    if (!await stock(wants, this.dpr * this.s)) return;
    this.back.width = this.canvas.width; this.back.height = this.canvas.height;
    const b = this.back.getContext('2d')!; this.space(b); paintGround(b, this.map, { l: -this.ox / this.s, t: -this.oy / this.s, r: (this.w - this.ox) / this.s, b: (this.h - this.oy) / this.s });
    this.ready = true;
  }
  close() { this.ready = false; this.back.width = this.back.height = 0; this.canvas.width = this.canvas.height = 0; }
  private space(c: CanvasRenderingContext2D) { const k = this.dpr * this.s; c.setTransform(k, 0, 0, k, this.ox * this.dpr, this.oy * this.dpr); }
  toMap(x: number, y: number) { const r = this.canvas.getBoundingClientRect(); return { x: (x - r.left - this.ox) / this.s, y: (y - r.top - this.oy) / this.s }; }
  /** The cushion under a finger. The whole cat counts, and blockers can be tapped where they stand. */
  spotAt(g: Battle, x: number, y: number): number {
    let best = -1, near = 1e9;
    g.map.spots.forEach(([sx, sy], i) => {
      const h = heroAt(g, i), pts = [[sx, sy, 34]]; if (h) { pts.push([sx, sy - 20, 28]); if (h.cls === 'fighter') pts.push([h.px, h.py - 14, 26]); }
      for (const [a, b, r] of pts) { const d = Math.hypot(x - a, y - b); if (d < r && d < near) { near = d; best = i; } }
    });
    return best;
  }
  private look(o: object, x: number, y: number) { let l = this.looks.get(o); if (!l) this.looks.set(o, l = { x, y, dir: 1, px: x, walk: 0 }); return l; }
  private puff(x: number, y: number, n: number, colors: string[], shape: Bit['shape'] = 'dot', speed = 60, up = 30) {
    if (calm.matches) n = Math.ceil(n / 3);
    for (let i = 0; i < n && this.bits.length < 220; i++) { const a = Math.random() * 6.3, v = speed * (0.4 + Math.random() * 0.8); this.bits.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - up, g: shape === 'dot' || shape === 'star' ? 130 : -12, life: 0.4 + Math.random() * 0.4, age: 0, size: shape === 'puff' ? 7 + Math.random() * 6 : 2.5 + Math.random() * 2.5, color: colors[i % colors.length], shape }); }
  }
  say(h: HeroUnit, text: string) { this.bubble = { h, text, left: 2.8 }; this.quiet = 11 + Math.random() * 9; }
  /** Turns what happened in the battle into things to look at. */
  show(e: Event) {
    const c = (id: string) => HEROES[id as HeroId]?.color ?? '#ee7fa5';
    switch (e.k) {
      case 'hit': this.puff(e.x, e.y - 12, e.crit ? 8 : 3, [c(e.by), '#fff6df'], e.crit ? 'star' : 'dot', e.crit ? 90 : 45); if (e.crit) this.texts.push({ x: e.x, y: e.y - 34, text: '20', age: 0, color: '#f3c04b', size: 12, d20: true }); break;
      case 'burst': this.rings.push({ x: e.x, y: e.y, r: e.r, age: 0, life: 0.35, color: e.by === 'storm' ? '#ee7fa5' : c(e.by), fill: true }); this.puff(e.x, e.y, e.by === 'storm' ? 26 : 9, e.by === 'artificer' ? ['#ffe08a', '#e2607a', '#6fe0cd'] : ['#ee7fa5', '#fbc4d6', c(e.by)], e.by === 'artificer' ? 'star' : 'dot', e.r * 2.2); if (e.by === 'storm') this.shake = 0.35; break;
      case 'zap': this.zaps.push({ pts: e.pts, age: 0 }); break;
      case 'spin': this.rings.push({ x: e.h.x, y: e.h.y, r: e.r, age: 0, life: 0.3, color: '#ffe0b0' }); break;
      case 'push': this.puff(e.x, e.y - 8, 4, ['#fff6df'], 'puff', 40, 4); break;
      case 'beat': {
        const l = this.look(e.e, e.e.x, e.e.y), exit = e.e.foe.exit; this.texts.push({ x: e.e.x, y: e.e.y - 24, text: `+${e.coins}`, age: 0, color: '#ffe08a', size: 12 });
        if (exit === 'poof') this.puff(e.e.x, e.e.y - 10, 6, e.e.foe.id === 'laser' ? ['#ff8a7e', '#ffd2c9'] : ['#e8e0d8', '#cbc4bd'], 'puff', 50, 8);
        if (exit !== 'poof') this.ghosts.push({ id: e.e.foe.id, x: e.e.x, y: e.e.y, dir: l.dir, age: 0, life: e.e.foe.boss ? 2.8 : exit === 'run' ? 0.9 : 1.2, size: e.e.foe.size, exit });
        if (e.e.foe.boss) { this.puff(e.e.x, e.e.y - 40, 12, ['#f08a9b', '#e2607a'], 'heart', 60, 30); this.shake = 0.3; } break;
      }
      case 'leak': this.keepHit = this.t; this.shake = 0.3; this.puff(e.e.x, e.e.y - 20, 8, ['#e2607a'], 'heart', 60, 40); this.texts.push({ x: e.e.x, y: e.e.y - 60, text: `-${e.lives}`, age: 0, color: '#ff9aa8', size: 18 }); break;
      case 'bark': this.rings.push({ x: e.e.x, y: e.e.y - 20, r: 100, age: 0, life: 0.6, color: '#fff' }); this.texts.push({ x: e.e.x, y: e.e.y - 72, text: 'BOOF!', age: 0, color: '#fff', size: 19 }); this.shake = 0.25; break;
      case 'snack': this.texts.push({ x: e.e.x, y: e.e.y - 76, text: 'snack!', age: 0, color: '#fff', size: 15 }); break;
      case 'cloak': this.texts.push({ x: e.e.x, y: e.e.y - 76, text: 'where did...?', age: 0, color: '#d6cdea', size: 14 }); this.puff(e.e.x, e.e.y - 20, 8, ['#4b4668', '#2f2b48'], 'puff', 50, 6); break;
      case 'hat': this.puff(e.e.x, e.e.y - e.e.foe.size, e.e.hat ? 2 : 7, ['#d9ab6e', '#efd9a4'], 'dot', 60); break;
      case 'zoom': this.texts.push({ x: e.e.x, y: e.e.y - e.e.foe.size, text: 'zoomies!', age: 0, color: '#ffb27a', size: 12 }); break;
      case 'call': this.rings.push({ x: e.e.x, y: e.e.y - 20, r: 70, age: 0, life: 0.7, color: '#ffe08a' }); this.texts.push({ x: e.e.x, y: e.e.y - 80, text: e.shook ? 'shakes it all off!' : 'calls some friends!', age: 0, color: '#ffe08a', size: 15 }); break;
      case 'nap': this.texts.push({ x: e.h.px, y: e.h.py - 40, text: 'nap time', age: 0, color: '#cfe4ff', size: 13 }); break;
      case 'wake': this.texts.push({ x: e.h.px, y: e.h.py - 40, text: 'back on duty', age: 0, color: '#d8f0b8', size: 13 }); break;
      case 'lull': this.rings.push({ x: e.h.x, y: e.h.y, r: e.r, age: 0, life: 0.8, color: '#9fd4e0' }); break;
      case 'life': this.puff(e.h.x, e.h.y - 30, 8, ['#e2607a'], 'heart', 50, 40); this.texts.push({ x: e.h.x, y: e.h.y - 56, text: '+1 life', age: 0, color: '#ffc2cd', size: 15 }); break;
      case 'yawn': this.dark = 1; break;
      case 'cold': case 'ink': case 'splash': for (const p of e.at) this.lobs.push({ x: e.e.x, y: e.e.y - 40, tx: p.x, ty: p.y - 16, age: 0, color: e.k === 'cold' ? '#f4fbff' : e.k === 'ink' ? '#4a4560' : '#8fd0e6' }); this.texts.push({ x: e.e.x, y: e.e.y - 82, text: e.k === 'cold' ? 'brrr!' : e.k === 'ink' ? 'splat!' : 'SPLASH!', age: 0, color: e.k === 'ink' ? '#dbe6a0' : '#e4f4ff', size: 17 }); break;
      case 'foam': this.rings.push({ x: e.e.x, y: e.e.y - 20, r: 130, age: 0, life: 0.7, color: '#eaf7ff' }); this.puff(e.e.x, e.e.y - 60, 14, ['#eaf7ff', '#cfe9f5'], 'puff', 90, 10); break;
      case 'ring': this.rings.push({ x: e.e.x, y: e.e.y - 20, r: 85, age: 0, life: 0.6, color: '#ffe08a' }); this.texts.push({ x: e.e.x, y: e.e.y - 54, text: 'BRRRING!', age: 0, color: '#ffe08a', size: 13 }); break;
      case 'squawk': this.texts.push({ x: e.e.x, y: e.e.y - 72, text: 'MINE!', age: 0, color: '#fff', size: 13 }); break;
      case 'tired': this.texts.push({ x: e.e.x, y: e.e.y - e.e.foe.size, text: 'puffed out', age: 0, color: '#cfe4ff', size: 12 }); break;
      case 'guard': this.rings.push({ x: e.h.x, y: e.h.y - 18, r: 26, age: 0, life: 0.5, color: '#ffe08a' }); this.puff(e.h.x, e.h.y - 24, 5, ['#fff6df', '#8fd0f0'], 'star', 50); break;
      case 'bake': this.texts.push({ x: e.h.x, y: e.h.y - 56, text: `+${e.coins} biscuits`, age: 0, color: '#ffe08a', size: 14 }); this.puff(e.h.x, e.h.y - 30, 6, ['#eba65c', '#f6d9a0'], 'dot', 60, 40); break;
      case 'dig': this.puff(e.x, e.y, 18, ['#ffffff', '#dcebf6'], 'puff', 80, 30); break;
      case 'attack': if (e.h.cls === 'bard') this.puff(e.h.x + 8, e.h.y - 40, 1, ['#fff6df', '#ffe08a'], 'note', 18, 30); break;
    }
  }
  sparkle(x: number, y: number) { this.puff(x, y - 20, 16, ['#f3c04b', '#fff6df', '#a5e0d6'], 'star', 90); }

  frame(g: Battle, dt: number, aim: Aim | null, live: boolean) {
    if (!this.ready) return;
    this.t += dt; const c = this.c, t = this.t;
    c.setTransform(1, 0, 0, 1, 0, 0); c.drawImage(this.back, 0, 0); this.space(c);
    this.shake = Math.max(0, this.shake - dt); if (this.shake > 0 && !calm.matches) c.translate(Math.sin(t * 90) * this.shake * 9, Math.cos(t * 77) * this.shake * 7);
    c.lineJoin = c.lineCap = 'round';
    this.wetGround(g, c); this.special(g, c);
    for (const p of g.patches) this.brambles(c, p.x, p.y, p.r, p.left, p.ivy);
    this.glow(g, c, aim); this.cushions(g, c, aim);
    // everything standing, sorted by its feet
    const things: { y: number; go: () => void }[] = [], end = g.paths[0].pts.at(-1)!;
    things.push({ y: end.y + 26, go: () => { const k = pic('keep'); if (!k) return; const hit = Math.max(0, 1 - (t - this.keepHit) / 0.4), w = 100; c.save(); c.translate(end.x, end.y + 28); if (hit && !calm.matches) c.rotate(Math.sin(t * 50) * 0.05 * hit); c.drawImage(k, -w / 2, -w + 4, w, w); c.restore(); } });
    this.fixtures(g, c, things);
    for (const h of g.heroes) { const l = this.heroPlace(h, dt); things.push({ y: l.y, go: () => this.hero(c, h, l, aim, g) }); }
    for (const e of g.foes) if (!e.under) things.push({ y: e.y, go: () => this.foe(c, e, dt, live) });
    for (const m of g.mice) { // it hops from the cat to the path
      const l = this.look(m, m.by.px, m.by.py - 6), k = Math.min(1, (l.walk += dt) / 0.35), x = l.x + (m.x - l.x) * k, y = l.y + (m.y - l.y) * k; things.push({ y, go: () => this.mouse(c, x, y - Math.sin(k * Math.PI) * 14, m.bump ? 1.9 : 1, m.id) }); }
    this.ghosts = this.ghosts.filter(o => (o.age += dt) < o.life); for (const o of this.ghosts) things.push({ y: o.y, go: () => this.ghost(c, o, dt) });
    things.sort((a, b) => a.y - b.y).forEach(o => o.go());
    for (const s of g.shots) this.shot(c, s.x, s.y, Math.atan2(s.ty - s.y, s.tx - s.x), s.kind);
    this.effects(c, dt); this.range(g, c, aim);
    if (g.map.region === 2) { c.fillStyle = 'rgba(28,24,72,.16)'; c.fillRect(-900, -900, 2600, 2600); }
    this.dark = Math.max(0, this.dark - dt / 1.2); if (this.dark > 0) { c.fillStyle = `rgba(70,90,150,${this.dark * 0.35})`; c.fillRect(-900, -900, 2600, 2600); }
    for (const x of this.texts) this.words(c, x, dt); this.texts = this.texts.filter(x => x.age < 1);
    this.chatter(g, c, dt, live);
  }
  private wetGround(g: Battle, c: CanvasRenderingContext2D) {
    const s = g.map.sprinkler; if (!s || g.t % 9 >= 4.5) return;
    c.fillStyle = 'rgba(110,190,230,.28)'; c.beginPath(); c.arc(s.x, s.y, s.r, 0, 7); c.fill(); c.strokeStyle = 'rgba(225,245,255,.9)'; c.lineWidth = 2;
    for (let i = 0; i < 16; i++) { const a = i * 2.4 + this.t * 1.7, d = ((this.t * 70 + i * 37) % 95); const x = s.x + 18 + Math.cos(a) * d, y = s.y - 18 + Math.sin(a) * d * 0.7 - Math.sin(d / 95 * 3.14) * 24; if (Math.hypot(x - s.x, y - s.y) > s.r + 12) continue; c.beginPath(); c.moveTo(x, y); c.lineTo(x + Math.cos(a) * 5, y + Math.sin(a) * 4 + 3); c.stroke(); }
  }
  /** What the newer places have on the ground: the tide, the light, soft patches and the wind. */
  private special(g: Battle, c: CanvasRenderingContext2D) {
    const m = g.map, t = calm.matches ? 0 : this.t;
    if (m.tide) g.paths.forEach((p, way) => {
      if (!flooded(g, way)) return; const others = g.paths.filter((_, i) => i !== way), shared = (q: { x: number; y: number }) => others.some(o => o.pts.some(r => Math.hypot(r.x - q.x, r.y - q.y) < 34));
      let ends = this.tides.get(way); if (!ends) { let a = 0, b = p.pts.length - 1; while (a < b && shared(p.pts[a])) a++; while (b > a && shared(p.pts[b])) b--; this.tides.set(way, ends = [a, b]); }
      const [a, b] = ends;
      for (const [w, col] of [[50, 'rgba(236,250,255,.95)'], [44, '#6fbcd3']] as const) { c.strokeStyle = col; c.lineWidth = w; c.beginPath(); for (let i = a; i <= b; i++) c.lineTo(p.pts[i].x, p.pts[i].y); c.stroke(); }
      c.strokeStyle = 'rgba(236,250,255,.85)'; c.lineWidth = 2; for (let i = a + 3; i < b - 2; i += 9) { const q = p.pts[i], x = q.x + Math.sin(t * 1.4 + i) * 4, y = q.y + ((i * 7) % 5 - 2) * 5; c.beginPath(); c.moveTo(x - 8, y); c.quadraticCurveTo(x - 4, y - 4, x, y); c.quadraticCurveTo(x + 4, y + 4, x + 8, y); c.stroke(); }
    });
    if (m.beam) { // from the foot of the lighthouse outwards, so it shows on the ground
      const { x, y, r } = m.beam, a = beamAt(g), f = c.createRadialGradient(x, y, 16, x, y, r); f.addColorStop(0, 'rgba(255,236,150,.75)'); f.addColorStop(1, 'rgba(255,236,150,.28)'); c.fillStyle = f; c.beginPath(); c.moveTo(x, y); c.arc(x, y, r, a - BEAM, a + BEAM); c.closePath(); c.fill();
    }
    for (const z of m.zones ?? []) if (z.kind === 'sleepy') this.zzz(c, z.x - 8, z.y + 14, z.x);
    if (gust(g)) { c.lineWidth = 2.6; for (let i = 0; i < 16; i++) { const k = (this.t * 0.9 + i * 0.37) % 1, y = 26 + (i * 83) % 470, x = -120 + k * 640; c.strokeStyle = `rgba(255,255,255,${0.75 * Math.sin(k * 3.14)})`; c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + 30, y - 7, x + 62, y); if (i % 3 === 0) c.arc(x + 62, y - 7, 7, 1.57, -2.4, true); c.stroke(); } }
  }
  /** What stands there and hides or is hidden by those who walk past. */
  private fixtures(g: Battle, c: CanvasRenderingContext2D, things: { y: number; go: () => void }[]) {
    const m = g.map, stand = (key: string, x: number, y: number, w: number, foot: number, sort = y) => things.push({ y: sort, go: () => { const p = pic(key); if (p) c.drawImage(p, x - w / 2, y - w * p.height / p.width * foot, w, w * p.height / p.width); } });
    m.buried?.forEach(i => { if (buried(g, i)) { const [x, y] = m.spots[i]; stand('heap', x, y + 28, 68, 0.94); } });
    if (m.beam) stand('light', m.beam.x, m.beam.y + 14, 66, 0.95);
    if (m.hides === 'doors') for (const s of m.tunnel!) { const p = pointAt(g.paths[0], s); stand('door', p.x, p.y + 6, 46, 0.92); }
    const quiet = !g.foes.length && !g.queue.length;
    m.opens?.forEach((n, way) => { if (!n || g.wave > n || g.wave === n && quiet) return; const s = g.paths[way].pts.findIndex(q => q.x > 34 && q.x < W - 34 && q.y > 50), p = g.paths[way].pts[s + 3]; stand('gate', p.x, p.y + 22, 58, 0.9);
      things.push({ y: p.y + 23, go: () => { c.font = '900 12px ui-rounded, system-ui'; c.textAlign = 'center'; const w = 54; c.fillStyle = '#fffaf0'; c.strokeStyle = INK; c.lineWidth = 2; c.beginPath(); c.roundRect(p.x - w / 2, p.y - 11, w, 17, 5); c.fill(); c.stroke(); c.fillStyle = INK; c.fillText(`wave ${n + 1}`, p.x, p.y + 1.500); } }); });
  }
  private brambles(c: CanvasRenderingContext2D, x: number, y: number, r: number, left: number, ivy: boolean) {
    const grow = Math.min(1, (3.2 - left) * 5, left * 3); c.save(); c.translate(x, y); c.scale(grow, grow * 0.82); c.globalAlpha = 0.95;
    c.fillStyle = ivy ? 'rgba(120,70,150,.3)' : 'rgba(80,130,50,.32)'; c.beginPath(); c.arc(0, 0, r, 0, 7); c.fill();
    for (const [w, col] of [[5, INK], [2.4, ivy ? '#9a6fc0' : '#7d9a3f']] as const) { c.lineWidth = w; c.strokeStyle = col; c.beginPath(); for (let i = 0; i < 5; i++) { const a = i * 1.257 + x; c.moveTo(Math.cos(a) * r * 0.9, Math.sin(a) * r * 0.9); c.quadraticCurveTo(Math.cos(a + 1) * r * 0.9, Math.sin(a + 1) * r * 0.9, Math.cos(a + 2.2) * r * 0.55, Math.sin(a + 2.2) * r * 0.55); } c.stroke(); }
    for (let i = 0; i < 8; i++) { const a = i * 0.785 + y, d = r * (0.45 + (i % 3) * 0.2); c.fillStyle = i % 2 ? '#a9c65a' : ivy ? '#c08be0' : '#6f9c3c'; c.strokeStyle = INK; c.lineWidth = 1.2; c.beginPath(); c.ellipse(Math.cos(a) * d, Math.sin(a) * d, 5.5, 3.2, a, 0, 7); c.fill(); c.stroke(); }
    c.restore();
  }
  private cushions(g: Battle, c: CanvasRenderingContext2D, aim: Aim | null) {
    const choosing = aim?.moving;
    g.map.spots.forEach(([x, y], i) => {
      const on = aim?.spot === i, free = !heroAt(g, i) && !buried(g, i), pulse = 0.5 + 0.5 * Math.sin(this.t * 4);
      if (free && !on && !g.wave && !choosing && aim?.hint === undefined) { c.fillStyle = `rgba(255,255,255,${0.5 + pulse * 0.3})`; plus(c, x, y - 2, 6); }
      if (free && choosing || aim?.hint === i) { c.strokeStyle = `rgba(255,240,170,${0.5 + pulse * 0.5})`; c.lineWidth = 4; c.beginPath(); c.ellipse(x, y + 3, 35 + pulse * 5, 26 + pulse * 4, 0, 0, 7); c.stroke(); if (choosing) { c.fillStyle = '#fff'; plus(c, x, y - 2, 6); } }
      if (on) { c.strokeStyle = '#fff'; c.lineWidth = 3.5; c.setLineDash([9, 7]); c.lineDashOffset = -this.t * 16; c.beginPath(); c.ellipse(x, y + 3, 36, 26, 0, 0, 7); c.stroke(); c.setLineDash([]); }
    });
    if (aim?.hint !== undefined && aim.spot < 0) { const [x, y] = g.map.spots[aim.hint], b = Math.abs(Math.sin(this.t * 3.4)) * 9; c.fillStyle = '#fff'; c.strokeStyle = INK; c.lineWidth = 2.5; c.beginPath(); c.moveTo(x, y - 22 - b); c.lineTo(x - 12, y - 38 - b); c.lineTo(x - 5, y - 38 - b); c.lineTo(x - 5, y - 54 - b); c.lineTo(x + 5, y - 54 - b); c.lineTo(x + 5, y - 38 - b); c.lineTo(x + 12, y - 38 - b); c.closePath(); c.fill(); c.stroke(); }
  }
  /** Lights up the stretch of path this cat can really hit: bright where everyone is close enough, faint where only some are. What the next level adds is yellow. */
  private glow(g: Battle, c: CanvasRenderingContext2D, aim: Aim | null) {
    const cls = aim?.cls ?? aim?.hero?.cls; if (!aim || aim.spot < 0 || !cls || cls === 'fighter') return;
    const level = aim.hero?.level ?? 1, now = covered(g, cls, aim.spot, (aim.hero ? stats(aim.hero) : statsOf(cls, 1, -1)).range);
    const next = aim.hero && (level < 3 || level === 3 && aim.branch !== undefined) ? covered(g, cls, aim.spot, statsOf(cls, level + 1, aim.branch ?? 0).range) : null;
    const kind = (way: number, i: number) => { const a = now[way][i], b = next?.[way][i] ?? 0; return a === 1 ? 'all' : b === 1 ? 'soon' : a ? 'some' : b ? 'maybe' : ''; };
    const pulse = calm.matches ? 0.5 : 0.5 + 0.5 * Math.sin(this.t * 4), color: Record<string, string> = { all: `rgba(255,255,255,${0.62 + pulse * 0.16})`, some: 'rgba(255,255,255,.3)', soon: `rgba(255,214,90,${0.6 + pulse * 0.16})`, maybe: 'rgba(255,214,90,.3)' };
    c.save(); c.lineCap = 'butt'; c.lineWidth = 30;
    g.paths.forEach((p, way) => { const end = p.pts.length - 1 - Math.round(GATE / 4); /* not over the keep's tunnel */ for (let i = 0; i < end;) { const k = kind(way, i), from = i; while (i < end && kind(way, i) === k) i++; if (!k) continue; c.strokeStyle = color[k]; c.beginPath(); for (let j = from; j <= i; j++) c.lineTo(p.pts[j].x, p.pts[j].y); c.stroke(); } });
    c.restore();
    if (cls === 'conjurer') { const [x, y] = g.map.spots[aim.spot], at = nearestPost(g, x, y); this.leash(c, x, y, at); this.mouse(c, at.x, at.y, 1.3, 0); }
  }
  /** From a cushion to the place on the path that its cat looks after. */
  private leash(c: CanvasRenderingContext2D, x: number, y: number, at: { x: number; y: number }) { c.strokeStyle = INK; c.lineWidth = 6; c.beginPath(); c.moveTo(x, y); c.lineTo(at.x, at.y); c.stroke(); c.strokeStyle = '#fff'; c.lineWidth = 3; c.setLineDash([5, 7]); c.stroke(); c.setLineDash([]); }
  /** Drawn on top of everything, so the reach is always clear before paying. */
  private range(g: Battle, c: CanvasRenderingContext2D, aim: Aim | null) {
    if (!aim) return;
    if (aim.spell) { const pulse = 3 * Math.sin(this.t * 8); c.fillStyle = 'rgba(238,127,165,.28)'; c.strokeStyle = '#fff'; c.lineWidth = 3; c.setLineDash([10, 7]); c.beginPath(); c.arc(aim.spell.x, aim.spell.y, 66 + pulse, 0, 7); c.fill(); c.stroke(); c.setLineDash([]); }
    if (aim.spot < 0) return;
    const [x, y] = g.map.spots[aim.spot], cls = aim.cls ?? aim.hero?.cls; if (!cls) return;
    const ring = (r: number, line: string, fill: string, dash: number[]) => { c.beginPath(); c.arc(x, y, r, 0, 7); c.fillStyle = fill; c.fill(); c.strokeStyle = 'rgba(43,42,51,.45)'; c.lineWidth = 5; c.stroke(); c.strokeStyle = line; c.lineWidth = 2.5; c.setLineDash(dash); c.stroke(); c.setLineDash([]); };
    const level = aim.hero?.level ?? 1, now = aim.hero ? stats(aim.hero) : statsOf(cls, 1, -1);
    if (cls === 'fighter') { // blockers matter where they stand
      const at = aim.hero ? { x: aim.hero.px, y: aim.hero.py } : nearestPost(g, x, y); this.leash(c, x, y, at);
      c.fillStyle = 'rgba(147,190,235,.45)'; c.strokeStyle = '#fff'; c.lineWidth = 3; c.beginPath(); c.ellipse(at.x, at.y, 24, 18, 0, 0, 7); c.fill(); c.stroke();
    } else if (cls !== 'conjurer') { // toy mice only run along the nearest path, so a circle would mislead: see glow
      ring(reach(g.map, aim.spot, now.range), '#fff', 'rgba(255,255,255,.16)', []);
      if (aim.hero && level < 4) { const next = statsOf(cls, level + 1, aim.branch ?? 0); if (level < 3 || aim.branch !== undefined) ring(reach(g.map, aim.spot, next.range), '#ffe08a', 'rgba(255,224,138,.06)', [8, 7]); }
    }
    if (aim.cls && !aim.hero) { c.globalAlpha = 0.65 + 0.15 * Math.sin(this.t * 5); const f = aim.cls === 'fighter' ? nearestPost(g, x, y) : { x, y: y + 4 - (spotKind(g.map, aim.spot) === 'perch' ? 8 : 0) }; this.cat(c, aim.cls, f.x, f.y + 4, 1, -1, false, 0, 0); c.globalAlpha = 1; }
  }
  /** Tongues come out for a few seconds now and then, each cat in its own time. */
  private blep(t: number) { const n = Math.floor(t / 8), roll = Math.abs(Math.sin(n * 12.9898) * 43758.5453) % 1; return roll < 0.35 && t % 8 < 4; }
  private heroPlace(h: HeroUnit, dt: number): Look {
    const l = this.look(h, h.x, h.y), out = h.cls === 'fighter', tx = out ? h.px : h.x, ty = out ? h.py + 4 : h.y + 8, d = Math.hypot(tx - l.x, ty - l.y), go = 150 * dt;
    l.walk = d > 2 ? l.walk + dt : 0; if (d > go) { l.x += (tx - l.x) / d * go; l.y += (ty - l.y) / d * go; l.dir = tx > l.x ? 1 : -1; } else { l.x = tx; l.y = ty; }
    return l;
  }
  private cat(c: CanvasRenderingContext2D, id: HeroId, x: number, y: number, dir: number, branch: number, shut: boolean, bob: number, arm: number, sway = 0, blep = false) {
    const w = HERO_W, hh = HERO_BOX.h * SCALE, left = -(50 - HERO_BOX.x) * SCALE, top = -(104 - HERO_BOX.y) * SCALE, put = (k: string) => { const p = pic(k); if (p) c.drawImage(p, left, top, w, hh); };
    c.save(); c.translate(x, y); c.scale(dir, 1); c.save(); c.rotate(sway * 0.5); c.scale(1 + bob * 0.015, 1 - bob * 0.02); put(`${id}-back${branch}`); put(`${id}-body`); c.restore();
    c.save(); c.translate(0, bob * 1.1); c.rotate(sway); put(`${id}-${shut ? 'shut' : blep && sticksOut(id) ? 'blep' : 'head'}`); c.restore();
    const ax = 20 * SCALE, ay = -24 * SCALE; c.save(); c.translate(ax, ay + bob * 0.5); c.rotate(arm); c.translate(-ax, -ay); put(`${id}-arm`); c.restore(); c.restore();
  }
  private hero(c: CanvasRenderingContext2D, h: HeroUnit, l: Look, aim: Aim | null, g: Battle) {
    const t = this.t + h.id * 1.7, still = calm.matches, age = g.t - h.acted, dizzy = h.stun > 0, icy = dizzy && h.cold, nap = h.napping > 0;
    if (age < 0.4 && !l.walk) l.dir = Math.cos(h.aim) < -0.15 ? -1 : 1;
    let y = l.y - (h.cls !== 'fighter' && spotKind(g.map, h.spot) === 'perch' ? 8 : 0), bob = still ? 0 : Math.sin(t * 2.6), arm = 0, sway = h.cls === 'bard' && !still ? Math.sin(t * 3.2) * 0.09 : 0, dir = l.dir, x = l.x;
    c.fillStyle = 'rgba(0,0,0,.2)'; c.beginPath(); c.ellipse(l.x, y, 16, 5.5, 0, 0, 7); c.fill();
    if (l.walk && !still) { y -= Math.abs(Math.sin(l.walk * 14)) * 4; sway += Math.sin(l.walk * 14) * 0.06; }
    if (age < 0.34 && !dizzy) {
      const k = age / 0.34, hit = Math.sin(k * Math.PI);
      if (h.cls === 'barbarian') { dir = Math.cos(k * Math.PI * 4) >= 0 ? l.dir : -l.dir; arm = 0.9; y -= hit * 5; }
      else if (h.cls === 'monk') { x += Math.cos(h.aim) * hit * 9; y += Math.sin(h.aim) * hit * 6; arm = -hit * 0.5; }
      else if (h.cls === 'rogue') { x += Math.cos(h.aim) * hit * 7; y += Math.sin(h.aim) * hit * 5; arm = hit * 1.1; }
      else if (h.cls === 'ranger' || h.cls === 'bard') arm = -hit * 0.12;
      else if (h.cls === 'artificer') { arm = -hit * 0.3; x -= Math.cos(h.aim) * hit * 4; }
      else arm = (k < 0.4 ? -k * 1.2 : hit * 0.75);
    }
    if (h.cls === 'barbarian' && !still) sway += Math.sin(t * 5) * 0.03;
    const shut = nap || dizzy || (t % 4.3) < 0.13 || (h.cls === 'bard' && Math.sin(t * 0.8) > 0.6);
    if (nap) { c.save(); c.translate(x, y - 6); c.rotate(-1.35 * dir); this.cat(c, h.cls, 4, 6, dir, h.branch, true, bob, 0.5); c.restore(); this.zzz(c, x - dir * 26, y - 14); }
    else this.cat(c, h.cls, dizzy && !icy && !still ? x + Math.sin(this.t * 40) * 1.5 : x, y, dir, h.branch, shut, bob, arm, sway, this.blep(this.t + h.id * 31));
    if (h.level > 1) for (let i = 0; i < Math.min(3, h.level - (h.level > 3 ? 1 : 0)); i++) { const px = l.x + (i - (Math.min(3, h.level - (h.level > 3 ? 1 : 0)) - 1) / 2) * 9; star(c, px, l.y + 7, 5, h.level > 3 ? (h.branch ? '#6fe0cd' : '#ffd24a') : '#fff6df'); }
    if (h.cls === 'fighter' && !nap) { const st = stats(h), f = h.stamina / st.stamina!; if (f < 0.99) bar(c, l.x, l.y - 58, 26, f, '#8fc8f0'); }
    if (icy) { c.fillStyle = 'rgba(178,224,246,.6)'; c.strokeStyle = 'rgba(255,255,255,.95)'; c.lineWidth = 2.5; c.beginPath(); c.roundRect(l.x - 21, y - 54, 42, 58, 11); c.fill(); c.stroke(); c.lineWidth = 3; c.beginPath(); c.moveTo(l.x - 13, y - 34); c.lineTo(l.x - 5, y - 45); c.moveTo(l.x - 13, y - 22); c.lineTo(l.x - 9, y - 28); c.stroke(); }
    if (h.inked > 0) { c.fillStyle = '#3a3550'; for (const [a, b, r] of [[-9, -50, 5], [2, -53, 7], [11, -48, 4.5], [-13, -20, 4], [12, -17, 5]]) { c.beginPath(); c.arc(l.x + a, y + b, r, 0, 7); c.fill(); } }
    if (dizzy && !icy) { c.font = '900 17px ui-rounded, system-ui'; c.textAlign = 'center'; outlined(c, '!?', l.x, l.y - 56, '#fff'); }
    if (aim?.hero === h) { c.strokeStyle = '#fff'; c.lineWidth = 2.5; c.beginPath(); c.ellipse(l.x, l.y, 20, 8, 0, 0, 7); c.stroke(); }
  }
  private zzz(c: CanvasRenderingContext2D, x: number, y: number, seed = 0) { c.textAlign = 'center'; for (let i = 0; i < 3; i++) { const k = (this.t * 0.6 + i / 3 + seed * 0.37) % 1; c.globalAlpha = Math.sin(k * 3.14); c.font = `900 ${9 + k * 8}px ui-rounded, system-ui`; outlined(c, 'z', x + 8 + k * 14 + Math.sin(k * 7) * 3, y - k * 26, '#cfe4ff'); } c.globalAlpha = 1; }
  private foe(c: CanvasRenderingContext2D, e: FoeUnit, dt: number, live: boolean) {
    const l = this.look(e, e.x, e.y), f = e.foe, moved = Math.hypot(e.x - l.px, e.y - l.y), dx = e.x - l.px; if (Math.abs(dx) > 0.12) l.dir += ((dx > 0 ? 1 : -1) - l.dir) * Math.min(1, dt * 10);
    l.px = e.x; l.y = e.y; if (live) l.walk += moved * (f.boss ? 0.13 : f.id === 'dust' ? 0.3 : 0.2);
    const asleep = e.stun > 0.05 && e.asleep, still = calm.matches, dir = l.dir >= 0 ? 1 : -1, size = f.size * (1 + e.roll * 0.35), up = f.fly ? 26 + Math.sin(this.t * 3 + e.id) * 3 : 0, hop = still || f.fly || f.id === 'laser' || f.id === 'vacuum' ? 0 : Math.abs(Math.sin(l.walk)) * (f.boss ? 4 : 5), hurt = Math.max(0, 1 - (this.t0(e) / 0.12)), w = size * 1.15;
    c.fillStyle = 'rgba(0,0,0,.2)'; c.beginPath(); c.ellipse(e.x, e.y + 2, size * 0.34, size * 0.11, 0, 0, 7); c.fill();
    c.save(); c.translate(e.x, e.y + 3 - hop - up); const hidden = !e.seen;
    if (hidden && f.boss) c.globalAlpha = 0.22; if (e.s < 14) c.globalAlpha = Math.max(0.1, e.s / 14);
    const togo = pathsOf(this.map)[e.way].len - e.s, inside = Math.max(0, Math.min(1, (GATE + 4 - togo) / 12)); if (inside === 1) { c.restore(); return; } if (inside) c.globalAlpha *= 1 - inside; // into the cardboard tunnel
    c.scale(dir * (1 + hurt * 0.12), 1 - hurt * 0.1); c.rotate((still ? 0 : f.id === 'vacuum' ? Math.sin(this.t * 40) * 0.012 : Math.sin(l.walk) * (f.fly ? 0 : 0.07)) + (e.stun > 0 ? Math.sin(this.t * 3) * 0.08 : 0));
    if (hidden && f.sneaky) { const p = pic('leaf'); if (p) c.drawImage(p, -19, -36, 38, 38); }
    else { const p = pic(`foe-${f.id}${asleep ? '-shut' : ''}`); if (p) c.drawImage(p, -w / 2, -w * 0.945, w, w); if (f.fly) { const wing = pic(`wing-${f.id}`), a = e.stun > 0 ? 0.6 : Math.sin(this.t * 16 + e.id) * 0.7 - 0.1; if (wing) { const px = (44 + 4) / 108 * w - w / 2, py = (52 + 8) / 108 * w - w * 0.945; c.translate(px, py); c.rotate(a); c.drawImage(wing, -w / 2 - px, -w * 0.945 - py, w, w); } } }
    c.restore();
    const top = e.y - size * 0.95 - up - 4;
    if (asleep) this.zzz(c, e.x + dir * size * 0.15, top + 8, e.id); else if (e.stun > 0.05) for (let i = 0; i < 3; i++) { const a = this.t * 5 + i * 2.1; star(c, e.x + Math.cos(a) * size * 0.3, top + 6 + Math.sin(a) * 4, 4, '#ffe08a'); }
    if (e.slow > 0 && !f.fly) { c.strokeStyle = '#6f9c3c'; c.lineWidth = 2.5; c.beginPath(); c.arc(e.x, e.y - 2, size * 0.32, 0.3, 2.8); c.stroke(); }
    if (e.hat && !hidden) { const p = pic('hat'); if (p) c.drawImage(p, e.x - 13, top - 5 - hop + (f.id === 'box' ? 8 : 0), 26, 18); }
    if (e.wild) { c.strokeStyle = INK; c.lineWidth = 4.5; for (const pass of [0, 1]) { if (pass) { c.strokeStyle = '#ff9a4a'; c.lineWidth = 2.2; } c.beginPath(); for (const k of [0, 1, 2]) { const bx = e.x - dir * (size * 0.42 + 6), by = e.y - 6 - up - k * size * 0.25; c.moveTo(bx, by); c.lineTo(bx - dir * (10 + 4 * Math.sin(this.t * 22 + k * 2)), by); } c.stroke(); } }
    if (g0(e, this.now)) { c.strokeStyle = '#ffe08a'; c.lineWidth = 3; c.setLineDash([6, 6]); c.lineDashOffset = this.t * 30; c.beginPath(); c.ellipse(e.x, e.y - size * 0.35, size * 0.62, size * 0.55, 0, 0, 7); c.stroke(); c.setLineDash([]); }
    if (e.foam && !hidden) for (let i = 0; i < 5; i++) { const a = i * 1.257 + this.t * 0.8, x = e.x + Math.cos(a) * size * 0.42, y = e.y - up - size * 0.4 + Math.sin(a) * size * 0.4; c.fillStyle = 'rgba(234,247,255,.6)'; c.strokeStyle = '#fff'; c.lineWidth = 1.8; c.beginPath(); c.arc(x, y, 5 + i % 3 * 1.500, 0, 7); c.fill(); c.stroke(); }
    if (this.now < e.tired && !e.wild) { const k = (this.t * 1.3 + e.id) % 1; c.fillStyle = `rgba(150,210,240,${1 - k})`; for (const s of [-1, 1]) { c.beginPath(); c.arc(e.x + s * (size * 0.3 + k * 8), top + 10 - k * 7, 3, 0, 7); c.fill(); } }
    if (e.mark) { c.strokeStyle = '#ffd24a'; c.lineWidth = 2.6; c.beginPath(); c.ellipse(e.x, top + 2, 9, 3.4, 0, 0, 7); c.stroke(); }
    if (e.hp < e.max && !f.boss && !hidden) bar(c, e.x, top - (e.hat ? 17 : 5), Math.max(20, size * 0.55), e.hp / e.max, '#ff8a7e');
  }
  private now = 0; private t0(e: FoeUnit) { return this.now - e.hitAt; }
  /** The battle clock, so hits flash in step with it. */
  clock(t: number) { this.now = t; }
  private mouse(c: CanvasRenderingContext2D, x: number, y: number, k: number, id: number) {
    const j = calm.matches ? 0 : Math.sin(this.t * 30 + id) * 0.8; c.save(); c.translate(x, y + j); c.scale(k, k); c.strokeStyle = INK; c.lineWidth = 2;
    c.beginPath(); c.moveTo(9, 0); c.quadraticCurveTo(18, -2, 16, -9); c.stroke(); c.fillStyle = k > 1 ? '#f3c04b' : '#b7bcc8'; c.beginPath(); c.moveTo(-12, 2); c.quadraticCurveTo(-8, -12, 4, -10); c.quadraticCurveTo(11, -8, 11, 2); c.closePath(); c.fill(); c.stroke();
    c.fillStyle = '#f0a9b6'; c.beginPath(); c.arc(-1, -11, 4, 0, 7); c.fill(); c.stroke(); c.fillStyle = INK; c.beginPath(); c.arc(-6, -4, 1.4, 0, 7); c.fill(); c.save(); c.translate(6, -11); c.scale(Math.cos(this.t * 9), 1); c.strokeStyle = '#e6b84c'; c.beginPath(); c.moveTo(0, 1); c.lineTo(0, -4); c.moveTo(-4, -6); c.lineTo(4, -6); c.stroke(); c.restore(); c.restore();
  }
  /** Beaten, never hurt: they run off, nod off, or go up in fluff. */
  private ghost(c: CanvasRenderingContext2D, o: Ghost, dt: number) {
    const p = pic(`foe-${o.id}${o.exit === 'sleep' && o.age > 0.15 ? '-shut' : ''}`), k = o.age / o.life, w = o.size * 1.15, boss = FOES[o.id].boss; if (!p) return;
    const fade = Math.min(1, (1 - k) * 3), away = o.x < W / 2 ? -1 : 1; c.save(); c.globalAlpha = fade;
    if (o.exit === 'run') {
      if (o.age > 0.25) o.x += away * (boss ? 150 : 190) * dt; if (FOES[o.id].fly) o.y -= 130 * dt;
      if (boss) { const bx = o.x + away * (46 + Math.sin(o.age * 6) * 5), by = o.y - 6 - Math.abs(Math.sin(o.age * 7)) * 22; c.fillStyle = '#d8e85a'; c.strokeStyle = INK; c.lineWidth = 2.5; c.beginPath(); c.arc(bx, by, 7, 0, 7); c.fill(); c.stroke(); c.strokeStyle = '#fff'; c.lineWidth = 1.6; c.beginPath(); c.arc(bx - 6, by, 6, -0.8, 0.8); c.stroke(); }
      c.translate(o.x, o.y + 3 - Math.abs(Math.sin(o.age * 16)) * 8); c.scale(away, 1); c.drawImage(p, -w / 2, -w * 0.945, w, w); const wing = FOES[o.id].fly && pic(`wing-${o.id}`); if (wing) c.drawImage(wing, -w / 2, -w * 0.945, w, w);
    } else {
      const lie = Math.min(1, o.age * 4); c.translate(o.x, o.y + 2); c.scale(o.dir >= 0 ? 1 : -1, 1); c.rotate(boss ? 0 : lie * 1.35); c.scale(1 + lie * 0.04, 1 - lie * (boss ? 0.3 : 0.05)); c.drawImage(p, -w / 2, -w * 0.945, w, w); c.restore(); c.save(); this.zzz(c, o.x + (o.dir >= 0 ? 1 : -1) * o.size * (boss ? 0.2 : 0.5), o.y - o.size * (boss ? 0.7 : 0.4));
    }
    c.restore();
  }
  private shot(c: CanvasRenderingContext2D, x: number, y: number, a: number, kind: string) {
    c.save(); c.translate(x, y); c.strokeStyle = INK; c.lineWidth = 2;
    if (kind === 'ranger') { c.rotate(a); c.lineWidth = 4; c.beginPath(); c.moveTo(-13, 0); c.lineTo(6, 0); c.stroke(); c.strokeStyle = '#f1e4bd'; c.lineWidth = 1.8; c.stroke(); c.fillStyle = '#dfe7ee'; c.strokeStyle = INK; c.lineWidth = 1.5; c.beginPath(); c.moveTo(11, 0); c.lineTo(4, -4); c.lineTo(4, 4); c.closePath(); c.fill(); c.stroke(); }
    else if (kind === 'artificer') { c.rotate(a); c.fillStyle = '#ffb27a'; for (let i = 0; i < 3; i++) { c.globalAlpha = 0.8 - i * 0.25; c.beginPath(); c.arc(-11 - i * 7, Math.sin(this.t * 40 + i) * 2, 5 - i, 0, 7); c.fill(); } c.globalAlpha = 1; c.fillStyle = '#d8573f'; c.beginPath(); c.moveTo(-9, -5); c.lineTo(5, -5); c.lineTo(13, 0); c.lineTo(5, 5); c.lineTo(-9, 5); c.closePath(); c.fill(); c.stroke(); c.fillStyle = '#fff6df'; c.fillRect(-4, -4, 4, 8); }
    else if (kind === 'wizard') { c.rotate(this.t * 9); c.fillStyle = '#ee7fa5'; c.beginPath(); c.arc(0, 0, 7.5, 0, 7); c.fill(); c.stroke(); c.strokeStyle = '#fbc4d6'; c.lineWidth = 1.5; c.beginPath(); c.arc(-3, -3, 7, 0, 1.6); c.moveTo(-6, 0); c.quadraticCurveTo(0, -4, 6, 2); c.stroke(); }
    else if (kind === 'cleric') { c.rotate(this.t * 5); c.fillStyle = 'rgba(255,224,138,.5)'; c.beginPath(); c.arc(0, 0, 9, 0, 7); c.fill(); star(c, 0, 0, 7, '#ffe08a'); }
    else { c.fillStyle = '#9fd4e0'; note(c, 0, 0, 9, '#9fe0ea'); }
    c.restore();
  }
  private effects(c: CanvasRenderingContext2D, dt: number) {
    for (const r of this.rings) { r.age += dt; const k = Math.min(1, r.age / r.life); c.globalAlpha = 1 - k; c.strokeStyle = r.color; c.lineWidth = 5 * (1 - k) + 1.5; c.beginPath(); c.arc(r.x, r.y, r.r * (0.35 + 0.65 * Math.sqrt(k)), 0, 7); if (r.fill) { c.fillStyle = r.color; c.globalAlpha = (1 - k) * 0.4; c.fill(); c.globalAlpha = 1 - k; } c.stroke(); }
    this.rings = this.rings.filter(r => r.age < r.life);
    for (const o of this.lobs) { o.age += dt; const k = Math.min(1, o.age / 0.4), x = o.x + (o.tx - o.x) * k, y = o.y + (o.ty - o.y) * k - Math.sin(k * 3.14) * 30; c.fillStyle = o.color; c.strokeStyle = INK; c.lineWidth = 2; c.beginPath(); c.arc(x, y, 8, 0, 7); c.fill(); c.stroke(); if (k === 1) this.puff(o.tx, o.ty, 6, [o.color, '#ffffff'], 'dot', 60); }
    this.lobs = this.lobs.filter(o => o.age < 0.4);
    for (const z of this.zaps) { z.age += dt; for (const [w, col] of [[6, '#7a5cc0'], [2.4, '#fff6c8']] as const) { c.globalAlpha = 1 - z.age / 0.22; c.strokeStyle = col; c.lineWidth = w; c.beginPath(); z.pts.forEach((p, i) => { if (!i) return c.moveTo(p.x, p.y); const q = z.pts[i - 1], mx = (p.x + q.x) / 2, my = (p.y + q.y) / 2; c.lineTo(mx + Math.sin(i * 9 + z.age * 90) * 9, my + Math.cos(i * 7 + z.age * 80) * 9); c.lineTo(p.x, p.y); }); c.stroke(); } }
    this.zaps = this.zaps.filter(z => z.age < 0.22);
    for (const b of this.bits) {
      b.age += dt; b.x += b.vx * dt; b.y += b.vy * dt; b.vy += b.g * dt; const k = b.age / b.life; if (k >= 1) continue; c.globalAlpha = Math.min(1, (1 - k) * 2); c.fillStyle = b.color;
      if (b.shape === 'star') star(c, b.x, b.y, b.size + 2, b.color); else if (b.shape === 'note') note(c, b.x, b.y, 9, b.color); else if (b.shape === 'heart') heart(c, b.x, b.y, b.size + 3, b.color);
      else { c.beginPath(); c.arc(b.x, b.y, b.size * (b.shape === 'puff' ? 0.6 + k * 0.7 : 1 - k * 0.5), 0, 7); c.fill(); }
    }
    this.bits = this.bits.filter(b => b.age < b.life); c.globalAlpha = 1;
  }
  private words(c: CanvasRenderingContext2D, x: Text, dt: number) {
    x.age += dt; const k = x.age, y = x.y - k * 26; c.globalAlpha = Math.min(1, (1 - k) * 2.5); c.textAlign = 'center'; if (k >= 1) { c.globalAlpha = 1; return; }
    if (x.d20) { const r = 14 * Math.min(1, k * 8) * (1 + Math.max(0, 0.2 - k)); c.save(); c.translate(x.x, y); c.rotate(calm.matches ? 0 : Math.max(0, 0.3 - k) * 12); c.beginPath(); for (let i = 0; i < 6; i++) c.lineTo(Math.sin(i * 1.047) * r, -Math.cos(i * 1.047) * r); c.closePath(); c.fillStyle = '#f3c04b'; c.fill(); c.strokeStyle = INK; c.lineWidth = 2.4; c.stroke(); c.lineWidth = 1.2; c.beginPath(); for (let i = 0; i < 3; i++) c.lineTo(Math.sin(i * 2.094) * r * 0.72, -Math.cos(i * 2.094) * r * 0.72); c.closePath(); c.fillStyle = '#ffe9a8'; c.fill(); c.stroke(); c.fillStyle = INK; c.font = `900 ${r * 0.68}px ui-rounded, system-ui`; c.fillText('20', 0, r * 0.24); c.restore(); }
    else { c.font = `900 ${x.size}px ui-rounded, system-ui`; outlined(c, x.text, Math.max(30, Math.min(W - 30, x.x)), y, x.color); }
    c.globalAlpha = 1;
  }
  private chatter(g: Battle, c: CanvasRenderingContext2D, dt: number, live: boolean) {
    if (live) this.quiet -= dt;
    if (this.quiet < 0 && g.heroes.length) { const h = g.heroes[Math.floor(Math.random() * g.heroes.length)], lines = HEROES[h.cls].lines; this.say(h, lines[Math.floor(Math.random() * lines.length)]); }
    const b = this.bubble; if (!b) return; if ((b.left -= dt) < 0 || !g.heroes.includes(b.h)) { this.bubble = null; return; }
    const l = this.look(b.h, b.h.x, b.h.y); c.font = '700 13px ui-rounded, system-ui'; c.textAlign = 'center';
    const w = c.measureText(b.text).width + 20, x = Math.max(w / 2 + 4, Math.min(W - w / 2 - 4, l.x)), under = l.y < 72, y = under ? l.y + 34 : l.y - 74, tip = under ? y - 23 : y + 17, edge = under ? y - 15 : y + 9, seam = under ? -1.5 : 1.5; c.globalAlpha = Math.min(1, b.left * 4);
    c.fillStyle = '#fffaf0'; c.strokeStyle = INK; c.lineWidth = 2.4; c.beginPath(); c.roundRect(x - w / 2, y - 15, w, 25, 11); c.fill(); c.stroke(); c.beginPath(); c.moveTo(l.x - 5, edge); c.lineTo(l.x, tip); c.lineTo(l.x + 5, edge); c.fill(); c.beginPath(); c.moveTo(l.x - 5, edge + seam); c.lineTo(l.x, tip); c.lineTo(l.x + 5, edge + seam); c.stroke(); c.fillStyle = INK; c.fillText(b.text, x, y + 2); c.globalAlpha = 1;
  }
}
const plus = (c: CanvasRenderingContext2D, x: number, y: number, r: number) => { c.fillRect(x - r, y - 1.8, r * 2, 3.6); c.fillRect(x - 1.8, y - r, 3.6, r * 2); };
function star(c: CanvasRenderingContext2D, x: number, y: number, r: number, color: string) { c.beginPath(); for (let i = 0; i < 10; i++) { const a = i * 0.6283 - 1.5708, q = i % 2 ? r * 0.48 : r; c.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q); } c.closePath(); c.fillStyle = color; c.strokeStyle = INK; c.lineWidth = 1.5; c.stroke(); c.fill(); }
function heart(c: CanvasRenderingContext2D, x: number, y: number, r: number, color: string) { c.beginPath(); c.moveTo(x, y + r); c.bezierCurveTo(x - r * 1.6, y - r * 0.1, x - r * 0.8, y - r * 1.2, x, y - r * 0.35); c.bezierCurveTo(x + r * 0.8, y - r * 1.2, x + r * 1.6, y - r * 0.1, x, y + r); c.fillStyle = color; c.strokeStyle = INK; c.lineWidth = 1.5; c.stroke(); c.fill(); }
function note(c: CanvasRenderingContext2D, x: number, y: number, r: number, color: string) { c.lineCap = 'round'; for (const [w, col] of [[4.5, INK], [2, color]] as const) { c.strokeStyle = col; c.lineWidth = w; c.beginPath(); c.moveTo(x + 3, y + 3); c.lineTo(x + 3, y - r); c.lineTo(x + 8, y - r + 3); c.stroke(); } c.fillStyle = color; c.strokeStyle = INK; c.lineWidth = 1.4; c.beginPath(); c.ellipse(x, y + 4, 4, 3, -0.3, 0, 7); c.fill(); c.stroke(); }
function bar(c: CanvasRenderingContext2D, x: number, y: number, w: number, f: number, color: string) { c.fillStyle = INK; c.beginPath(); c.roundRect(x - w / 2 - 1.5, y - 3.5, w + 3, 7, 3.5); c.fill(); c.fillStyle = color; c.beginPath(); c.roundRect(x - w / 2, y - 2, Math.max(2, w * f), 4, 2); c.fill(); }
function outlined(c: CanvasRenderingContext2D, text: string, x: number, y: number, color: string) { c.lineJoin = 'round'; c.strokeStyle = INK; c.lineWidth = 4; c.strokeText(text, x, y); c.fillStyle = color; c.fillText(text, x, y); }
function nearestPost(g: Battle, x: number, y: number) { const { way, post } = postOf(g, x, y); return pointAt(g.paths[way], post); }
const g0 = (e: FoeUnit, now: number) => e.proof > now;
/** Every kind of enemy a map can send. */
export const foesOf = (m: GameMap, endless: boolean, level = 1): FoeId[] => (endless ? endlessKinds(m) : [...new Set(m.waves.flatMap((_, n) => waveText(m, n, false, level).split(/[ +]/).map(g => LETTER[g[0]])))]);
