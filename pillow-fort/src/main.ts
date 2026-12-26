import './style.css';
import { BONE, GHOST, armorArt, sign, together, SHADES, cat, catFace, dogPortrait, dogSit, dogTrot, piece, tint, worn } from './art.ts';
import type { CatPose } from './art.ts';
import { ICON, INK } from '../../good-fetch/src/art.ts';
import { pic, stock } from '../../good-fetch/src/sprites.ts';
import type { Want } from '../../good-fetch/src/sprites.ts';
import { ARMOR, CATS, DOG_NAME, LESSONS, LEVELS, PIECES, ROOMS, isDog, starsIn } from './levels.ts';
import type { Armor, CatId, DogId, Kind, Round } from './levels.ts';
import { CAT_R, DOG, PULL, START, WIDTH, canHelp, canTrick, choose, goodAt, help, launch, newGame, path, pullOf, score, vacAt, stage, starsFor, step, trick, wait } from './game.ts';
import type { Game } from './game.ts';
import { biscuit, bump, clatter, crack, hush, launchSound, rollSound, sound, thud, tick, trickSound, wake, wonSound } from './sound.ts';
import { toStage, viewOf } from './view.ts';
import type { View } from './view.ts';

import { Idle, WAIT } from './idle.ts';
import { KEY, read } from './store.ts';
import { Deeds } from './deeds.ts';
import { FEATS } from './feats.ts';
import { join } from './merge.ts';
import { startFeats } from '../../shared/feats.ts';
import { startReports } from '../../shared/reports.ts';
import { startSaves } from '../../shared/saves.ts';
import { startUpdates } from '../../shared/updates.ts';
import type { Save } from './store.ts';
const $ = <T extends HTMLElement>(id: string) => document.getElementById(id) as T, canvas = $<HTMLCanvasElement>('room'), g = canvas.getContext('2d')!, sheet = $<HTMLDialogElement>('sheet'), theStage = $('stage'), cardBox = $('card');
const save: Save = read((() => { try { return localStorage.getItem(KEY); } catch { return null; } })());
sound.on = save.sound; const idle = new Idle(), isDone = (no: number) => save.done.includes(LEVELS[no - 1].id);
const after = { keep() {} }; // set below, once there is somebody to tell
const keep = () => { save.sound = sound.on; try { localStorage.setItem(KEY, JSON.stringify(save)); } catch { /* fine */ } after.keep(); };

type Walker = { art: string; x: number; y: number; vy: number; wait: number; age: number; biscuit: boolean };
/** What flies off a broken thing. Only drawn: the simulation knows nothing of it. */
type Bit = { x: number; y: number; vx: number; vy: number; a: number; w: number; age: number; life: number; kind: 'feather' | 'scrap' | 'page' | 'plank' | 'cloth' | 'flat' | 'still'; c: string; s: number; art?: string };
type Float = { x: number; y: number; text: string; big: boolean; age: number };
type Puff = { x: number; y: number; age: number; r: number };
let game: Game, first: Game | null = null, deeds = new Deeds(), walkers: Walker[] = [], puffs: Puff[] = [], drag: { id: number; x: number; y: number; dx: number; dy: number } | null = null, trail: { x: number; y: number }[] = [], facing = 1, clock = 0, snap = 0, dirty = true;
let bits: Bit[] = [], floats: Float[] = [], lesson = -1, frozen = false, asked = false, told: { face: string; text: string; until: number } | null = null, lessonNote = '', newsOn = false, shelfOf = 0, ahead = 1; const wob = new Map<number, number>();
const cam = { s: 1, x: WIDTH / 2, y: 0 }; let view: View = viewOf(innerWidth, innerHeight, false); let W = 0, H = 0, dpr = 1, fresh = true;

// Pictures: everything once, at the largest size a view needs.
const DOGS: DogId[] = ['winston', 'umbreon', 'buster'], POSES: CatPose[] = ['ball', 'fly', 'flop', 'puff', 'walk1', 'walk2'], sizes = new Map<string, [number, number, number, number]>();
async function pictures(k: number) {
  const wants: Want[] = [], add = (key: string, art: string, box: [number, number, number, number]) => { sizes.set(key, box); wants.push({ key, art, box, width: box[2] * k }); };
  for (const id of Object.keys(CATS) as CatId[]) for (const p of POSES) { if ((p === 'puff' && id !== 'cassian') || (p === 'flop' && id !== 'toby')) continue; add(`${id} ${p}`, cat(id, p), p === 'puff' ? [-66, -54, 122, 106] : p === 'flop' ? [-54, -32, 108, 50] : p.startsWith('walk') ? [-42, -60, 84, 64] : [-46, -34, 88, 62]); }
  for (const id of DOGS) { add(`${id} sit0`, dogSit(id, 0), [-34, -64, 68, 68]); add(`${id} sit1`, dogSit(id, 1), [-34, -64, 68, 68]); add(`${id} shut`, dogSit(id, 0, true), [-34, -64, 68, 68]); add(`${id} walk1`, dogTrot(id, 0), [-44, -72, 98, 76]); add(`${id} walk2`, dogTrot(id, 1), [-44, -72, 98, 76]); }
  for (const kind of Object.keys(PIECES) as Kind[]) { if (isDog(kind)) continue; const p = PIECES[kind], w = p.r ? p.r * 2 : p.w!, h = p.r ? p.r * 2 : p.h!, drape = kind === 'blanket' || kind === 'throw' ? 22 : kind === 'shelf' ? 14 : 0; for (let i = 0; i < SHADES; i++) add(`${kind} ${i}`, piece(kind, i), [-w / 2 - 4, -h / 2 - 4 - drape, w + 8, h + 8 + drape * 2]); for (const much of [1, 2] as const) add(`${kind} worn${much}`, worn(kind, much), [-w / 2 - 11, -h / 2 - 11, w + 22, h + 22]); }
  for (const a of Object.keys(ARMOR) as Armor[]) for (const small of [0, 1]) for (const bent of [0, 1]) add(`${a} ${small} ${bent}`, armorArt(a, !!small, !!bent), [-40, -74, 80, 78]);
  add('ghost', GHOST, [-16, -21, 32, 58]);
  add('bone', BONE, [-18, -10, 36, 20]); await stock(wants, 1); dirty = true;
}
const draw = (key: string, x: number, y: number, a = 0, k = 1, flip = 1) => { const p = pic(key), b = sizes.get(key); if (!p || !b) return; g.save(); g.translate(x, y); if (a) g.rotate(a); g.scale(k * flip, k); g.drawImage(p, b[0], b[1], b[2], b[3]); g.restore(); };

