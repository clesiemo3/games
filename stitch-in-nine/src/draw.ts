// Stitches and whole samplers on a canvas.
import { get, type Puzzle, type Sheet } from './book.ts';
export const INK = '#33304a', LINEN = '#f1e6cf', THREADS: Record<string, string> = { scraps: '#b9393f', cats: '#33437c', dogs: '#2d6a48', house: '#7b4a94', toys: '#c2562c', library: '#8e2f3f', winter: '#2c6f93', dungeon: '#4c4a6e', deep: '#a02f4a' };
const tone = (c: string, by: number) => '#' + [1, 3, 5].map(i => Math.max(0, Math.min(255, Math.round(parseInt(c.slice(i, i + 2), 16) + by))).toString(16).padStart(2, '0')).join('');
const kept = new Map<string, HTMLCanvasElement>();
/** One cross stitch, `size` real pixels wide: a darker thread below, a lighter one over it. */
function cross(colour: string, size: number) {
  const key = colour + size, old = kept.get(key); if (old) return old; if (kept.size > 400) kept.clear();
  const c = document.createElement('canvas'), g = c.getContext('2d')!, a = size * 0.17, b = size - a; c.width = c.height = size; g.lineCap = 'round';
  const line = (col: string, w: number, x1: number, y1: number, x2: number, y2: number) => { g.strokeStyle = col; g.lineWidth = w; g.beginPath(); g.moveTo(x1, y1); g.lineTo(x2, y2); g.stroke(); };
  line(tone(colour, -34), size * 0.32, a, a, b, b); line(tone(colour, -14), size * 0.2, a, a, b, b); line(tone(colour, -46), size * 0.36, a, b, b, a); line(colour, size * 0.29, a, b, b, a);
  if (size > 14) line(tone(colour, 34), size * 0.07, a + size * 0.04, b - size * 0.12, b - size * 0.12, a + size * 0.04);
  kept.set(key, c); return c;
}
/** `s` is the side in the context's own units, `dpr` how many real pixels one of those is. */
export function stitch(g: CanvasRenderingContext2D, colour: string, x: number, y: number, s: number, dpr: number) {
  if (s * dpr < 5) { g.fillStyle = colour; g.fillRect(x, y, s + 0.2, s + 0.2); return; }
  g.drawImage(cross(colour, Math.round(s * dpr)), x, y, s, s);
}
/** A stitch of a finished picture: full thread, so that the cloth hardly shows between the crosses. */
export function rich(g: CanvasRenderingContext2D, colour: string, x: number, y: number, s: number, dpr: number) { g.globalAlpha = 0.62; g.fillStyle = colour; g.fillRect(x, y, s + 0.3, s + 0.3); g.globalAlpha = 1; stitch(g, colour, x, y, s, dpr); }
export function canvasOf(w: number, h: number, dpr: number, cls = '') { const c = document.createElement('canvas'); c.width = Math.round(w * dpr); c.height = Math.round(h * dpr); c.style.cssText = `width:${w}px;height:${h}px`; c.className = cls; const g = c.getContext('2d')!; g.scale(dpr, dpr); return { c, g }; }
export function picture(g: CanvasRenderingContext2D, p: Puzzle, x: number, y: number, s: number, dpr: number) {
  g.fillStyle = p.cloth; g.fillRect(x - s, y - s, (p.w + 2) * s, (p.h + 2) * s);
  p.paint.forEach((c, i) => { if (c) rich(g, c, x + (i % p.w) * s, y + Math.floor(i / p.w) * s, s, dpr); });
}
/** A finished picture on its own, `across` wide. */
export function framed(p: Puzzle, across: number, dpr: number) { const s = Math.min(across / (p.w + 2), across / (p.h + 2)), { c, g } = canvasOf((p.w + 2) * s, (p.h + 2) * s, dpr, 'framed'); picture(g, p, s, s, s, dpr); return c; }

const FONT: Record<string, string> = { A: '.#./#.#/###/#.#/#.#', B: '##./#.#/##./#.#/##.', C: '.##/#../#../#../.##', D: '##./#.#/#.#/#.#/##.', E: '###/#../##./#../###', F: '###/#../##./#../#..', G: '.###/#.../#.##/#..#/.##.', H: '#.#/#.#/###/#.#/#.#', I: '#/#/#/#/#', L: '#../#../#../#../###', M: '#...#/##.##/#.#.#/#...#/#...#', N: '#..#/##.#/#.##/#..#/#..#', O: '.#./#.#/#.#/#.#/.#.', P: '##./#.#/##./#../#..', R: '##./#.#/##./#.#/#.#', S: '.##/#../.#./..#/##.', T: '###/.#./.#./.#./.#.', U: '#.#/#.#/#.#/#.#/###', W: '#...#/#...#/#.#.#/##.##/#...#', Y: '#.#/#.#/.#./.#./.#.', ' ': '../../../../..' };
export function letters(text: string): { w: number; at: [number, number][] } { let x = 0; const at: [number, number][] = []; for (const c of text.toUpperCase()) { const rows = (FONT[c] ?? '').split('/'); rows.forEach((r, y) => [...r].forEach((v, i) => { if (v === '#') at.push([x + i, y]); })); x += (rows[0]?.length ?? 0) + 1; } return { w: x - 1, at }; }

