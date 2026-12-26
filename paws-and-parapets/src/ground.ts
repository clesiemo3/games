// Paints the still background of a map once: floor, path, cushions and furniture.
import { THINGS } from './art-world.ts';
import { H, W } from './maps.ts';
import type { GameMap } from './maps.ts';
import { GATE, pathsOf, spotKind } from './sim.ts';
import type { Path } from './path.ts';
import { pic } from './sprites.ts';
import type { Want } from './sprites.ts';
export const INK = '#2b2a33';
const dice = (seed: number) => () => (seed = seed * 48271 % 2147483647) / 2147483647;

/** The paths as they are drawn: they begin further out, so that no end shows beside a narrow map. Between two doors there is nothing to draw. */
function drawn(m: GameMap): Path[] {
  const all = whole(m); if (m.hides !== 'doors' || !m.tunnel) return all;
  const [p, ...rest] = all, a = m.tunnel[0] / 4 + 24, b = m.tunnel[1] / 4 + 24; return [{ len: 0, pts: p.pts.slice(0, a + 1) }, { len: 0, pts: p.pts.slice(b) }, ...rest];
}
const whole = (m: GameMap): Path[] => pathsOf(m).map(({ pts, len }) => { const [a, b] = pts; return { len, pts: [...Array.from({ length: 24 }, (_, i) => ({ x: a.x + (a.x - b.x) * (24 - i), y: a.y + (a.y - b.y) * (24 - i) })), ...pts] }; });

/** No deckchairs on the sea: the pier and the grotto have things of their own. */
const things = (m: GameMap) => THINGS[m.id === 19 ? 6 : m.id === 22 ? 7 : m.region];
type Put = { key: string; x: number; y: number; w: number; h: number };
/** Furniture goes where it covers neither path, cushion nor keep. Room to spare around the map gets some too. */
export function furnish(m: GameMap, area: { l: number; t: number; r: number; b: number }): Put[] {
  const r = dice(m.id * 977 + 5), out: Put[] = [], pts = drawn(m).flatMap(p => p.pts.filter((_, i) => i % 3 === 0)), end = pathsOf(m)[0].pts.at(-1)!, wide = (area.r - area.l) * (area.b - area.t) / (W * H);
  for (let i = 0; i < 900 * wide && out.length < 13 * wide; i++) {
    const k = Math.floor(r() * things(m).length), th = things(m)[k], size = 0.78, w = th.w * size, h = th.h * size, x = area.l + r() * (area.r - area.l), y = area.t + r() * (area.b - area.t);
    const clear = (px: number, py: number, gap: number) => Math.max(Math.abs(px - x) - w / 2, 0) ** 2 + Math.max(y - h - py, py - y, 0) ** 2 > gap * gap;
    if (y - h < area.t - 10 || !pts.every(p => clear(p.x, p.y, 25)) || !m.spots.every(([a, b]) => clear(a, b - 12, 36)) || !clear(end.x, end.y - 20, 52) || (m.beam && !clear(m.beam.x, m.beam.y - 20, 60)) || (m.sprinkler && !clear(m.sprinkler.x + 18, m.sprinkler.y - 8, 14)) || out.some(o => Math.abs(o.x - x) < (o.w + w) / 2 + 8 && Math.abs(o.y - o.h / 2 - y + h / 2) < (o.h + h) / 2 + 8) || out.filter(o => o.key === `thing${k}`).length > 3 * wide) continue;
    out.push({ key: `thing${k}`, x, y, w, h });
  }
  return out.sort((a, b) => a.y - b.y);
}
export const thingWants = (m: GameMap): Want[] => things(m).map((t, i) => ({ key: `thing${i}`, art: t.art, box: [-3, -5, t.w + 6, t.h + 8], width: (t.w + 6) * 0.78 }));

function trace(c: CanvasRenderingContext2D, p: Path, from = 0, to = p.pts.length - 1) { c.beginPath(); for (let i = from; i <= to; i++) i === from ? c.moveTo(p.pts[i].x, p.pts[i].y) : c.lineTo(p.pts[i].x, p.pts[i].y); }