// Screen
let made = 0;
const upright = location.hash === '#touch';
const touch = () => upright || matchMedia('(hover: none) and (pointer: coarse)').matches; // #touch: for looking at the turned page on a laptop
function size() {
  view = viewOf(innerWidth, innerHeight, touch()); W = view.w; H = view.h; dpr = Math.min(2.5, devicePixelRatio || 1); canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr); fresh = true; dirty = true; drag = null;
  theStage.style.width = `${W}px`; theStage.style.height = `${H}px`; theStage.style.transform = view.turned ? `translateX(${view.iw}px) rotate(90deg)` : view.top ? `translateY(${view.top}px)` : ''; theStage.classList.toggle('turned', view.turned); document.documentElement.classList.toggle('turned', view.turned);
  if (!view.turned && sheet.classList.contains('turn')) hide();
  const k = Math.min(3, still().s * dpr); if (Math.abs(k - made) > 0.15) { made = k; void pictures(k); }
}
/** The whole room, always in sight. */
function still() { const s = Math.min(W / (WIDTH + 12), (H - 60) / 330); return { s, x: WIDTH / 2, y: H - 54 * Math.max(1, s * 0.9) }; }
function follow(dt: number) {
  const to = still(), f = game.fly; if (f && !f.left) { const top = f.body.y * to.s + to.y; if (top < 90) to.y += 90 - top; } // a high throw takes the view up
  const k = fresh ? 1 : 1 - Math.exp(-dt * 5); fresh = false; const moved = Math.abs(to.s - cam.s) + Math.abs(to.y - cam.y) > 0.3; cam.s += (to.s - cam.s) * k; cam.x = to.x; cam.y += (to.y - cam.y) * k; return moved;
}
const box = (x: number, y: number, w: number, h: number, c: string) => { g.fillStyle = c; g.fillRect(x, y, w, h); };
const round = (x: number, y: number, w: number, h: number, r: number, c: string, rim = 2.4) => { g.beginPath(); g.roundRect(x, y, w, h, r); g.fillStyle = c; g.fill(); if (rim) { g.strokeStyle = '#2b2a33'; g.lineWidth = rim; g.stroke(); } };
const DOOR = 636, SKIN = { living: ['#e7d3b4', '#dfc8a5', '#a87048', '#9a6440', '#c98a6b'], kitchen: ['#a9c9bd', '#d9d5c3', '#c9a98a', '#b6957a', '#7fa3a0'], bedroom: ['#b7b3d6', '#cbc7e6', '#8f6f63', '#806156', '#c9799b'], attic: ['#cfa97f', '#b98f64', '#7d5a42', '#6d4c37', '#7f8f6b'], hall: ['#a9bccb', '#dfe5e4', '#b98a63', '#a67852', '#5f7f8f'] };
function room() {
  const top = -cam.y / cam.s - 10, low = (H - cam.y) / cam.s + 10;
  box(-600, top, WIDTH + 1200, low - top, '#5c4a4a'); // beyond the walls
  const k = game.level.room, [wall, trace, floor, seam, rug] = SKIN[k]; box(0, top, WIDTH, -26 - top, wall); g.fillStyle = g.strokeStyle = trace; g.lineWidth = 2;
  if (k === 'living') for (let x = 15; x < WIDTH; x += 46) g.fillRect(x, top, 15, -26 - top);
  else if (k === 'kitchen') { box(0, -128, WIDTH, 102, '#f1efe2'); g.fillStyle = trace; for (let x = 0; x < WIDTH; x += 26) g.fillRect(x, -128, 2, 102); for (let y = -128; y < -30; y += 26) g.fillRect(0, y, WIDTH, 2); }
  else if (k === 'bedroom') for (let y = -40; y > top; y -= 46) for (let x = (Math.round(y / 46) % 2) * 26 + 20; x < WIDTH; x += 52) { g.beginPath(); g.arc(x, y, 3.4, 0, 7); g.fill(); }
  else if (k === 'hall') { box(0, -112, WIDTH, 86, trace); box(0, -118, WIDTH, 7, '#fff6e6'); g.fillStyle = '#c3cdce'; for (let x = 24; x < WIDTH; x += 46) g.fillRect(x, -106, 2, 76); }
  else { for (let y = -26; y > top; y -= 30) g.fillRect(0, y, WIDTH, 2.4); for (const x of [0, WIDTH]) { const d = x ? -1 : 1; g.strokeStyle = '#2b2a33'; g.lineWidth = 21; g.beginPath(); g.moveTo(x, -190); g.lineTo(x + d * 230, -460); g.stroke(); g.strokeStyle = '#8a5a3a'; g.lineWidth = 16; g.stroke(); } }
  box(0, -26, WIDTH, low + 26, floor); g.fillStyle = seam; for (let y = -8, h = 14; y < low; y += h, h *= 1.25) g.fillRect(0, y, WIDTH, 2); if (k === 'kitchen') for (let x = 30; x < WIDTH; x += 70) g.fillRect(x, -26, 2, low + 26);
  if (k === 'attic') { round(196, -262, 112, 112, 56, '#8a5a3a'); round(205, -253, 94, 94, 47, '#9fc0cc'); box(249, -251, 6, 90, '#8a5a3a'); box(207, -209, 90, 6, '#8a5a3a'); round(398, -236, 58, 46, 3, '#b5794a'); draw('novel 2', 418, -216, 1.57, 0.6); draw('bone', 432, -228, 0.4, 0.8); }
  else if (k === 'hall') { // a mirror, coats on their hooks, and the leads
    round(196, -258, 86, 118, 43, '#8a5a3a'); round(204, -250, 70, 102, 35, '#cfe3e6'); g.strokeStyle = '#ffffff'; g.lineWidth = 5; g.lineCap = 'round'; g.beginPath(); g.moveTo(222, -206); g.lineTo(244, -230); g.moveTo(232, -192); g.lineTo(244, -205); g.stroke();
    round(336, -248, 150, 11, 4, '#8a5a3a'); for (const [x, c, long] of [[362, '#c8443f', 84], [410, '#e0a92e', 70]] as const) { g.beginPath(); g.moveTo(x, -240); g.quadraticCurveTo(x - 22, -232, x - 20, -240 + long); g.lineTo(x + 20, -240 + long); g.quadraticCurveTo(x + 22, -232, x, -240); g.closePath(); g.fillStyle = c; g.fill(); g.strokeStyle = '#2b2a33'; g.lineWidth = 2.2; g.stroke(); g.beginPath(); g.moveTo(x, -236); g.lineTo(x, -242 + long); g.stroke(); }
    g.strokeStyle = '#2b2a33'; g.lineWidth = 6; g.beginPath(); g.ellipse(458, -212, 9, 26, 0, 0, 7); g.stroke(); g.strokeStyle = '#5f86c8'; g.lineWidth = 2.8; g.stroke();
  } else {
    round(190, -262, 128, 122, 6, '#fff6e6'); box(199, -253, 110, 104, k === 'bedroom' ? '#2f3763' : '#9fc0cc');
    if (k === 'bedroom') { g.fillStyle = '#ffe6a0'; g.beginPath(); g.arc(284, -226, 14, 0, 7); g.fill(); g.fillStyle = '#2f3763'; g.beginPath(); g.arc(278, -230, 12, 0, 7); g.fill(); g.fillStyle = '#fff6e6'; for (const [x, y] of [[216, -236], [232, -178], [270, -176], [222, -212], [296, -192]]) { g.beginPath(); g.arc(x, y, 1.8 + Math.sin(clock * 2 + x) * 0.6, 0, 7); g.fill(); } }
    else { g.strokeStyle = '#c9dde3'; g.lineWidth = 2; g.beginPath(); for (let i = 0; i < 16; i++) { const x = 201 + (i * 41) % 104, y = -251 + ((i * 37 + clock * 95) % 90); g.moveTo(x + 3, y); g.lineTo(x, y + 10); } g.stroke(); } // a rainy day
    box(251, -253, 6, 104, '#fff6e6'); box(199, -204, 110, 6, '#fff6e6'); round(182, -144, 144, 10, 4, '#fff6e6');
    if (k === 'kitchen') { round(368, -246, 132, 66, 5, '#b9d3c4'); round(374, -240, 57, 54, 3, '#cfe3d6', 1.8); round(437, -240, 57, 54, 3, '#cfe3d6', 1.8); for (const x of [424, 444]) { g.fillStyle = '#2b2a33'; g.beginPath(); g.arc(x, -212, 2.6, 0, 7); g.fill(); } }
    else { round(372, -242, 74, 58, 4, '#b5794a'); box(380, -234, 58, 42, k === 'bedroom' ? '#e9e3f7' : '#f7ecd6'); draw(k === 'bedroom' ? 'cushion 1' : 'bone', 409, -213, -0.3, k === 'bedroom' ? 0.9 : 1.1); }
  }
  round(DOOR - 40, -178, 80, 154, 5, '#8a5a3a'); box(DOOR - 32, -170, 64, 145, '#4a3a4a'); box(DOOR - 32, -170, 64, 145, '#ffd25733');
  box(0, -34, DOOR - 41, 9, '#fff6e6'); box(DOOR + 41, -34, WIDTH - DOOR - 41, 9, '#fff6e6');
  g.fillStyle = rug; g.beginPath(); g.ellipse(460, 16, 200, 17, 0, 0, 7); g.fill(); g.strokeStyle = '#f2ddb8'; g.lineWidth = 2.5; g.beginPath(); g.ellipse(460, 16, 190, 13, 0, 0, 7); g.stroke();
  if (game.level.vac) track(game.level.vac);
  box(-8, top, 8, low - top, '#2b2a33'); box(WIDTH, top, 8, low - top, '#2b2a33');
}
/** The vacuum's round, taped to the floor: how far it goes, where it turns, and more dots where it is slow. */
function track([from, to, all]: Round) {
  const y = 9; g.lineCap = 'round'; g.strokeStyle = '#2b2a33'; g.lineWidth = 9; g.beginPath(); g.moveTo(from, y); g.lineTo(to, y); for (const x of [from, to]) { g.moveTo(x, y - 6); g.lineTo(x, y + 6); } g.stroke(); g.strokeStyle = '#ffd257'; g.lineWidth = 5; g.stroke();
  for (const [x, d] of [[from, 1], [to, -1]]) { g.strokeStyle = '#2b2a33'; g.lineWidth = 6.5; for (let i = 0; i < 2; i++) { g.beginPath(); g.moveTo(x - d * 9, y - 5); g.quadraticCurveTo(x - d * 23, y, x - d * 9, y + 5); g.stroke(); g.strokeStyle = '#ffd257'; g.lineWidth = 3; } }
  g.fillStyle = '#2b2a33'; for (let t = 60; t < all / 2; t += 60) { g.beginPath(); g.arc(vacAt([from, to, all], t), y, 1.7, 0, 7); g.fill(); }
}
/** A stubborn thing trembles after the wrong cat. */
const shake = (id: number) => { const t = wob.get(id); return t === undefined ? 0 : Math.sin(t * 46) * 0.09 * (1 - t / 0.5); };
const shadow = (x: number, y: number, r: number) => { g.fillStyle = '#0000002b'; g.beginPath(); g.ellipse(x, y, r, 3.6, 0, 0, 7); g.fill(); };
/** A chair on its head, its two near legs up, with a scarf tied between them. */
const LEGS = [START.x - 20, START.x + 24];
function legs(near: boolean) {
  const x = LEGS[near ? 0 : 1], up = START.y - 14; if (!near) { shadow(START.x, 1, 56); round(START.x - 44, -26, 92, 13, 5, '#b5794a'); round(START.x - 40, -13, 9, 13, 2, '#8a5a3a'); round(START.x + 35, -13, 9, 13, 2, '#8a5a3a'); round(START.x - 44, -7, 92, 8, 3, '#8a5a3a'); }
  round(x - 5, up, 10, -26 - up, 4, near ? '#b5794a' : '#96623c'); round(x - 7, START.y - 7, 14, 12, 4, '#c8443f');
}
/** Both ends run behind the cat; only the part it sits in is in front, so the scarf never crosses a face. */
function scarf(x: number, y: number, front: boolean) {
  g.lineCap = 'round'; g.lineJoin = 'round'; const [a, b] = LEGS, d = Math.hypot(x - START.x, y - START.y) || 1, ux = d > 6 ? (x - START.x) / d : 0, uy = d > 6 ? (y - START.y) / d : 1, bx = x + ux * 18, by = y + uy * 18, px = -uy * 11, py = ux * 11;
  const lines = () => { g.beginPath(); if (front) { g.moveTo(bx + px - ux * 3, by + py - uy * 3); g.quadraticCurveTo(bx + ux * 4, by + uy * 4, bx - px - ux * 3, by - py - uy * 3); } else { g.moveTo(a, START.y); g.lineTo(bx, by); g.lineTo(b, START.y); } g.stroke(); };
  g.strokeStyle = '#2b2a33'; g.lineWidth = 14; lines(); g.strokeStyle = '#c8443f'; g.lineWidth = 9.6; lines(); g.strokeStyle = '#ffe6a8'; g.lineWidth = 9; g.lineCap = 'butt'; g.setLineDash([3, 9]); lines(); g.setLineDash([]);
}
const reach = () => PULL / Math.max(105, PULL * still().s);
const pulled = () => drag && pullOf(drag.dx * reach(), drag.dy * reach());
function paint() {
  const k = dpr * cam.s; g.setTransform(1, 0, 0, 1, 0, 0); g.setTransform(k, 0, 0, k, (W / 2 - cam.x * cam.s) * dpr, cam.y * dpr);
  room(); const w = game.world, f = game.fly, p = pulled();
  for (const o of walkers) if (o.x >= DOOR - 1) walker(o);
  for (const b of w.bodies) if ((b.kind in PIECES) && b.y > -60) shadow(b.x, 1.5, (b.r || b.hw) * Math.max(0.3, 1 + b.y / 90));
  legs(false); const next = game.phase === 'aim' ? game.cats[0] : undefined, hold = p ?? { x: 0, y: 0 }, hang = !next && snap > 0 ? { x: Math.sin(snap * 40) * snap * 16, y: 6 } : { x: hold.x, y: next ? hold.y : 6 };
  scarf(START.x + hang.x, START.y + hang.y, false);
  if (next) draw(`${next} ball`, START.x + hold.x, START.y + hold.y + (p ? 0 : Math.sin(clock * 2.4) * 0.8));
  scarf(START.x + hang.x, START.y + hang.y, true); legs(true);
  if (p) { const dots = path(p, 60, 6, game.level.wind); dots.forEach((d, i) => { g.globalAlpha = 1 - i / (dots.length + 3); g.beginPath(); g.arc(d.x, d.y, 3.6, 0, 7); g.fillStyle = '#fff'; g.fill(); g.strokeStyle = '#2b2a33'; g.lineWidth = 1.6; g.stroke(); }); g.globalAlpha = 1; }
  else if (game.phase === 'aim') { g.fillStyle = '#2b2a3366'; for (const t of trail) { g.beginPath(); g.arc(t.x, t.y, 2.2, 0, 7); g.fill(); } }
  // Furniture, then dogs, then the rest, so that a blanket's ends hang in front.
  const order = (b: { kind: string; im: number }) => !b.im ? 0 : isDog(b.kind) ? 1 : b.kind === 'blanket' || b.kind === 'throw' ? 3 : 2;
  for (const b of w.bodies.filter(b => b.kind in PIECES).sort((a, b) => order(a) - order(b))) {
    if (isDog(b.kind)) { const t = clock + b.id * 1.7, face = t % 3.7 < 0.14 ? 'shut' : `sit${Math.floor(t * 5) % 2 && t % 4 < 2 ? 1 : 0}`; g.save(); g.translate(b.x, b.y); g.rotate(b.a + shake(b.id)); const d = game.dogs.find(d => d.body === b); draw(`${b.kind} ${d?.stunned ? (d.stunned % 24 < 9 ? 'shut' : 'sit0') : face}`, 0, b.hh); if (d?.armor) draw(`${d.armor} ${b.kind === 'winston' ? 1 : 0} ${d.hp < ARMOR[d.armor].hp * 0.6 ? 1 : 0}`, 0, b.hh); g.restore(); }
    else if (b.kind === 'vac') { if (b.vx > 4) ahead = 1; else if (b.vx < -4) ahead = -1; draw('vac 0', b.x, b.y, 0, 1, ahead); }
    else { const a = b.a + shake(b.id); draw(`${b.kind} ${b.id % SHADES}`, b.x, b.y, a); const much = stage(b); if (much) draw(`${b.kind} worn${much}`, b.x, b.y, a); }
  }
  if (f && !f.left) {
    const b = f.body, going = !f.touched && f.age > 5 && !(f.cat === 'cassian' && f.used >= 0);
    if (Math.abs(b.vx) > 60) facing = b.vx < 0 ? -1 : 1;
    if (b.kind === 'flop') draw('toby flop', b.x, b.y, b.a, Math.max(0.6, b.hw / 36));
    else if (f.cat === 'cassian' && f.used >= 0) draw('cassian puff', b.x, b.y, b.a * 0.5, b.r / 43);
    else if (going) draw(`${f.cat} fly`, b.x, b.y, Math.atan2(b.vy * facing, Math.abs(b.vx) + 40), 1, facing);
    else draw(`${f.cat} ball`, b.x, b.y, b.a, 1, facing);
  }
  for (const o of bits) bit(o);
  for (const o of walkers) if (o.x < DOOR - 1) walker(o);
  for (const o of puffs) { g.globalAlpha = Math.max(0, 1 - o.age * 2.2); g.fillStyle = '#fffaf0'; for (let i = 0; i < 6; i++) { const a = i * 1.05 + o.x, r = o.r * (0.5 + o.age * 1.6); g.beginPath(); g.arc(o.x + Math.cos(a) * r, o.y + Math.sin(a) * r, o.r * 0.3 * (1 - o.age), 0, 7); g.fill(); } } g.globalAlpha = 1;
  const air = game.level.wind; if (air) { // moving air, in the way it goes
    const [x0, x1, wx, wy] = air, long = Math.abs(wx) > Math.abs(wy); const size = Math.sqrt(wx * wx + wy * wy), ux = wx / size, uy = wy / size;
    if (wy < -Math.abs(wx)) { round(x0, -5, x1 - x0, 8, 3, '#6d6670'); g.fillStyle = '#2b2a33'; for (let x = x0 + 10; x < x1 - 8; x += 13) g.fillRect(x, -3, 7, 4); }
    g.strokeStyle = '#ffffff'; g.lineCap = 'round'; g.lineWidth = 3.2; for (let i = 0; i < 13; i++) { const t = (clock * size / 1700 + i * 0.381) % 1, u = (i * 0.618 + 0.13) % 1, x = long ? x0 + (ux > 0 ? t : 1 - t) * (x1 - x0) : x0 + 8 + u * (x1 - x0 - 16), y = long ? -70 - u * 210 : uy < 0 ? -10 - t * 270 : -280 + t * 270; g.globalAlpha = 0.75 * Math.sin(t * Math.PI); g.beginPath(); g.moveTo(x - ux * 15, y - uy * 15); g.quadraticCurveTo(x + uy * 5, y + ux * 5, x + ux * 15, y + uy * 15); g.stroke(); } g.globalAlpha = 1;
  }
  if (lesson >= 0) ghost();
  g.textAlign = 'center'; g.lineJoin = 'round'; for (const o of floats) { g.globalAlpha = Math.min(1, (o.big ? 1.6 : 1.1) - o.age) ; g.font = `800 ${o.big ? 24 : 16}px ui-rounded, "SF Pro Rounded", Nunito, system-ui, sans-serif`; const y = o.y - 34 * (1 - (1 - Math.min(1, o.age)) ** 2); g.strokeStyle = INK; g.lineWidth = o.big ? 6 : 5; g.strokeText(o.text, o.x, y); g.fillStyle = o.big ? '#ffd257' : '#fff6e6'; g.fillText(o.text, o.x, y); } g.globalAlpha = 1;
}
/** The paw of the first lessons: it drags back, or it taps. */
function ghost() {
  if (sheet.open || drag) return; const ring = (x: number, y: number, t: number) => { g.strokeStyle = '#fff6e6'; g.lineWidth = 4; g.globalAlpha = 1 - t; g.beginPath(); g.arc(x, y, 8 + t * 24, 0, 7); g.stroke(); };
  if (frozen) { const t = clock * 1.4 % 1; ring(300, -90, t); g.globalAlpha = 1; draw('ghost', 300, -72 + (t < 0.3 ? 0 : 8)); return; }
  if (game.phase !== 'aim') return; const t = clock / 2.6 % 1, go = Math.min(1, Math.max(0, (t - 0.15) / 0.45)), ease = go * go * (3 - 2 * go), x = 265 - 78 * ease, y = -62 + 34 * ease; g.globalAlpha = t > 0.85 ? (1 - t) / 0.15 : Math.min(1, t * 8);
  if (go > 0) { g.setLineDash([2, 8]); g.lineCap = 'round'; g.strokeStyle = '#2b2a33'; g.lineWidth = 4; g.beginPath(); g.moveTo(265, -62); g.lineTo(x, y); g.stroke(); g.setLineDash([]); } draw('ghost', x, y + 14); g.globalAlpha = 1;
}
function bit(o: Bit) {
  const left = Math.min(1, (o.life - o.age) * 2.5); if (left <= 0) return; g.globalAlpha = left; g.save(); g.translate(o.x, o.y); g.rotate(o.a); g.strokeStyle = INK; g.lineWidth = 1.5; g.lineJoin = 'round'; g.fillStyle = o.c; g.beginPath();
  if (o.art) { const h = Math.max(0.16, 1 - o.age * 4); if (o.kind === 'flat') { g.rotate(-o.a); g.scale(1 + (1 - h) * 0.25, h); } draw(o.art, 0, 0); g.restore(); g.globalAlpha = 1; return; }
  if (o.kind === 'feather') { g.moveTo(-o.s, 0); g.quadraticCurveTo(0, -o.s * 0.75, o.s, 0); g.quadraticCurveTo(0, o.s * 0.5, -o.s, 0); g.fill(); g.lineWidth = 1.1; g.stroke(); g.beginPath(); g.moveTo(-o.s * 1.3, 1); g.lineTo(o.s * 0.5, 0); g.stroke(); }
  else if (o.kind === 'page') { const f = Math.max(0.2, Math.abs(Math.cos(o.age * 6 + o.s))); g.rect(-o.s, -o.s * 0.7 * f, o.s * 2, o.s * 1.4 * f); g.fill(); g.stroke(); if (f > 0.5) { g.strokeStyle = '#a79c8a'; g.beginPath(); g.moveTo(-o.s * 0.6, -2 * f); g.lineTo(o.s * 0.6, -2 * f); g.moveTo(-o.s * 0.6, 2 * f); g.lineTo(o.s * 0.3, 2 * f); g.stroke(); } }
  else if (o.kind === 'plank') { g.roundRect(-o.s, -3.5, o.s * 2, 7, 2); g.fill(); g.stroke(); }
  else { g.moveTo(-o.s, -o.s * 0.5); g.lineTo(o.s * 0.6, -o.s * 0.7); g.lineTo(o.s, o.s * 0.4); g.lineTo(-o.s * 0.4, o.s * 0.6); g.closePath(); g.fill(); g.stroke(); }
  g.restore(); g.globalAlpha = 1;
}
/** Feathers from a pillow, a flattened box, fluttering pages, a falling blanket, planks. `much` below 1 is a mere knock. */
function burst(kind: string, id: number, x: number, y: number, a: number, much: number) {
  const c = tint(kind, id % SHADES), art = `${kind} ${id % SHADES}`, r = Math.random, p = PIECES[kind as Kind], X = p.r ?? p.w! / 2, Y = p.r ?? p.h! / 2, book = kind === 'book' || kind === 'novel' || kind === 'atlas', soft = kind === 'duvet' || kind === 'pillow' || kind === 'cushion' || kind === 'bolster', cloth = kind === 'blanket' || kind === 'throw', wood = kind === 'stool' || kind === 'table' || kind === 'crate' || kind === 'plank';
  const fly = (n: number, what: Bit['kind'], colour: string, s: number, speed: number, life: number) => { for (let i = 0; i < Math.ceil(n * much); i++) bits.push({ x: x + (r() * 2 - 1) * X * 0.7, y: y + (r() * 2 - 1) * Y * 0.7, vx: (r() * 2 - 1) * speed, vy: -speed * (0.3 + r() * 0.9), a: r() * 6, w: (r() * 2 - 1) * 7, age: 0, life: life * (0.7 + r() * 0.5), kind: what, c: colour, s: s * (0.75 + r() * 0.5) }); };
  if (soft) { fly(14, 'feather', '#fffdf6', 8, 150, 2.1); fly(4, 'scrap', c, 9, 130, 1.1); } else if (book) { fly(8, 'page', '#fffdf6', 9, 190, 1.8); fly(2, 'scrap', c, 13, 130, 1.2); } else if (cloth) fly(4, 'scrap', c, 8, 110, 1); else if (wood) fly(7, 'plank', c, 18, 210, 1.5); else fly(6, 'scrap', '#d8a86e', 9, 170, 1.2);
  if (much === 1 && !soft && !book && !wood) bits.push({ x, y, vx: 0, vy: cloth ? -40 : 0, a, w: cloth ? 1.2 : 0, age: 0, life: cloth ? 0.9 : 0.75, kind: cloth ? 'cloth' : 'flat', c, s: 1, art });
  if (bits.length > 170) bits.splice(0, bits.length - 170);
}
function drift(o: Bit, dt: number) {
  o.age += dt; if (o.kind === 'still') return o.age < o.life; const light = o.kind === 'feather' || o.kind === 'page', floor = o.kind === 'flat' ? -4 : 6 + o.s % 7; o.vy += (light ? 190 : 620) * dt; if (light) { o.vx *= 1 - 1.8 * dt; if (o.vy > 48) o.vy = 48; o.x += Math.sin(o.age * 5 + o.s * 3) * 26 * dt; }
  o.x = Math.max(6, Math.min(WIDTH - 6, o.x + o.vx * dt)); o.y += o.vy * dt; if (o.y > floor) { o.y = floor; o.vy = 0; o.vx *= 1 - 9 * dt; o.w = 0; } o.a += o.w * dt; return o.age < o.life;
}
function walker(o: Walker) {
  const away = Math.max(0, o.x >= DOOR - 1 ? Math.min(1, (o.wait - 1) * 2) : 0), dog = isDog(o.art), k = 1 - Math.min(1, o.wait) * 0.15, y = o.y; g.globalAlpha = 1 - away; if (o.y > -2) shadow(o.x, y + 1, 22 * k);
  if (o.age < 0.55 && dog) draw(`${o.art} shut`, o.x, y); else draw(`${o.art} walk${Math.floor(o.age * 9) % 2 + 1}`, o.x, y, 0, k); g.globalAlpha = 1;
}
/** Down to the front of the room, along it to the door, and out to the kitchen. */
function walk(o: Walker, dt: number) {
  o.age += dt; const lane = 15; if (o.y < lane && o.wait === 0) { o.vy += 900 * dt; o.y = Math.min(lane, o.y + o.vy * dt); if (o.y < lane) return true; }
  if (o.age < 0.55) return true; if (Math.abs(o.x - DOOR) > 3 && o.wait === 0) { o.x += Math.sign(DOOR - o.x) * Math.min(150 * dt, Math.abs(DOOR - o.x)); return true; }
  o.x = DOOR; o.vy = 0; o.wait += dt * 2; o.y = lane - Math.min(1, o.wait) * (lane + 25); return o.wait < 1.5;
}