export type Box = { id: string; x: number; y: number; w: number; h: number };
export type Plan = { w: number; h: number; boxes: Box[]; words: [number, number][] };
const EDGE = 4, plans = new Map<string, Plan>();
/** Where everything on a sampler goes, counted in stitches. */
export function plan(s: Sheet): Plan {
  const old = plans.get(s.id); if (old) return old;
  const per = s.id === 'scraps' ? 4 : 3, rows: string[][] = []; for (let i = 0; i < s.ids.length; i += per) rows.push(s.ids.slice(i, i + per));
  const size = (id: string) => { const p = get(id)!; return { w: p.w + 2, h: p.h + 2 }; }, wide = Math.max(...rows.map(r => r.reduce((n, id) => n + size(id).w + 1, 3)));
  let lines = [s.name]; if (letters(s.name).w > wide - 2) { const w = s.name.split(' '), cut = Math.ceil(w.length / 2); lines = [w.slice(0, cut).join(' '), w.slice(cut).join(' ')]; }
  const W = wide + EDGE * 2, words: [number, number][] = [], boxes: Box[] = []; let y = EDGE + 2;
  for (const l of lines) { const t = letters(l), x = Math.floor((W - t.w) / 2); t.at.forEach(([a, b]) => words.push([x + a, y + b])); y += 7; }
  for (const r of rows) {
    const h = Math.max(...r.map(id => size(id).h)), sum = r.reduce((n, id) => n + size(id).w, 0), gap = Math.floor((wide - sum) / (r.length + 1)); let x = EDGE + Math.ceil((wide - sum - gap * (r.length - 1)) / 2);
    for (const id of r) { const z = size(id); boxes.push({ id, x, y: y + Math.floor((h - z.h) / 2), ...z }); x += z.w + gap; } y += h + 2;
  }
  const out = { w: W, h: y + EDGE - 1, boxes, words }; plans.set(s.id, out); return out;
}
/** A whole sampler: finished pictures in colour, others as a dashed patch with what was stitched so far. */
export function piece(s: Sheet, across: number, dpr: number, done: (id: string) => boolean, part: (id: string) => number[] | null) {
  const p = plan(s), u = across / p.w, { c, g } = canvasOf(across, p.h * u, dpr, 'cloth'), thread = THREADS[s.id], all = s.ids.every(done);
  g.fillStyle = LINEN; g.fillRect(0, 0, across, p.h * u);
  if (u * dpr > 5) { g.fillStyle = '#d9caaa'; const d = Math.max(0.5, u * 0.14); for (let y = 1; y < p.h; y++) for (let x = 1; x < p.w; x++) g.fillRect(x * u - d / 2, y * u - d / 2, d, d); }
  const put = (x: number, y: number, col: string) => stitch(g, col, x * u, y * u, u, dpr);
  for (let x = 1; x < p.w - 1; x++) for (const [y, k] of [[1, 0], [2, 2], [p.h - 2, 0], [p.h - 3, 2]]) if ((x + k) % 4 === 0 || (k === 0 && x % 4 !== 2)) put(x, y, all && x % 8 === 4 ? '#e0a52f' : thread);
  for (let y = 3; y < p.h - 3; y++) for (const [x, k] of [[1, 0], [2, 2], [p.w - 2, 0], [p.w - 3, 2]]) if ((y + k) % 4 === 0 || (k === 0 && y % 4 !== 2)) put(x, y, all && y % 8 === 4 ? '#e0a52f' : thread);
  for (const [x, y] of p.words) put(x, y, thread);
  for (const b of p.boxes) {
    const q = get(b.id)!; if (done(b.id)) { picture(g, q, (b.x + 1) * u, (b.y + 1) * u, u, dpr); continue; }
    g.strokeStyle = '#9c8a68'; g.lineWidth = Math.max(0.6, u * 0.22); g.setLineDash([u, u * 0.8]); g.strokeRect((b.x + 0.4) * u, (b.y + 0.4) * u, (b.w - 0.8) * u, (b.h - 0.8) * u); g.setLineDash([]);
    g.globalAlpha = 0.35; part(b.id)?.forEach((v, i) => { if (v === 1) put(b.x + 1 + i % q.w, b.y + 1 + Math.floor(i / q.w), thread); }); g.globalAlpha = 1;
  }
  return c;
}
