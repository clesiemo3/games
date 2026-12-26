// The fight, on one see-through canvas above a still room. 24 pictures a second, which is plenty for cats and kind to a battery.
import { INK, heroPart, heroFace, sticksOut } from '../../paws-and-parapets/src/art-heroes.ts';
import { FOE_BOX, foeArt } from './art-monsters.ts';
import { MOUSE } from './art-world.ts';
import { FOES } from './foes.ts';
import type { HeroId } from './data.ts';
import { catSpot, catWidth, foeSpot, foeWidth, unit } from './layout.ts';
import { short } from './words.ts';
import type { Event, Game } from './sim.ts';
export const STRIP = 46; // under the stage: everybody's face, health and ability
const pics = new Map<string, HTMLCanvasElement>(), making = new Set<string>();
let dpr = 1, W = 0, H = 0, ctx: CanvasRenderingContext2D, turn = 0, recent: string[] = [], stocked = '';
async function make(key: string, art: string, box: number[], width: number) {
  if (pics.has(key) || making.has(key)) return; making.add(key); const mine = turn;
  const pw = Math.round(width * dpr), ph = Math.round(width * box[3] / box[2] * dpr), img = new Image(pw, ph);
  img.src = 'data:image/svg+xml,' + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="${pw}" height="${ph}" viewBox="${box.join(' ')}">${art}</svg>`);
  try { await img.decode(); } catch { await new Promise(r => { if (img.complete) r(0); else img.onload = img.onerror = r; }); }
  if (mine !== turn) return; making.delete(key);
  const c = document.createElement('canvas'); c.width = pw; c.height = ph; c.getContext('2d')!.drawImage(img, 0, 0, pw, ph); pics.set(key, c);
}
const drop = (key: string) => { const c = pics.get(key); if (c) { c.width = c.height = 0; pics.delete(key); } };
const CAT_BOX = [-10, -26, 124, 140], FACE_BOX = [3, -26, 100, 104], MOUSE_BOX = [-8, 0, 64, 44], HEADS = ['head', 'shut', 'blep'] as const;
const faceArt = (id: HeroId) => heroFace(id).replace(/^<svg[^>]*>|<\/svg>$/g, '');
/** Makes the pictures this fight needs, keeps the last few rooms' worth, and lets go of the rest. */
function stock(g: Game) {
  const want: string[] = [], need = (key: string, art: () => string, box: number[], width: number) => { want.push(key); if (!pics.has(key)) void make(key, art(), box, width); };
  need('mouse', () => MOUSE, MOUSE_BOX, 44);
  for (const c of g.cats) {
    for (const part of ['back', 'body', 'arm', ...HEADS] as const) if (part !== 'blep' || sticksOut(c.id)) need(`${c.id}:${part}`, () => heroPart(c.id, part), CAT_BOX, catWidth(W, H));
    need(`${c.id}:face`, () => faceArt(c.id), FACE_BOX, 32);
  }
  for (const id of new Set(g.foes.map(f => f.id))) for (const shut of [false, true]) need(`${id}:${shut}`, () => foeArt(id, shut), [FOE_BOX.x, FOE_BOX.y, FOE_BOX.w, FOE_BOX.h], foeWidth(FOES[id].size, !!FOES[id].big, W, H));
  recent = [...recent.filter(k => !want.includes(k)), ...want].slice(-70); for (const k of [...pics.keys()]) if (!recent.includes(k)) drop(k);
}
/** Forgets every picture, so they are made again: after a new size, or when the phone took back the graphics memory. */
export const forget = () => { turn++; making.clear(); for (const k of [...pics.keys()]) drop(k); recent = []; stocked = ''; };
export function resize(canvas: HTMLCanvasElement, w: number, h: number) {
  const d = Math.min(devicePixelRatio || 1, 2); if (w === W && h === H && d === dpr && ctx) return;
  W = w; H = h; dpr = d; canvas.width = Math.round(w * d); canvas.height = Math.round((h + STRIP) * d); ctx = canvas.getContext('2d')!; forget();
}

// ---- things that move for a moment
type Puff = { x: number; y: number; vx: number; vy: number; r: number; t: number; for: number; c: string };
type Shot = { x: number; y: number; to: number; t: number; for: number; c: string; arrow: boolean };
type Word = { x: number; y: number; text: string; t: number; for: number; c: string; size: number };
type Mood = { hit: number; swing: number; hop: number; side: number };
let puffs: Puff[] = [], shots: Shot[] = [], words: Word[] = [], leaving: { id: string; at: number; big: boolean; t: number; end: string }[] = [];
const cats = new Map<string, Mood>(), foes = new Map<number, Mood & { born: number }>();
const mood = (): Mood => ({ hit: 0, swing: 0, hop: 0, side: 0 });
const catMood = (id: string) => { let m = cats.get(id); if (!m) cats.set(id, m = mood()); return m; };
const foeMood = (key: number, now: number) => { let m = foes.get(key); if (!m) foes.set(key, m = { ...mood(), born: now }); return m; };
const COLOR: Record<HeroId, string> = { fighter: '#8fb8e8', wizard: '#ee7fa5', cleric: '#f6d15c', ranger: '#dfe7ee', rogue: '#d98197', barbarian: '#ef8d4e', druid: '#a9c65a', bard: '#7cc4d0', conjurer: '#c9cdd8', monk: '#f3b24a', paladin: '#9fd6ee', artificer: '#f6a13c' };
const CLOSE: HeroId[] = ['fighter', 'rogue', 'barbarian', 'monk', 'paladin'];
const calm = matchMedia('(prefers-reduced-motion: reduce)');
let mouse = -1, bubble: { cat: HeroId; text: string; t: number } | null = null;
export const runMouse = () => { if (mouse < 0) mouse = 0; };
export const say = (cat: HeroId, text: string) => { bubble = { cat, text, t: 0 }; };
const burst = (x: number, y: number, n: number, c: string, speed = 60) => { if (calm.matches) n = Math.min(n, 2); for (let i = 0; i < n && puffs.length < 90; i++) { const a = Math.random() * 6.3, v = speed * (0.4 + Math.random() * 0.8); puffs.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 20, r: 3 + Math.random() * 5, t: 0, for: 0.5 + Math.random() * 0.4, c }); } };
const word = (x: number, y: number, text: string, c = '#fff', size = 14, last = 0.9) => { if (words.length > 11) words.shift(); words.push({ x, y, text, t: 0, for: last, c, size }); };
const feetOf = (g: Game, i: number) => { const c = g.cats[i], s = catSpot(c.row, c.at, g.cats.filter(o => o.row === c.row).length); return { x: s.x * W, y: s.y * H }; };
const bigRoom = (g: Game) => g.foes.some(f => FOES[f.id].big);
const placeFoe = (g: Game, key: number) => { const f = g.foes.find(f => f.key === key); if (!f) return null; const s = foeSpot(f.at, bigRoom(g)), w = foeWidth(FOES[f.id].size, !!FOES[f.id].big, W, H); return { f, x: s.x * W, y: s.y * H, w, h: w * FOE_BOX.h / FOE_BOX.w }; };
export function react(g: Game, e: Event, now: number) {
  const ch = catWidth(W, H) * 1.1;
  switch (e.k) {
    case 'hit': { const c = g.cats[e.cat], p = placeFoe(g, e.foe); if (!c || !p) return; const from = feetOf(g, e.cat), m = catMood(c.id); m.swing = 1; foeMood(e.foe, now).hit = 1;
      if (CLOSE.includes(c.id)) m.side = 1; else if (shots.length < 14) shots.push({ x: from.x + 24, y: from.y - ch * 0.5, to: e.foe, t: 0, for: 0.22, c: COLOR[c.id], arrow: c.id === 'ranger' });
      if (e.crit) word(p.x - p.w * 0.1, Math.max(28, p.y - p.h * 0.97), short(e.n) + '!', '#ffe26a', 16); break; }
    case 'ouch': { const c = g.cats[e.cat]; if (!c) return; catMood(c.id).hit = 1; foeMood(e.foe, now).swing = 1; break; }
    case 'cast': { const c = g.cats[e.cat]; if (!c) return; const p = feetOf(g, e.cat); catMood(c.id).hop = 1; word(p.x + 10, p.y - ch - 12, e.name, '#fff6df', 13, 1.3); burst(p.x, p.y - ch * 0.5, 7, COLOR[c.id], 70);
      if (c.does.hit === 'all') for (const f of g.foes) if (!f.gone) { const q = placeFoe(g, f.key)!; burst(q.x, q.y - q.h * 0.4, 4, COLOR[c.id], 60); } break; }
    case 'big': { const p = placeFoe(g, e.foe); if (p) { word(p.x, Math.max(26, p.y - p.h * 0.98), e.name, '#ffb3a8', 15, 1.6); foeMood(e.foe, now).hop = 1; if (p.f.id === 'cinder') burst(W * 0.3, H * 0.75, 22, '#f6a13c', 120); } break; }
    case 'gone': { const p = placeFoe(g, e.foe); if (!p) return; const f = FOES[p.f.id]; leaving.push({ id: p.f.id, at: p.f.at, big: bigRoom(g), t: 0, end: f.big ? 'nap' : f.end }); if (f.end === 'fluff') burst(p.x, p.y - p.h * 0.35, 16, '#eef0fb', 70); foes.delete(e.foe); break; }
    case 'down': { const p = feetOf(g, e.cat); word(p.x, p.y - ch * 0.7, 'zzz', '#cfe0f5', 16, 1.4); break; }
    case 'up': { const p = feetOf(g, e.cat); burst(p.x, p.y - ch * 0.5, 8, '#f6d15c'); break; }
    case 'mend': { const p = feetOf(g, e.cat); if (puffs.length < 60) puffs.push({ x: p.x + (Math.random() - 0.5) * 30, y: p.y - ch * 0.4, vx: 0, vy: -34, r: 4, t: 0, for: 0.8, c: '#a9e08a' }); break; }
  }
}
export function boopAt(x: number, y: number) { word(x, y - 8, 'boop', '#fff', 15, 0.6); burst(x, y, 4, '#fff', 60); }
export function pet(g: Game, id: HeroId) { const i = g.cats.findIndex(c => c.id === id); if (i < 0) return; const p = feetOf(g, i), w = catWidth(W, H); catMood(id).hop = 0.6; word(p.x, p.y - w * 1.15, 'prrr', '#ffd2df', 14, 0.9); puffs.push({ x: p.x, y: p.y - w, vx: 0, vy: -26, r: 5, t: 0, for: 0.8, c: '#f08aa5' }); }
const font = (size: number, weight = 800) => `${weight} ${size}px ui-rounded, "SF Pro Rounded", system-ui, sans-serif`;
const text = (t: string, x: number, y: number, size: number, c: string) => { ctx.font = font(size); ctx.textAlign = 'center'; ctx.lineWidth = 3.6; ctx.strokeStyle = INK; ctx.lineJoin = 'round'; const w = t.length > 3 ? ctx.measureText(t).width / 2 + 4 : 8; x = Math.max(w, Math.min(W - w, x)); ctx.strokeText(t, x, y); ctx.fillStyle = c; ctx.fillText(t, x, y); };
const bar = (x: number, y: number, w: number, h: number, share: number, c: string) => { ctx.fillStyle = INK; ctx.beginPath(); ctx.roundRect(x - 1.5, y - 1.5, w + 3, h + 3, h); ctx.fill(); if (share > 0) { ctx.fillStyle = c; ctx.beginPath(); ctx.roundRect(x, y, Math.max(h, w * Math.min(1, share)), h, h / 2); ctx.fill(); } };
const shadow = (x: number, y: number, r: number) => { ctx.fillStyle = 'rgba(20,12,30,.28)'; ctx.beginPath(); ctx.ellipse(x, y, r, r * 0.24, 0, 0, 7); ctx.fill(); };
const ease = (v: number, dt: number, sec: number) => Math.max(0, v - dt / sec);

/** One picture. `now` in seconds. */
export function draw(g: Game, now: number, dt: number) {
  const names = g.cats.map(c => c.id).join() + '|' + g.foes.map(f => f.id).join(); if (names !== stocked) { stocked = names; stock(g); }
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.clearRect(0, 0, W, H + STRIP);
  const still = calm.matches, cw = catWidth(W, H), ch = cw * 140 / 124, u = unit(W, H), walking = g.phase === 'walk', napping = g.phase === 'nap', things: { y: number; go: () => void }[] = [];
  g.cats.forEach((c, i) => {
    const m = catMood(c.id), p = feetOf(g, i), beat = still ? 0 : Math.sin(now * (walking ? 11 : 2.3) + i * 1.7), k = cw / 124;
    m.swing = ease(m.swing, dt, 0.28); m.side = ease(m.side, dt, 0.28); m.hit = ease(m.hit, dt, 0.25); m.hop = ease(m.hop, dt, 0.5);
    const lying = c.down || napping, x = p.x + Math.sin(m.side * Math.PI) * 15 * u - m.hit * 4, y = p.y - (walking && !still ? Math.abs(beat) * 5 : 0) - Math.sin(m.hop * Math.PI) * 14 * u;
    things.push({ y: p.y, go() {
      const part = (n: string) => pics.get(`${c.id}:${n}`), breath = lying ? 0 : beat * 0.9, put = (n: string, dy = 0) => { const q = part(n); if (q) ctx.drawImage(q, -60 * k, -130 * k + dy, cw, ch); };
      shadow(p.x, p.y + 1, cw * (lying ? 0.42 : 0.32)); ctx.save(); ctx.translate(x, y);
      if (lying) { ctx.translate(cw * 0.3, -cw * 0.13); ctx.rotate(-1.4); }
      put('back', breath * 0.4); put('body');
      const blink = lying || c.stun > 0 || (now * 0.31 + i * 0.37) % 1 < 0.035, tongue = part('blep') && (now * 0.05 + i * 0.3) % 1 < 0.35;
      put(blink ? 'shut' : tongue ? 'blep' : 'head', breath);
      const a = part('arm'); if (a) { ctx.save(); ctx.translate(20 * k, -24 * k + breath * 0.5); ctx.rotate(lying ? 0 : m.swing ? Math.sin(m.swing * Math.PI) * 0.5 : beat * 0.035); ctx.drawImage(a, -80 * k, -106 * k, cw, ch); ctx.restore(); }
      ctx.restore();
      if (lying && !still) text('z', x + cw * 0.1 + Math.sin(now * 2 + i) * 3, p.y - cw * 0.55 - (now * 0.6 + i * 0.4) % 1 * 14, 13, '#dfe7ff');
      if (c.shield > 0) { ctx.strokeStyle = 'rgba(180,225,250,.75)'; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.ellipse(p.x, p.y - ch * 0.4, cw * 0.46, ch * 0.5, 0, 0, 7); ctx.stroke(); }
    } });
  });
  for (const f of g.foes) {
    if (f.gone) continue; const q = placeFoe(g, f.key)!, m = foeMood(f.key, now), info = FOES[f.id], fly = f.traits.includes('flying') || f.traits.includes('ghostly'), age = now - m.born;
    m.swing = ease(m.swing, dt, 0.3); m.hit = ease(m.hit, dt, 0.22); m.hop = ease(m.hop, dt, 0.6);
    const enter = still ? 0 : Math.max(0, 1 - age / 0.9), beat = still ? 0 : Math.sin(now * (info.rate < 1 ? 4.5 : 2.4) + f.key * 1.9), frozen = f.stun > 0, off = enter * enter * W * 0.45;
    const x = q.x + off - Math.sin(m.swing * Math.PI) * 14 * u + m.hit * 5, y = q.y - (fly ? (9 + (frozen ? 0 : beat * 4)) * u : 0) - Math.sin(m.hop * Math.PI) * 10 * u - (enter > 0.02 && !fly ? Math.abs(Math.sin(age * 12)) * 5 : 0);
    things.push({ y: q.y, go() {
      const s = pics.get(`${f.id}:${frozen}`), sq = (fly || frozen ? 0 : beat * 0.018) + m.hit * 0.05; shadow(q.x + off, q.y + 1, q.w * 0.3);
      if (s) { ctx.save(); ctx.translate(x, y); ctx.scale(1 + sq, 1 - sq); ctx.drawImage(s, -q.w / 2, -q.h * (94 - FOE_BOX.y) / FOE_BOX.h, q.w, q.h); ctx.restore(); }
      if (f.id === 'sphinx' && f.mood) text(f.mood === 1 ? 'No claws!' : 'No magic!', q.x, Math.max(18, q.y - q.h * 0.92), 14, '#ffe9a8');
      if (enter < 0.1) { const bw = (info.big ? 96 : 40) * u; bar(q.x - bw / 2, Math.min(q.y + 5, H - 8), bw, 4.5, f.hp / f.max, f.slow > 0 || f.mark > 0 ? '#c9a2ee' : '#f08a7a'); }
      if (frozen) text('★', x + Math.cos(now * 5) * 14, y - q.h * 0.78, 13, '#ffe26a');
    } });
  }
  leaving = leaving.filter(l => (l.t += dt) < 1.5);
  for (const l of leaving) {
    if (l.end === 'fluff') continue; const s = foeSpot(l.at, l.big), info = FOES[l.id], w = foeWidth(info.size, !!info.big, W, H), h = w * FOE_BOX.h / FOE_BOX.w, x = s.x * W, y = s.y * H;
    things.push({ y: y - 1, go() {
      const pic = pics.get(`${l.id}:${l.end === 'nap'}`); if (!pic) return; ctx.save(); ctx.globalAlpha = Math.min(1, (1.5 - l.t) * 2.2);
      if (l.end === 'nap') { const a = Math.min(1, l.t / 0.35); ctx.translate(x - w * 0.25 * a, y - w * 0.2 * a); ctx.rotate(1.35 * a); ctx.drawImage(pic, -w / 2, -h * 0.967, w, h); }
      else { ctx.translate(x + l.t * l.t * W * 0.25, y - Math.abs(Math.sin(l.t * 13)) * 6); ctx.scale(-1, 1); ctx.drawImage(pic, -w / 2, -h * 0.967, w, h); }
      ctx.restore(); if (l.end === 'nap') text('z', x + 12 + l.t * 10, y - w * 0.55 - l.t * 22, 13 + l.t * 5, '#dfe7ff');
    } });
  }
  things.sort((a, b) => a.y - b.y); for (const t of things) t.go();
  shots = shots.filter(s => (s.t += dt) < s.for);
  for (const s of shots) {
    const q = placeFoe(g, s.to), k = s.t / s.for, tx = q ? q.x : W * 0.8, ty = q ? q.y - q.h * 0.4 : H * 0.6, x = s.x + (tx - s.x) * k, y = s.y + (ty - s.y) * k - Math.sin(k * Math.PI) * 16;
    if (s.arrow) { const a = Math.atan2(ty - s.y, tx - s.x); ctx.lineWidth = 3.5; ctx.strokeStyle = '#f1e4bd'; ctx.beginPath(); ctx.moveTo(x - Math.cos(a) * 16, y - Math.sin(a) * 16); ctx.lineTo(x, y); ctx.stroke(); }
    else { ctx.strokeStyle = INK; ctx.lineWidth = 2; ctx.fillStyle = s.c; ctx.beginPath(); ctx.arc(x, y, 5.5 * u, 0, 7); ctx.fill(); ctx.stroke(); }
  }
  puffs = puffs.filter(p => (p.t += dt) < p.for); for (const p of puffs) { p.x += p.vx * dt; p.y += p.vy * dt; ctx.globalAlpha = 1 - p.t / p.for; ctx.fillStyle = p.c; ctx.beginPath(); ctx.arc(p.x, p.y, p.r * (1 - p.t / p.for * 0.5), 0, 7); ctx.fill(); } ctx.globalAlpha = 1;
  if (mouse >= 0) { mouse += dt / 7; const q = pics.get('mouse'), x = mouseX(); if (q) { shadow(x, H - 5, 16); ctx.drawImage(q, x - 22, H - 34 - (still ? 0 : Math.abs(Math.sin(now * 16)) * 2), 44, 30); } if (mouse > 1) mouse = -1; }
  words = words.filter(w => (w.t += dt) < w.for); for (const w of words) { ctx.globalAlpha = Math.min(1, (w.for - w.t) * 4); text(w.text, w.x, Math.max(16, w.y - w.t * 16), w.size, w.c); } ctx.globalAlpha = 1;
  if (bubble && (bubble.t += dt) < 4.5) speak(g); else bubble = null;
  strip(g);
}
const mouseX = () => -30 + mouse * (W + 60);
export function catchMouse(x: number, y: number) { if (mouse < 0 || y < H - 56 || y > H + 6 || Math.abs(x - mouseX()) > 38) return false; burst(mouseX(), H - 18, 14, '#f3c969', 90); word(mouseX(), H - 40, 'Got it!', '#ffe26a', 16); mouse = -1; return true; }
function speak(g: Game) {
  const i = g.cats.findIndex(c => c.id === bubble!.cat); if (i < 0 || g.cats[i].down) { bubble = null; return; }
  const p = feetOf(g, i); ctx.font = font(13, 700);
  const w = ctx.measureText(bubble!.text).width + 20, x = Math.max(6, Math.min(W - w - 6, p.x - w * 0.3)), y = Math.max(6, p.y - catWidth(W, H) * 1.13 - 38), tip = Math.max(x + 14, Math.min(x + w - 14, p.x));
  ctx.globalAlpha = Math.max(0, Math.min(1, bubble!.t * 6, (4.5 - bubble!.t) * 4)); ctx.fillStyle = '#fffaf0'; ctx.strokeStyle = INK; ctx.lineWidth = 2.4; ctx.beginPath(); ctx.roundRect(x, y, w, 27, 12); ctx.fill(); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(tip - 6, y + 25.5); ctx.lineTo(tip, y + 35); ctx.lineTo(tip + 6, y + 25.5); ctx.fill(); ctx.stroke(); ctx.fillStyle = INK; ctx.textAlign = 'left'; ctx.fillText(bubble!.text, x + 10, y + 18); ctx.globalAlpha = 1;
}
const stripPlace = (g: Game) => { const n = g.cats.length, gap = Math.min(92, (W - 8) / Math.max(n, 4)); return { gap, left: (W - gap * n) / 2 }; };
function strip(g: Game) {
  const { gap, left } = stripPlace(g), w = gap - 42; ctx.fillStyle = '#291f42'; ctx.fillRect(0, H, W, STRIP); ctx.fillStyle = INK; ctx.fillRect(0, H, W, 2.5);
  g.cats.forEach((c, i) => { const x = left + i * gap, q = pics.get(`${c.id}:face`); if (q) { ctx.globalAlpha = c.down ? 0.45 : 1; ctx.drawImage(q, x + 2, H + 7, 32, 33); ctx.globalAlpha = 1; }
    bar(x + 37, H + 15, w, 6, c.hp / c.max, c.hp / c.max > 0.35 ? '#8fd07a' : '#f0a04a'); bar(x + 37, H + 28, w, 4, c.charge / c.cd, '#7fc4f0'); });
}
/** What is under a finger: a monster, a cat, a face in the strip, or nothing. */
export function under(g: Game, x: number, y: number): { foe?: number; cat?: HeroId; face?: HeroId } {
  if (y > H) { const { gap, left } = stripPlace(g), c = g.cats[Math.floor((x - left) / gap)]; return c ? { face: c.id } : {}; }
  let best: { foe?: number; cat?: HeroId } = {}, near = 1.15; const w = catWidth(W, H);
  for (const f of g.foes) if (!f.gone) { const q = placeFoe(g, f.key)!, d = Math.hypot((x - q.x) / (q.w * 0.5), (y - (q.y - q.h * 0.42)) / (q.h * 0.5)); if (d < near) { near = d; best = { foe: f.key }; } }
  g.cats.forEach((c, i) => { const p = feetOf(g, i), d = Math.hypot((x - p.x) / (w * 0.42), (y - (p.y - w * 0.5)) / (w * 0.58)); if (d < near) { near = d; best = { cat: c.id }; } });
  return best;
}