// Play
const LINES = { lap: [' has a cat in the lap, and a biscuit.', ' was found, and is delighted.'], fort: [': the fort is down. Biscuit time.', ' says it was mostly blanket anyway.'] };
const say = (face: string, text: string) => { told = { face, text, until: clock + 2.6 }; card(); };
const points = (n: number) => String(n).replace(/\B(?=(\d{3})+$)/g, '\u202f'), shown = (n: number) => `<span class="stars" role="img" aria-label="${n} of 3 stars">${ICON.star.repeat(n)}${ICON.nostar.repeat(3 - n)}</span>`;
const starsOf = (no: number) => starsIn(save, LEVELS[no - 1]), allStars = () => LEVELS.reduce((n, l) => n + starsIn(save, l), 0);
let cardIs = '';
/** The one text box, over the launcher: a lesson, news from the fort, or what the next cat can do. */
function card() {
  let html = ''; const next = game.cats[0], line = (face: string, title: string, text: string, more = '') => `${face}<div>${title && `<b>${title}</b>`}${text}</div>${more}`;
  if (lesson >= 0) { const f = game.fly, dog = game.dogs[0].who, skip = '<button data-do="skip">Skip</button>', p = pulled(); let face = catFace('toby'), text = '';
    if (frozen) text = 'Now tap anywhere! Toby drops on whoever is below.';
    else if (told && told.until > clock && !drag) { face = told.face; text = told.text; }
    else if (game.phase === 'aim' && p) text = ['The dots show how he starts out. Let go!', 'Point the dots high, over the boxes. Let go!', 'Aim at the pile, and let go.'][lesson];
    else if (game.phase === 'aim') { text = lessonNote || ['Put a finger anywhere in the room and drag back.', 'Boxes in front? Drag back and down, so that Toby flies over them.', 'Hard knocks break things: pillows first, then boxes, books last. All of it is points. A biscuit is most.'][lesson]; if (lesson === 1) face = dogPortrait(dog); }
    else if (f && !f.left && lesson === 1) text = 'Wait for it...'; if (text) html = line(face, '', text, skip); }
  else if (drag) html = '';
  else if (told && told.until > clock) html = line(told.face, '', told.text);
  else if (game.phase === 'fly') { const f = game.fly; if (f && !f.left && !save.seen[f.cat] && canTrick(game)) html = line(catFace(f.cat), CATS[f.cat].trick, 'Tap now!'); }
  else if (game.phase === 'aim' && next && (asked || idle.open || newsOn || !save.seen[next])) html = newsOn && !asked && !idle.open ? line(dogPortrait(game.dogs[0].who), '', game.level.note!) : line(catFace(next), `${CATS[next].name}: ${CATS[next].trick.toLowerCase()}`, `${CATS[next].short}<span class="for">${sign(CATS[next].good)}Good against ${CATS[next].against}.</span>`);
  if (html === cardIs) return; cardIs = html; cardBox.innerHTML = html; cardBox.hidden = !html; cardBox.classList.toggle('lesson', lesson >= 0); cardBox.classList.remove('wide');
}
let catsAre = '';
function status() {
  $('title').firstElementChild!.textContent = lesson === 0 || lesson === 1 ? game.level.name : `${game.no}. ${game.level.name}`; $('points').textContent = `${points(score(game).total)} points`;
  const now = game.cats.join(); if (now !== catsAre) { catsAre = now; $('cats').innerHTML = game.cats.map((id, i) => `<button data-cat="${i}" aria-label="${i ? `Send ${CATS[id].name} next` : `What ${CATS[id].name} can do`}">${catFace(id)}${sign(CATS[id].good)}</button>`).join(''); }
  $('extra').hidden = !(lesson < 0 && canHelp(game) && game.phase === 'aim'); card();
}
function start(no: number, misses = 0) { hide(); lesson = -1; begin(newGame(no, misses)); }
/** The first lessons cannot be lost: a miss simply sets the room up again. */
function teach(n: number, note = '') { hide(); lesson = n; lessonNote = note; begin(newGame(1, 0, LESSONS[n])); }
function begin(g: Game) { game = g; deeds = new Deeds(); reports.note(lesson < 0 ? `level ${g.no} ${g.level.id}` : `lesson ${lesson + 1}`); walkers = []; puffs = []; bits = []; floats = []; trail = []; drag = null; told = null; frozen = false; asked = false; fresh = true; dirty = true; cardIs = '?'; wob.clear(); newsOn = lesson < 0 && !!g.level.note; ahead = 1; idle.wait = WAIT + (g.level.vac ? g.level.vac[2] / 120 : 0); shelfOf = Math.max(0, ROOMS.findIndex(r => r.id === g.level.room)); status(); }
function finishLessons() { save.taught = true; keep(); }
function events() {
  for (const e of game.events.splice(0)) {
    if (lesson < 0 || lesson === 2) for (const id of deeds.hear(game, e)) earn(id); // the first two lessons are not forts
    if (e.type === 'trick' || e.type === 'won' || e.type === 'out') reports.note(e.type === 'trick' ? `tap at ${game.fly?.age}` : `${e.type} ${score(game).total}`);
    if (e.type === 'launch') { launchSound(); snap = 0.5; trail = []; asked = newsOn = false; lessonNote = ''; }
    else if (e.type === 'trick') { trickSound(); puffs.push({ x: e.x, y: e.y, age: 0, r: e.cat === 'cassian' ? 40 : 20 }); told = null; if (lesson < 0 && !save.seen[e.cat!]) { save.seen[e.cat!] = true; keep(); } }
    else if (e.type === 'bump') { bump(e.power); if (e.power > 260 && puffs.length < 8) puffs.push({ x: e.x, y: e.y, age: 0, r: 14 }); }
    else if (e.type === 'no') { thud(); wob.set(e.id!, 0); const m = e.matter!, who = goodAt(m); floats.push({ x: e.x, y: Math.min(-30, e.y - 14), text: { hard: 'Tock.', card: 'Fup.', paper: 'Flap.', soft: 'Poof.' }[m], big: false, age: 0 }); say(catFace(who), `${CATS[e.cat!].name} hardly leaves a mark on that. ${CATS[who].name} is good against ${CATS[who].against}.`); }
    else if (e.type === 'dent') { thud(); burst(e.armor === 'news' ? 'book' : e.armor === 'pad' ? 'cushion' : e.armor === 'vest' ? 'box' : 'stool', 0, e.x, e.y - 10, 0, 0.3); }
    else if (e.type === 'clatter') { clatter(e.armor!); const small = e.who === 'winston' ? 1 : 0; bits.push({ x: e.x, y: e.y + PIECES[e.who!].h! / 2 - 6, vx: 110, vy: -260, a: 0, w: 5, age: 0, life: 1.7, kind: 'cloth', c: '', s: 1, art: `${e.armor} ${small} 1` }); floats.push({ x: Math.min(WIDTH - 24, e.x), y: e.y - 40, text: `+${e.points}`, big: false, age: 0 }); say(dogPortrait(e.who!), `${DOG_NAME[e.who!]} has lost the ${ARMOR[e.armor!].name}. Now any cat will do.`); }
    else if (e.type === 'hurt') burst(e.kind!, 0, e.x, e.y, 0, 0.3);
    else if (e.type === 'break') { crack(e.kind!); burst(e.kind!, e.id!, e.x, e.y, e.a!, 1); floats.push({ x: Math.min(WIDTH - 24, e.x), y: Math.min(-20, e.y), text: `+${e.points}`, big: false, age: 0 }); }
    else if (e.type === 'fade') bits.push({ x: e.x, y: e.y, vx: 0, vy: 0, a: e.a!, w: 0, age: 0, life: 0.6, kind: 'still', c: '', s: 1, art: `${e.kind} ${e.id! % SHADES}` });
    else if (e.type === 'happy') { biscuit(); const half = PIECES[e.who!].h! / 2; walkers.push({ art: e.who!, x: e.x, y: e.y + half, vy: -230, wait: 0, age: 0, biscuit: true }); puffs.push({ x: e.x, y: e.y, age: 0, r: 22 }); floats.push({ x: Math.min(WIDTH - 40, e.x), y: e.y - 30, text: `+${points(DOG)}`, big: true, age: 0 }); const l = LINES[e.how!]; say(dogPortrait(e.who!), DOG_NAME[e.who!] + l[game.no % l.length]); }
    else if (e.type === 'next') walkers.push({ art: e.cat!, x: e.x, y: Math.min(0, e.y + CAT_R), vy: -120, wait: 0, age: 0, biscuit: false });
    else if (e.type === 'won') { if (lesson >= 0 && lesson < 2) { const n = lesson + 1; setTimeout((g: Game) => { if (g === game) teach(n); }, 900, game); wonSound(); } else { finishLessons(); const id = LEVELS[game.no - 1].id; if (!isDone(game.no)) save.done.push(id); wonSound(); setTimeout(ending, 900, game, save.best[id] ?? 0); save.best[id] = Math.max(save.best[id] ?? 0, score(game).total); keep(); } }
    else if (e.type === 'out') { if (lesson >= 0) setTimeout((g: Game) => { if (g === game) teach(lesson, ['Nearly! The further back you drag, the further he flies.', 'Nearly! Drag down more, so that he goes over the boxes.', 'Winston is still in. Once more!'][lesson]); }, 700, game); else setTimeout(ending, 500, game, 0); }
  }
  status();
}
// Windows are part of the stage and not the browser's own top layer, which would not turn with the room.
function show(html: string, cls = '') { sheet.className = cls; sheet.innerHTML = html; $('veil').className = cls; $('veil').hidden = false; canvas.inert = document.querySelector('header')!.inert = cardBox.inert = true; if (!sheet.open) sheet.show(); enter(); sheet.scrollTop = 0; sheet.querySelector<HTMLElement>('h2')?.focus({ preventScroll: true }); }
/** An open window is one step of the browser's history, so that the Back button closes it before it leaves the game. */
let going = false;
const enter = () => { if (!going && location.hash !== '#card') history.pushState(null, '', '#card'); };
addEventListener('popstate', () => { if (going) { going = false; if (sheet.open) enter(); return; } if (!sheet.open || location.hash === '#card') return; if (sheet.classList.contains('end')) start(game.no, game.phase === 'won' ? 0 : game.misses); else close(); });
function hide() { if (sheet.open && location.hash === '#card' && !going) { going = true; history.back(); } $('veil').hidden = true; canvas.inert = document.querySelector('header')!.inert = cardBox.inert = false; if (sheet.open) sheet.close(); sheet.className = ''; dirty = true; }
function ending(g: Game, before: number) {
  if (g !== game || sheet.open || (g.phase !== 'won' && g.phase !== 'out')) return;
  const n = g.dogs.filter(d => !d.happy), last = g.no === LEVELS.length, won = g.phase === 'won', s = score(g), home = s.cats / 250, dogs = g.dogs.length - n.length, stars = won ? starsFor(LEVELS[g.no - 1], s.total) : 0;
  const rows = `<table class="count"><tr><td>Biscuits: ${dogs} ${dogs === 1 ? 'dog' : 'dogs'}</td><td>${points(s.dogs)}</td></tr><tr><td>Broken: ${g.broken} ${g.broken === 1 ? 'thing' : 'things'}</td><td>${points(s.broken)}</td></tr>${won ? `<tr><td>Stayed home: ${home} ${home === 1 ? 'cat' : 'cats'}</td><td>${points(s.cats)}</td></tr>` : ''}<tr><td>Total${won ? before && before >= s.total ? ` <small>(best ${points(before)})</small>` : before ? ' <small>(your best yet)</small>' : '' : ''}</td><td>${points(s.total)}</td></tr></table>`;
  if (won) show(`<h2 tabindex="-1">Biscuits for everyone${shown(stars)}</h2>${rows}<div class="row"><button data-do="again">Again</button><button class="go" data-do="${last ? 'party' : 'next'}">${last ? 'Go on in' : 'Next fort'}</button></div>`, 'end');
  else show(`<h2 tabindex="-1">${n.map(d => DOG_NAME[d.who]).join(n.length > 2 ? ', ' : ' and ')} ${n.length > 1 ? 'are' : 'is'} still in there</h2>${rows}<div class="row"><button class="${canHelp(g) ? '' : 'go'}" data-do="again">Try again</button>${canHelp(g) ? '<button class="go" data-do="extra">Call one more cat</button>' : ''}</div>`, 'end');
  sheet.querySelectorAll('.count tr').forEach((r, i) => setTimeout(() => { r.classList.add('in'); if (sheet.open) tick(i); }, 120 + i * 260));
}
/** After the last fort, and from the list ever after. */
function party() {
  const got = allStars(), most = LEVELS.length * 3, left = LEVELS.filter((_, i) => !isDone(i + 1)).length;
  show(`${together()}<h2 tabindex="-1">Room for everyone</h2><p>It turns out the dogs only wanted company. And the cats only wanted a fort. ${got === most ? `All ${most} stars are yours. Time for a nap.` : `You have ${got} of ${most} stars.${left ? ` ${left === 1 ? 'One fort is' : `${left} forts are`} still standing, too.` : ' The rest are still in there, behind better shots.'}`}</p><div class="row"><button data-do="close">Back to the fort</button><button class="go" data-do="${got === most ? 'close' : 'stars'}">${got === most ? 'Nap' : 'Look for stars'}</button></div>`, 'party');
}
const list = () => { const from = shelfOf * 10; show(`<div class="head"><h2 tabindex="-1">Pillow Fort</h2><a class="all" href="https://clesiemo3.com/games/"><span aria-hidden="true">‹</span> All games</a></div><div class="rooms" role="tablist">${ROOMS.map((r, i) => `<button role="tab" aria-selected="${i === shelfOf}" data-room="${i}" class="${i === shelfOf ? 'now' : ''}">${r.name}</button>`).join('')}</div><div class="levels">${LEVELS.slice(from, from + 10).map((l, k) => { const i = from + k; return `<button data-level="${i + 1}" class="${i + 1 === game.no && lesson < 0 ? 'now' : ''}"><span>${i + 1} ${shown(starsOf(i + 1))}</span>${l.name}</button>`; }).join('')}</div><div class="row"><button data-do="sound">Sound ${sound.on ? 'on' : 'off'}</button><button data-do="teach">First lessons</button>${isDone(LEVELS.length) ? '<button data-do="party">Everyone</button>' : ''}<button data-do="progress">Your progress</button><button class="go" data-do="close">Back to the fort</button></div>`, 'list'); };
/** Achievements, sign-in, reports and updates. The report's own window lies above this one, which stays open: closing it here would take a step back in the browser's history, and that closes the report. */
function progress() {
  const won = LEVELS.filter((_, i) => isDone(i + 1)).length, sum = LEVELS.reduce((n, l) => n + (save.best[l.id] ?? 0), 0);
  show(`<div class="head"><h2 tabindex="-1">Your progress</h2><button data-do="list">Levels</button><button class="go" data-do="close">Back to the fort</button></div><p>${won} of ${LEVELS.length} forts, ${allStars()} of ${LEVELS.length * 3} stars, and ${points(sum)} points if you add up your best.</p><div class="cols"><div id="feats"></div><div><div id="saves"><p>Your progress is saved on this device only.</p></div><div id="report"></div><div id="version"></div></div></div>`, 'progress');
  feats.panel($('feats')); if (W > 600) $('feats').querySelector('details')!.open = true; // there is room beside the rest
  saves.panel($('saves')); reports.panel($('report'), () => {}); updates.panel($('version'));
}
const PHONE = `<svg viewBox="0 0 80 80" fill="none" stroke="${INK}" stroke-width="4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="10" y="26" width="60" height="32" rx="7" fill="#ffd257"/><path d="M18 38V46"/><path d="M28 14Q46 4 60 16M60 6V17H49"/></svg>`;
const turnNote = () => show(`${PHONE}<h2 tabindex="-1">Turn your phone sideways</h2><p>The living room is a wide one.</p><div class="row"><button class="go" data-do="turned">I have</button></div>`, 'turn');
sheet.addEventListener('click', e => {
  const b = (e.target as HTMLElement).closest('button'); if (!b) return; const d = b.dataset; wake();
  if (d.room) { shelfOf = Number(d.room); list(); } else if (d.level) { finishLessons(); start(Number(d.level)); } else if (d.do === 'next') start(game.no + 1); else if (d.do === 'again') start(game.no, game.phase === 'won' ? 0 : game.misses); else if (d.do === 'list') list(); else if (d.do === 'progress') progress(); else if (d.do === 'party') party(); else if (d.do === 'stars') { shelfOf = Math.max(0, Math.floor(LEVELS.findIndex((_, i) => starsOf(i + 1) < 3) / 10)); list(); } else if (d.do === 'teach') teach(0);
  else if (d.do === 'extra') { help(game); earn('one-more'); hide(); more(); } else if (d.do === 'sound') { sound.on = !sound.on; keep(); b.textContent = `Sound ${sound.on ? 'on' : 'off'}`; } else if (d.do === 'close') close(); else if (d.do === 'turned') { save.turned = true; keep(); hide(); } dirty = true;
});
const over = () => lesson < 0 && (game.phase === 'won' || game.phase === 'out');
function close() { hide(); if (over()) ending(game, 0); }
addEventListener('keydown', e => { if (e.key === 'Escape' && sheet.open && !sheet.classList.contains('end')) close(); });
const more = () => { status(); say(catFace(game.cats[0]), `${CATS[game.cats[0]].name} heard there were biscuits.`); dirty = true; };
$('levels').innerHTML = ICON.menu; $('again').innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.600" stroke-linecap="round" stroke-linejoin="round"><path d="M19 12A7 7 0 1 1 16.500 6.500M17 2.500V7H12.500"/></svg>';
$('levels').onclick = list; $('again').onclick = () => lesson >= 0 ? teach(lesson) : start(game.no, game.misses);
$('cats').onclick = e => {
  const b = (e.target as HTMLElement).closest('button'); if (!b || lesson >= 0 || wob.size || game.phase !== 'aim') return; const i = Number(b.dataset.cat); told = null;
  if (choose(game, i)) { asked = true; status(); } else if (idle.open) { idle.close(); asked = false; card(); } else { const id = game.cats[0]; asked = newsOn ? !asked : !(asked || !save.seen[id]); if (!asked && !newsOn && !save.seen[id]) { save.seen[id] = true; keep(); } card(); } dirty = true;
};
cardBox.onclick = e => { if (cardBox.classList.contains('lesson')) { /* only its button */ } else { cardBox.classList.toggle('wide'); return; }  if ((e.target as HTMLElement).closest('[data-do=skip]')) { finishLessons(); start(1); } };
$('extra').onclick = () => { if (help(game)) { earn('one-more'); more(); } };
canvas.addEventListener('pointerdown', e => {
  wake(); if (drag) return; if (frozen) { frozen = false; trick(game); events(); return; } if (canTrick(game) && lesson !== 1) { trick(game); events(); return; } if (game.phase !== 'aim') return;
  if (game.level.vac && (newsOn || asked || told)) { newsOn = asked = false; told = null; } // read, so off it goes
  const p = toStage(view, e.clientX, e.clientY); drag = { id: e.pointerId, x: p.x, y: p.y, dx: 0, dy: 0 }; try { canvas.setPointerCapture(e.pointerId); } catch { /* a pretend finger */ }
});
canvas.addEventListener('pointermove', e => { if (drag?.id !== e.pointerId) return; const p = toStage(view, e.clientX, e.clientY); drag.dx = p.x - drag.x; drag.dy = p.y - drag.y; dirty = true; card(); });
canvas.addEventListener('pointerup', e => { if (drag?.id !== e.pointerId) return; const p = pulled(); drag = null; dirty = true; if (p && launch(game, p)) { reports.note(`${game.fly?.cat} ${p.x} ${p.y}${game.level.vac ? ` at ${game.clock}` : ''}`); facing = p.x > 0 ? -1 : 1; events(); } card(); });
canvas.addEventListener('pointercancel', e => { if (drag?.id === e.pointerId) { drag = null; dirty = true; card(); } });
document.addEventListener('contextmenu', e => e.preventDefault()); document.addEventListener('touchmove', e => { if (!(e.target as Element).closest?.('dialog')) e.preventDefault(); }, { passive: false });
for (const what of ['pointerdown', 'keydown', 'wheel']) addEventListener(what, () => idle.touched(), { capture: true, passive: true });
addEventListener('resize', size); document.addEventListener('visibilitychange', () => { idle.touched(); if (document.hidden) { hush(); drag = null; card(); } });
/** In the second lesson the flight waits where the flop would land on the dog, until the player taps. */
function overDog() { const f = game.fly; if (lesson !== 1 || !f || f.left || f.used >= 0 || f.touched || f.age < 8) return false; const b = f.body, d = game.dogs[0].body, t = (d.y - 30 - b.y) / 640; return b.y < -130 && Math.abs(b.x + b.vx * 0.22 * t - d.x) < 6; }