export function paintGround(c: CanvasRenderingContext2D, m: GameMap, a: { l: number; t: number; r: number; b: number }) {
  const r = dice(m.id * 31 + 7), paths = drawn(m), wide = a.r - a.l, tall = a.b - a.t;
  c.lineJoin = c.lineCap = 'round';
  if (m.region === 0) {
    if (m.id === 2) { // kitchen tiles
      const n = 40; c.fillStyle = '#e9dcc3'; c.fillRect(a.l, a.t, wide, tall);
      for (let y = Math.floor(a.t / n); y * n < a.b; y++) for (let x = Math.floor(a.l / n); x * n < a.r; x++) { c.fillStyle = (x + y) & 1 ? '#b9d0cb' : ['#efe4cd', '#ebdfc6', '#f2e8d4'][Math.floor(r() * 3)]; c.fillRect(x * n, y * n, n - 1.5, n - 1.5); }
    } else { // floorboards
      c.fillStyle = ['#b98a5c', '', '#aa7c57', '#9a6b48'][m.id - 1]; c.fillRect(a.l, a.t, wide, tall);
      const tone = [['#dcae7c', '#d6a673', '#e0b485'], [], ['#cfa17a', '#c99a72', '#d5a983'], ['#c08d66', '#ba865f', '#c69470']][m.id - 1];
      for (let y = Math.floor(a.t / 26) * 26; y < a.b; y += 26) { for (let x = a.l - r() * 120; x < a.r;) { const w = 90 + r() * 90; c.fillStyle = tone[Math.floor(r() * 3)]; c.fillRect(x, y, w - 1.4, 24.6); c.fillStyle = 'rgba(90,50,20,.16)'; c.beginPath(); c.arc(x + 7, y + 12, 1.4, 0, 7); c.arc(x + w - 9, y + 12, 1.4, 0, 7); c.fill(); x += w; } c.fillStyle = 'rgba(90,50,20,.28)'; c.fillRect(a.l, y + 24.4, wide, 1.6); }
    }
  } else if (m.region === 1) { // lawn
    c.fillStyle = '#93c06c'; c.fillRect(a.l, a.t, wide, tall);
    for (let i = 0; i < 26 * wide * tall / (W * H); i++) { c.fillStyle = r() < 0.5 ? 'rgba(120,172,84,.55)' : 'rgba(170,208,126,.5)'; c.beginPath(); c.ellipse(a.l + r() * wide, a.t + r() * tall, 26 + r() * 44, 14 + r() * 22, 0, 0, 7); c.fill(); }
    c.strokeStyle = 'rgba(70,120,50,.55)'; c.lineWidth = 1.8;
    for (let i = 0; i < 90 * wide * tall / (W * H); i++) { const x = a.l + r() * wide, y = a.t + r() * tall; c.beginPath(); c.moveTo(x - 4, y - 6); c.lineTo(x - 1, y); c.lineTo(x, y - 8); c.moveTo(x + 1, y); c.lineTo(x + 5, y - 6); c.stroke(); }
    for (let i = 0; i < 26 * wide * tall / (W * H); i++) { const x = a.l + r() * wide, y = a.t + r() * tall; c.fillStyle = ['#fff', '#ffe27a', '#f6b3c4'][i % 3]; for (let k = 0; k < 5; k++) { c.beginPath(); c.arc(x + Math.cos(k * 1.257) * 2.6, y + Math.sin(k * 1.257) * 2.6, 1.7, 0, 7); c.fill(); } c.fillStyle = '#e9a53c'; c.beginPath(); c.arc(x, y, 1.5, 0, 7); c.fill(); }
  } else if (m.region === 3) { // snow, with somebody's paw prints
    c.fillStyle = '#e6eff7'; c.fillRect(a.l, a.t, wide, tall);
    for (let i = 0; i < 24 * wide * tall / (W * H); i++) { c.fillStyle = r() < 0.5 ? 'rgba(200,218,234,.6)' : 'rgba(255,255,255,.85)'; c.beginPath(); c.ellipse(a.l + r() * wide, a.t + r() * tall, 28 + r() * 48, 12 + r() * 20, 0, 0, 7); c.fill(); }
    for (let i = 0; i < 9 * wide * tall / (W * H); i++) { let x = a.l + r() * wide, y = a.t + r() * tall; const d = r() * 6.3; c.fillStyle = 'rgba(140,170,198,.55)'; for (let k = 0; k < 5; k++) { const s = k % 2 ? 4 : -4, px = x - Math.sin(d) * s, py = y + Math.cos(d) * s; c.beginPath(); c.arc(px, py, 2.6, 0, 7); for (const t of [-0.7, 0, 0.7]) { const q = d + t; c.moveTo(px + Math.cos(q) * 4.4 + 1.2, py + Math.sin(q) * 4.4); c.arc(px + Math.cos(q) * 4.4, py + Math.sin(q) * 4.4, 1.2, 0, 7); } c.fill(); x += Math.cos(d) * 12; y += Math.sin(d) * 12; } }
    c.fillStyle = '#fff'; for (let i = 0; i < 80 * wide * tall / (W * H); i++) { c.beginPath(); c.arc(a.l + r() * wide, a.t + r() * tall, 1 + r(), 0, 7); c.fill(); }
  } else if (m.region === 4) { // sand, water under the pier, or the floor of a grotto
    const sea = m.id === 19, deep = m.id === 22; c.fillStyle = sea ? '#5fb0c9' : deep ? '#84bdb8' : '#f2dcaa'; c.fillRect(a.l, a.t, wide, tall);
    for (let i = 0; i < 24 * wide * tall / (W * H); i++) { c.fillStyle = sea ? (r() < 0.5 ? 'rgba(70,152,184,.5)' : 'rgba(126,200,218,.5)') : deep ? (r() < 0.5 ? 'rgba(100,164,160,.6)' : 'rgba(164,212,202,.5)') : r() < 0.5 ? 'rgba(228,196,138,.55)' : 'rgba(253,238,200,.7)'; c.beginPath(); c.ellipse(a.l + r() * wide, a.t + r() * tall, 26 + r() * 44, 10 + r() * 18, 0, 0, 7); c.fill(); }
    c.strokeStyle = sea ? 'rgba(236,250,255,.75)' : deep ? 'rgba(60,120,118,.4)' : 'rgba(190,150,90,.45)'; c.lineWidth = sea ? 2.2 : 1.6;
    for (let i = 0; i < 60 * wide * tall / (W * H); i++) { const x = a.l + r() * wide, y = a.t + r() * tall; c.beginPath(); c.moveTo(x - 9, y); c.quadraticCurveTo(x - 4.500, y - 4, x, y); c.quadraticCurveTo(x + 4.500, y + 4, x + 9, y); c.stroke(); }
    if (m.id === 20) for (let i = 0; i < 9 * wide * tall / (W * H); i++) { const x = a.l + r() * wide, y = a.t + r() * tall, w = 24 + r() * 26; for (const [k, col] of [[1.18, '#a99b86'], [1, '#5fb0c9'], [0.6, '#8fd0de']] as const) { c.fillStyle = col; c.beginPath(); c.ellipse(x, y, w * k, w * 0.6 * k, 0, 0, 7); c.fill(); } }
    if (!sea) for (let i = 0; i < 16 * wide * tall / (W * H); i++) { const x = a.l + r() * wide, y = a.t + r() * tall; c.fillStyle = ['#fbc4d6', '#fff6ea', '#f2a07b'][i % 3]; c.strokeStyle = 'rgba(120,80,60,.5)'; c.lineWidth = 1; c.beginPath(); c.moveTo(x, y + 3); c.arc(x, y + 1, 4.500, Math.PI, 0); c.closePath(); c.fill(); c.stroke(); }
  } else if (m.region === 5) { // a dream: evening sky, with clouds to walk on
    c.fillStyle = '#a99ad9'; c.fillRect(a.l, a.t, wide, tall);
    for (let i = 0; i < 22 * wide * tall / (W * H); i++) { const x = a.l + r() * wide, y = a.t + r() * tall, w = 22 + r() * 30; c.fillStyle = r() < 0.4 ? 'rgba(240,196,222,.5)' : 'rgba(214,206,244,.62)'; c.beginPath(); for (const [k, up, s] of [[-0.7, 0, 0.5], [0, -0.22, 0.7], [0.7, 0, 0.5]]) { c.moveTo(x + (k + s) * w, y + up * w); c.arc(x + k * w, y + up * w, s * w, 0, 7); } c.fill('nonzero'); }
    for (let i = 0; i < 46 * wide * tall / (W * H); i++) { const x = a.l + r() * wide, y = a.t + r() * tall, q = 2 + r() * 3; c.fillStyle = i % 4 ? '#fff6d8' : '#ffe08a'; c.beginPath(); for (let k = 0; k < 8; k++) c.lineTo(x + Math.cos(k * 0.785) * (k % 2 ? q * 0.35 : q), y + Math.sin(k * 0.785) * (k % 2 ? q * 0.35 : q)); c.fill(); }
  } else { // roof tiles by moonlight
    c.fillStyle = '#3d3f6b'; c.fillRect(a.l, a.t, wide, tall);
    let row = 0;
    for (let y = Math.floor(a.t / 17) * 17; y < a.b + 20; y += 17, row++) for (let x = Math.floor(a.l / 26) * 26 - (row & 1) * 13; x < a.r + 26; x += 26) { c.fillStyle = ['#474a7c', '#43467a', '#4c5083', '#40426f'][Math.floor(r() * 4)]; c.beginPath(); c.moveTo(x, y - 6); c.lineTo(x + 25, y - 6); c.lineTo(x + 25, y + 6); c.quadraticCurveTo(x + 12.500, y + 19, x, y + 6); c.closePath(); c.fill(); c.strokeStyle = 'rgba(25,24,52,.55)'; c.lineWidth = 1.4; c.beginPath(); c.moveTo(x, y + 6); c.quadraticCurveTo(x + 12.500, y + 19, x + 25, y + 6); c.stroke(); }
    const glow = c.createRadialGradient(a.r - 60, a.t + 40, 10, a.r - 60, a.t + 40, 420); glow.addColorStop(0, 'rgba(214,222,255,.4)'); glow.addColorStop(1, 'rgba(214,222,255,0)'); c.fillStyle = glow; c.fillRect(a.l, a.t, wide, tall);
  }
  // the path: every way is drawn one layer at a time, so crossings join up
  const layer = (width: number, color: string, dash: number[] = [], from = 0) => { c.lineWidth = width; c.strokeStyle = color; c.setLineDash(dash); for (const p of paths) { trace(c, p, from); c.stroke(); } c.setLineDash([]); };
  c.save(); c.shadowColor = 'rgba(0,0,0,.25)'; c.shadowOffsetY = 4; layer(47, [INK, '#5f8a45', INK, '#6d7f94', m.id === 19 ? INK : '#a07b4c', '#5b4c96'][m.region]); c.restore();
  if (m.region === 0) {
    const [out, inn, dot] = [['#b8483f', '#cf6a55', '#f1d9a6'], ['#3f7f8d', '#5fa3ab', '#f3e8c8'], ['#5d8a5c', '#7fae78', '#f3e8c8'], ['#7a5796', '#9a78b4', '#f3dfa8']][m.id - 1];
    layer(42, out); layer(33, dot); layer(30, inn);
    for (const p of paths) for (let i = 6; i < p.pts.length - 4; i += 9) { const q = p.pts[i], n = p.pts[i + 1], ang = Math.atan2(n.y - q.y, n.x - q.x); c.save(); c.translate(q.x, q.y); c.rotate(ang); c.fillStyle = dot; c.globalAlpha = 0.75; c.beginPath(); c.moveTo(-6, 0); c.lineTo(0, -6); c.lineTo(6, 0); c.lineTo(0, 6); c.fill(); c.fillStyle = out; c.globalAlpha = 1; c.beginPath(); c.arc(0, 0, 2, 0, 7); c.fill(); c.restore(); }
  } else if (m.region === 1) {
    layer(43, '#c9a26b'); layer(36, '#e2c48e');
    for (const p of paths) for (let i = 0; i < p.pts.length; i += 2) { const q = p.pts[i], x = q.x + (r() - 0.5) * 32, y = q.y + (r() - 0.5) * 32; c.fillStyle = r() < 0.5 ? 'rgba(160,120,70,.4)' : 'rgba(255,240,205,.75)'; c.beginPath(); c.ellipse(x, y, 1.5 + r() * 2.6, 1.2 + r() * 1.7, 0, 0, 7); c.fill(); }
  } else if (m.region === 3) { // trodden down to the cobbles
    layer(43, '#a9bccd'); layer(37, '#b7aca3');
    for (const p of paths) for (let i = 0; i < p.pts.length; i++) { const q = p.pts[i], x = q.x + (r() - 0.5) * 30, y = q.y + (r() - 0.5) * 30; c.fillStyle = r() < 0.55 ? 'rgba(140,128,120,.55)' : r() < 0.6 ? 'rgba(214,205,196,.8)' : 'rgba(247,251,255,.85)'; c.beginPath(); c.ellipse(x, y, 2.6 + r() * 3, 2 + r() * 2, 0, 0, 7); c.fill(); }
  } else if (m.region === 5) { // moonlight, with a hem of stars
    layer(43, '#8674c4'); layer(37, '#f6e8c8'); layer(24, '#fdf5df');
    for (const p of paths) for (let i = 4; i < p.pts.length - 2; i += 7) { const q = p.pts[i]; c.fillStyle = i % 2 ? '#e6c98a' : '#d9b8dc'; c.beginPath(); for (let k = 0; k < 8; k++) c.lineTo(q.x + Math.cos(k * 0.785) * (k % 2 ? 1.6 : 4.4), q.y + Math.sin(k * 0.785) * (k % 2 ? 1.6 : 4.4)); c.fill(); }
  } else {
    const pale = m.region === 4; layer(43, pale ? '#a87b4e' : '#8d6a4e'); layer(39, pale ? '#dcb888' : '#b08a66');
    for (const p of paths) for (let i = 1; i < p.pts.length - 1; i += 3) { const q = p.pts[i], n = p.pts[i + 1], ang = Math.atan2(n.y - q.y, n.x - q.x); c.save(); c.translate(q.x, q.y); c.rotate(ang); c.strokeStyle = pale ? 'rgba(120,80,40,.55)' : 'rgba(60,38,30,.6)'; c.lineWidth = 1.6; c.beginPath(); c.moveTo(0, -19); c.lineTo(0, 19); c.stroke(); if (i % 2) { c.fillStyle = 'rgba(255,235,200,.16)'; c.fillRect(1, -19, 10, 38); } c.restore(); }
  }
  for (const z of m.zones ?? []) { // ice shines, and a sleepy patch is soft
    c.save(); c.beginPath(); c.arc(z.x, z.y, z.r, 0, 7);
    if (z.kind === 'ice') { c.fillStyle = 'rgba(150,212,240,.72)'; c.fill(); c.strokeStyle = 'rgba(255,255,255,.95)'; c.lineWidth = 4; c.stroke(); c.clip(); c.lineWidth = 3; c.strokeStyle = 'rgba(255,255,255,.75)'; for (let k = -3; k < 4; k++) { c.beginPath(); c.moveTo(z.x + k * 24 - 14, z.y + 12 + (k & 1) * 16); c.lineTo(z.x + k * 24 + 8, z.y - 12 + (k & 1) * 16); c.stroke(); } }
    else { c.fillStyle = 'rgba(226,150,200,.5)'; c.fill(); c.strokeStyle = 'rgba(255,246,223,.95)'; c.lineWidth = 3.5; c.setLineDash([9, 8]); c.stroke(); c.setLineDash([]); c.clip(); c.strokeStyle = 'rgba(255,246,252,.7)'; c.lineWidth = 2; for (let k = 0; k < 11; k++) { const x = z.x + (r() - 0.5) * z.r * 1.7, y = z.y + (r() - 0.5) * z.r * 1.7; c.beginPath(); c.ellipse(x, y, 7, 3, r() * 3, 0, 7); c.stroke(); } }
    c.restore();
  }
  if (m.sprinkler) { const s = m.sprinkler; c.fillStyle = 'rgba(80,150,190,.22)'; c.beginPath(); c.arc(s.x, s.y, s.r, 0, 7); c.fill(); }
  if (m.tunnel && m.hides !== 'doors') { // an earth mound (or a greenhouse roof, or the arch of a bridge) hides this stretch
    const p = pathsOf(m)[0], from = Math.round(m.tunnel[0] / 4) + 2, to = Math.round(m.tunnel[1] / 4) - 2, glass = m.region === 2, arch = m.hides === 'bridge';
    for (const [w, col] of arch ? [[56, INK], [50, '#8a94a6'], [40, '#a4adbd']] as const : glass ? [[58, INK], [52, '#5f8f86'], [40, '#86bcae'], [14, '#b9e3d5']] as const : [[62, INK], [56, '#6f9a4c'], [44, '#86b45d'], [22, '#a3cb78']] as const) { c.lineWidth = w; c.strokeStyle = col; c.lineCap = 'round'; trace(c, p, from, to); c.stroke(); }
    if (glass) for (let i = from; i <= to; i += 6) { const q = p.pts[i], n = p.pts[i + 1], ang = Math.atan2(n.y - q.y, n.x - q.x); c.save(); c.translate(q.x, q.y); c.rotate(ang); c.strokeStyle = 'rgba(43,42,51,.6)'; c.lineWidth = 2; c.beginPath(); c.moveTo(0, -26); c.lineTo(0, 26); c.stroke(); c.restore(); }
    for (const [i, turn] of [[from - 3, 0], [to + 3, Math.PI]] as const) { const q = p.pts[i], n = p.pts[i + 1], ang = Math.atan2(n.y - q.y, n.x - q.x) + turn; c.save(); c.translate(q.x, q.y); c.rotate(ang); c.fillStyle = '#2a1c18'; c.strokeStyle = INK; c.lineWidth = 3; c.beginPath(); c.ellipse(0, 0, 11, 20, 0, 0, 7); c.fill(); c.stroke(); c.restore(); }
  }
  if (m.tunnel && m.hides === 'bridge') { // and the bridge itself, over the arch
    const p = pathsOf(m)[0], mid = p.pts[Math.round((m.tunnel[0] + m.tunnel[1]) / 8)]; let at = 0, best = 1e9;
    p.pts.forEach((q, i) => { const d = Math.hypot(q.x - mid.x, q.y - mid.y); if (Math.abs(i * 4 - (m.tunnel![0] + m.tunnel![1]) / 2) > 120 && d < best) { best = d; at = i; } });
    c.lineCap = 'butt'; for (const [w, col, k] of [[58, INK, 13], [52, '#d8573f', 13], [44, INK, 13], [40, '#c89a62', 13]] as const) { c.lineWidth = w; c.strokeStyle = col; trace(c, p, at - k, at + k); c.stroke(); }
    for (let i = at - 12; i <= at + 12; i += 3) { const q = p.pts[i], n = p.pts[i + 1], ang = Math.atan2(n.y - q.y, n.x - q.x); c.save(); c.translate(q.x, q.y); c.rotate(ang); c.strokeStyle = 'rgba(80,48,26,.6)'; c.lineWidth = 1.8; c.beginPath(); c.moveTo(0, -20); c.lineTo(0, 20); c.stroke(); c.restore(); } c.lineCap = 'round';
    for (const i of [at - 13, at + 13]) { const q = p.pts[i], n = p.pts[i + 1], ang = Math.atan2(n.y - q.y, n.x - q.x); for (const s of [-1, 1]) { const x = q.x - Math.sin(ang) * 25 * s, y = q.y + Math.cos(ang) * 25 * s; c.fillStyle = '#e6b84c'; c.strokeStyle = INK; c.lineWidth = 2.4; c.beginPath(); c.arc(x, y - 3, 5, 0, 7); c.fill(); c.stroke(); } }
  }
  for (const p of pathsOf(m)) { // the way into the keep: a cardboard tunnel, its other end behind the walls
    const n = p.pts.length - 1, from = n - Math.round(GATE / 4), q = p.pts[from], b = p.pts[from + 2], ang = Math.atan2(b.y - q.y, b.x - q.x);
    c.lineCap = 'butt'; for (const [w, col] of [[56, INK], [50, '#cf9f62'], [40, '#d9ab6e'], [16, '#e8c48c']] as const) { c.lineWidth = w; c.strokeStyle = col; trace(c, p, from, n); c.stroke(); } c.lineCap = 'round';
    c.save(); c.translate(q.x, q.y); c.rotate(ang); c.strokeStyle = INK; c.lineWidth = 3; c.fillStyle = '#efd9a4'; c.beginPath(); c.ellipse(0, 0, 13, 27, 0, 0, 7); c.fill(); c.stroke(); c.fillStyle = '#4a3322'; c.beginPath(); c.ellipse(0, 0, 9, 21, 0, 0, 7); c.fill(); c.stroke(); c.restore();
  }
  m.spots.forEach(([x, y], i) => { const img = pic(`spot-${spotKind(m, i)}`); if (img) c.drawImage(img, x - 31, y - 27, 62, 62); });
  for (const t of furnish(m, a)) { const img = pic(t.key); if (img) c.drawImage(img, t.x - t.w / 2, t.y - t.h, t.w, t.w * img.height / img.width); }
  if (m.sprinkler) { const s = m.sprinkler; c.fillStyle = '#4a505c'; c.strokeStyle = INK; c.lineWidth = 2.4; c.beginPath(); c.ellipse(s.x + 18, s.y - 6, 7, 5, 0, 0, 7); c.fill(); c.stroke(); c.fillRect(s.x + 16, s.y - 18, 4, 11); }
}
