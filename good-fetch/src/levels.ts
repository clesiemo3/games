// Turns pictures into levels: bulbs along each stroke, which ones are wished for, and how many balls. Also the daily and the endless string.
import { PICTURES } from './pictures.ts';
import { TUNED } from './tuned.ts';
import { BELL, BULB, DOOR, GLOBE, MOON, PILLOW, along, nearOn } from './sim.ts';
import type { Level, Pt, Seed, Thing, Track } from './sim.ts';
export const COUNT = 60, PER = 10;
export type Wire = { pts: Pt[]; c: string; fuse: boolean };
export type Built = Level & { id: string; wires: Wire[]; two: number; three: number };

export function dice(seed: number) { let s = seed >>> 0; return () => { s = (s + 0x6d2b79f5) >>> 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
/** A curve through every point. */
function curve(p: Pt[], closed: boolean): Pt[] {
  const out: Pt[] = [], n = p.length, q = (i: number) => (closed ? p[(i + n) % n] : p[Math.max(0, Math.min(n - 1, i))]);
  for (let i = 0; i < (closed ? n : n - 1); i++) for (let k = 0; k < 12; k++) { const t = k / 12, [a, b, c, d] = [q(i - 1), q(i), q(i + 1), q(i + 2)]; out.push([0, 1].map(j => 0.5 * (2 * b[j] + (c[j] - a[j]) * t + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * t * t + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * t * t * t)) as Pt); }
  out.push(closed ? out[0] : p[n - 1]); return out;
}
const arc = (x: number, y: number, rx: number, ry: number, a: number, b: number): Pt[] => { const n = Math.max(8, Math.ceil(Math.abs(b - a) / 8)); return Array.from({ length: n + 1 }, (_, i) => { const t = (a + (b - a) * i / n) * Math.PI / 180; return [x + Math.cos(t) * rx, y + Math.sin(t) * ry]; }); };
type Stroke = { c: string; sharp: boolean; eye: boolean; pts: Pt[]; closed: boolean; dots: boolean; ride: number; fuse: boolean; order: boolean };
export function strokes(art: string[]): Stroke[] {
  return art.flatMap(line => {
    const [head, shape, ...rest] = line.split(/\s+/), nums = rest.flatMap(r => r.split(',')).map(Number), pairs = () => { const o: Pt[] = []; for (let i = 0; i < nums.length; i += 2) o.push([nums[i], nums[i + 1]]); return o; };
    let pts: Pt[], closed = false; const [x, y, r, a, b] = nums;
    switch (shape) {
      case 'L': case 'D': pts = pairs(); break; case 'P': pts = pairs(); pts.push(pts[0]); closed = true; break;
      case 'S': pts = curve(pairs(), false); break; case 'Z': pts = curve(pairs(), true); closed = true; break;
      case 'C': pts = arc(x, y, r, r, -90, 270); closed = true; break; case 'E': pts = arc(x, y, r, a, -90, 270); closed = true; break; case 'A': pts = arc(x, y, r, r, a, b); break;
      default: throw new Error(`stroke ${line}`);
    }
    if (nums.some(n => !Number.isFinite(n))) throw new Error(`numbers in ${line}`);
    const one: Stroke = { c: head[0], eye: head.includes('e'), sharp: shape === 'P' || shape === 'L', pts, closed, dots: shape === 'D', ride: Number(/>(-?\d+)/.exec(head)?.[1] ?? 0), fuse: head.includes('*'), order: head.includes('#') };
    return head.includes('m') ? [one, { ...one, pts: pts.map(([x, y]) => [400 - x, y] as Pt) }] : [one];
  });
}
export function track(pts: Pt[], speed: number): Track { const at = [0]; for (let i = 1; i < pts.length; i++) at.push(at[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1])); return { pts, at, length: at.at(-1)!, speed }; }
export function thing(text: string): Thing {
  const [k, ...rest] = text.split(/\s+/), n = rest.flatMap(r => r.split(',')).map(Number), [x, y] = n;
  if (n.some(v => !Number.isFinite(v))) throw new Error(`numbers in ${text}`);
  switch (k) {
    case 'bar': return { k, x, y, x2: n[2], y2: n[3] }; case 'pillow': case 'moon': return { k, x, y }; case 'bell': return { k, x, y, len: n[2], phase: x / 60 };
    case 'ice': return { k, x, y, len: n[2] }; case 'globe': return { k, x, y, from: n[2], to: n[3] }; case 'wind': return { k, x, y, w: n[2], h: n[3], push: n[4] };
    case 'warm': return { k, x, y, h: n[2] }; case 'door': return { k, x, y, x2: n[2], y2: n[3] };
  }
  throw new Error(`thing ${text}`);
}
/** How far a point is from the solid part of a thing, wherever it may swing. */
export function clear(t: Thing, x: number, y: number): number {
  const d = (a: number, b: number) => Math.hypot(x - a, y - b);
  switch (t.k) {
    case 'bar': { const [a, b] = nearOn(x, y, t.x, t.y, t.x2, t.y2); return d(a, b) - 4; } case 'pillow': return d(t.x, t.y) - PILLOW; case 'moon': return d(t.x, t.y) - MOON; case 'globe': return d(t.x, t.y) - GLOBE - 4;
    case 'door': return Math.min(d(t.x, t.y), d(t.x2, t.y2)) - DOOR - 4; case 'ice': { const [a, b] = nearOn(x, y, t.x, t.y, t.x, t.y + t.len); return d(a, b) - 6; }
    case 'bell': { let m = d(t.x, t.y) - 4; for (let a = -0.62; a <= 0.63; a += 0.155) m = Math.min(m, d(t.x + Math.sin(a) * t.len, t.y + Math.cos(a) * t.len) - BELL - 3); return m; }
    case 'warm': { const [a, b] = nearOn(x, y, t.x, t.y, t.x, t.y + 34); return d(a, b) - 17; } case 'wind': return 99;
  }
}
/** Where bulbs sit on a picture, with wires for drawing. `mirror` turns it round for the daily and the endless string. */
export function lay(n: number, mirror = false): Omit<Built, 'balls' | 'dog' | 'place' | 'two' | 'three' | 'id'> {
  const p = PICTURES[n], seeds: Seed[] = [], tracks: Track[] = [], wires: Wire[] = [], things = (p.things ?? []).map(thing), gap = p.gap ?? 23; let order = 0, fuse = 0;
  const flip = (x: number) => (mirror ? 400 - x : x);
  if (mirror) for (const t of things) { if (t.k === 'wind') { t.x = 400 - t.x - t.w; t.push *= -1; } else t.x = 400 - t.x; if (t.k === 'bar' || t.k === 'door') t.x2 = 400 - t.x2; if (t.k === 'globe') [t.from, t.to] = [360 - t.from, 360 - t.to]; }
  const all = strokes(p.art); if (mirror) for (const s of all) s.pts = s.pts.map(([x, y]) => [flip(x), y]);
  const free = (x: number, y: number) => x > 13 && x < 387 && y > 106 && y < 470 && things.every(t => clear(t, x, y) > BULB + 3) && seeds.every(s => s.track >= 0 || Math.hypot(s.x - x, s.y - y) > 18.5);
  // Those that ride go first: nothing may stand on their track.
  for (const s of all.filter(s => s.ride)) { const t = track(s.pts, s.ride), k = Math.round(t.length / (gap * 1.55)); tracks.push(t); wires.push({ pts: s.pts, c: s.c, fuse: false }); for (let i = 0; i < k; i++) { const [x, y] = along(t, i * t.length / k); seeds.push({ x, y, c: s.c, mark: false, order: 0, fuse: -1, track: tracks.length - 1, s: i * t.length / k }); } }
  const offTrack = (x: number, y: number) => tracks.every(t => t.pts.every(([a, b], i) => { if (!i) return true; const [q, r] = nearOn(x, y, t.pts[i - 1][0], t.pts[i - 1][1], a, b); return Math.hypot(q - x, r - y) > 18.5; }));
  for (const s of all.filter(s => !s.ride)) {
    const t = track(s.pts, 0), k = Math.max(1, Math.round(t.length / gap)), id = s.fuse ? fuse++ : -1; if (!s.dots) wires.push({ pts: s.pts, c: s.c, fuse: s.fuse });
    const spots: Pt[] = s.dots ? s.pts : [];
    if (s.sharp) { s.pts.forEach((p, i) => { if (!i) return; const q = s.pts[i - 1], n = Math.max(1, Math.round(Math.hypot(p[0] - q[0], p[1] - q[1]) / gap)); for (let j = 0; j < n; j++) spots.push([q[0] + (p[0] - q[0]) * j / n, q[1] + (p[1] - q[1]) * j / n]); }); if (!s.closed) spots.push(s.pts.at(-1)!); } // a bulb on every corner
    else if (!s.dots) for (let i = 0; i < (s.closed ? k : k + 1); i++) spots.push(!s.closed && i === k ? s.pts.at(-1)! : along(t, i * t.length / k));
    for (const [x, y] of spots) if (free(x, y) && offTrack(x, y)) seeds.push({ x, y, c: s.c, mark: false, order: s.order ? ++order : 0, fuse: id, track: -1, s: 0, ...(s.eye && { eye: true }) });
  }
  return { name: p.name, seeds, things, tracks, wires };
}
/** Wishes `n` bulbs, spread over the picture. Numbered ones are always wished for. */
export function wish(seeds: Seed[], n: number, seed: number) {
  const roll = dice(seed), pool = seeds.filter(s => !s.order), chosen = seeds.filter(s => s.order);
  for (const s of seeds) s.mark = !!s.order;
  while (chosen.length < n && pool.length) { // each time, the farthest from those chosen out of a few at random
    let best = 0, far = -1; for (let k = 0; k < 4; k++) { const i = Math.floor(roll() * pool.length), d = chosen.length ? Math.min(...chosen.map(c => Math.hypot(c.x - pool[i].x, c.y - pool[i].y))) : 1; if (d > far) { far = d; best = i; } }
    const [s] = pool.splice(best, 1); s.mark = true; chosen.push(s);
  }
}
const DOG = [0, 0, 1, 0, 2, 1, 0, 2, 1, 0]; // Winston first; each dog also guards the level that draws that dog
const dogOf = (n: number) => (n === 29 ? 2 : n === 57 ? 1 : n < 10 ? DOG[n] : [2, 0, 1][n % 3]);
export function level(n: number): Built { // n from 1
  const [marks, balls, two, three, roll] = TUNED[n - 1], l = lay(n - 1); wish(l.seeds, marks, n * 977 + roll); return { ...l, id: String(n), balls, two, three, dog: dogOf(n - 1), place: Math.floor((n - 1) / PER) };
}
/** A level of the day: a picture turned round, with other wishes. The same for everybody. */
export function daily(day: string): Built {
  let h = 2166136261; for (const c of day) h = Math.imul(h ^ c.charCodeAt(0), 16777619) >>> 0;
  const roll = dice(h), n = Math.floor(roll() * COUNT), l = lay(n, roll() < 0.6), [marks, balls, two, three] = TUNED[n];
  wish(l.seeds, marks, h); return { ...l, id: day, balls: balls + 1, two, three, dog: Math.floor(roll() * 3), place: Math.floor(roll() * 6) };
}
/** Picture number `i` (from 0) of an endless string. Balls carry over, and more bulbs are wished for as it goes on. */
export function endless(seed: number, i: number): Built {
  const roll = dice(seed + i * 7919), deck = Array.from({ length: COUNT }, (_, k) => k), mix = dice(seed + Math.floor(i / COUNT)); for (let k = COUNT - 1; k; k--) { const j = Math.floor(mix() * (k + 1)); [deck[k], deck[j]] = [deck[j], deck[k]]; }
  const n = deck[i % COUNT], l = lay(n, roll() < 0.5); wish(l.seeds, Math.min(l.seeds.length, Math.max(8 + Math.floor(i * 0.7), l.seeds.filter(s => s.order).length)), seed + i); return { ...l, id: 'string', balls: 0, two: 0, three: 0, dog: Math.floor(roll() * 3), place: Math.floor(i / 2) % 6 };
}
export const START = 9, gift = (i: number) => (i < 6 ? 5 : i < 14 ? 4 : 3); // balls at the start, and for each finished picture