/** The vacuum drives while the player looks and aims, and stands still as long as there is something to read. */
const rolling = () => !!game.level.vac && lesson < 0 && game.phase === 'aim' && !cardIs && !sheet.open;
/** A window of the shared parts (a report, a question about saves) lies above everything. Time stands still for those too. */
const apart = () => !!document.querySelector('dialog[open]:not(#sheet)');
let before = 0, owed = 0, painted = 0;
function frame(now: number) {
  requestAnimationFrame(frame); if (document.hidden) { before = now; return; } const dt = Math.min(0.05, (now - before) / 1000); before = now;
  if (apart() || (sheet.open && !sheet.classList.contains('end'))) { if (dirty) { dirty = false; follow(0); paint(); } return; } clock += dt; if (told && told.until < clock) { told = null; }
  if (idle.tick(dt, lesson < 0 && game.phase === 'aim' && !drag && !sheet.open && !told && !asked && (newsOn || !!save.seen[game.cats[0]]), game.cats[0], game.level.id)) dirty = true; card();
  if (rolling()) { owed += dt; const was = game.clock; while (owed >= 1 / 120 && rolling()) { wait(game); owed -= 1 / 120; } if (!was && game.clock) rollSound(); if (game.events.length) events(); }
  else if (game.phase === 'fly') { owed += dt * (game.fly?.left && !game.level.vac ? 2 : 1); while (owed >= 1 / 120 && game.phase === 'fly') { if (frozen ||= overDog()) { owed = 0; break; } step(game); owed -= 1 / 120; if (game.fly && !game.fly.left && !game.fly.touched && game.fly.age % 8 === 0) trail.push({ x: game.fly.body.x, y: game.fly.body.y }); if (game.events.length) events(); } } else owed = 0;
  walkers = walkers.filter(o => walk(o, dt)); for (const p of puffs) p.age += dt; puffs = puffs.filter(p => p.age < 0.45); bits = bits.filter(o => drift(o, dt)); for (const o of floats) o.age += dt; for (const [id, t] of wob) if (t + dt > 0.5) wob.delete(id); else wob.set(id, t + dt); floats = floats.filter(o => o.age < (o.big ? 1.6 : 1.1)); snap = Math.max(0, snap - dt);
  const moving = follow(dt), busy = game.phase === 'fly' || rolling() || walkers.length || puffs.length || bits.length || floats.length || lesson >= 0 || drag || moving || snap;
  if (!busy && !dirty && now - painted < 80) return; painted = now; dirty = false; paint(); // at rest, twelve pictures a second are enough for rain and tails
}

const updates = startUpdates(import.meta.env.VITE_BUILD, () => game.shots && lesson < 0 && !over() ? ' This fort starts again.' : '');
/** Another save takes the place of this one: from another device, or from a player's report. */
function replace(text: string | null) { Object.assign(save, read(text)); sound.on = save.sound; keep(); if (game === first && !game.shots && !drag) opening(); if (sheet.classList.contains('list')) list(); else if (sheet.classList.contains('progress')) progress(); dirty = true; }
const reports = startReports({ game: 'pillow-fort', version: import.meta.env.VITE_BUILD, read: () => JSON.stringify(save), apply: replace });
// The phone's keyboard comes up from the bottom of the glass, so whoever types holds the phone upright: from then on the form stands upright too.
document.addEventListener('focusin', e => { const t = e.target as Element; if (t.matches('textarea')) t.closest('dialog.report')?.classList.add('typing'); });
const feats = startFeats(FEATS, () => save, keep);
function earn(id: string) { setTimeout(() => feats.earn(id), 60); } // later, so that the message lies above a window opening now
// Optional sign-in. Before the address is tidied, because coming back from Google uses it too.
const saves = startSaves({ game: 'pillow-fort', merge: join, own: ['sound', 'turned'], started: s => s.done?.length > 0, read: () => JSON.stringify(save), apply: replace, busy: () => game.phase === 'fly' || !!drag || reports.open });
after.keep = () => { saves.changed(); setTimeout(() => feats.check(), 60); };
if (location.hash === '#card') history.replaceState(null, '', location.pathname + location.search);
/** Where a visit starts: the level after the last one won, or the first lesson. */
function opening() { lesson = save.taught ? -1 : 0; lessonNote = ''; begin(save.taught ? newGame(Math.min(LEVELS.length, LEVELS.reduce((n, _, i) => isDone(i + 1) ? i + 1 : n, 0) + 1)) : newGame(1, 0, LESSONS[0])); first = game; }
opening(); feats.check();
size(); if (view.turned && !save.turned) turnNote(); requestAnimationFrame(t => { before = t; frame(t); });
if (import.meta.env.DEV) Object.assign(window, { qa: { idle, get game() { return game; }, get view() { return view; }, get cam() { return cam; }, start, teach, save, progress, deed: earn, launch: (x: number, y: number) => { launch(game, { x, y }); events(); }, trick: () => { frozen = false; trick(game); events(); }, list, score: () => score(game) } });
