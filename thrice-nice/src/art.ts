// Draws each picture once per theme and size, and keeps it. Small: about 40 pictures of roughly 100 pixels.
import type { Piece } from './rules.ts';
import type { Theme } from './themes/index.ts';
import { dot, shape } from './themes/kit.ts';

export const UNITS = 116; // the drawing box is 100, with a little room for outlines
export const pictureOf = (p: Piece) => p.item ? 'item' : p.s === 'wild' ? 'wild' : `p${p.k}${p.s ?? ''}`;

export function paint(c: CanvasRenderingContext2D, theme: Theme, key: string) {
  c.save();
  if (key === 'wild') theme.wild(c);
  else if (key === 'item') theme.item(c);
  else if (key === 'lock') theme.lock(c);
  else if (key[0] === 'b') theme.block(c, +key[1]);
  else if (key[0] === 'c') theme.cover(c, +key[1]);
  else if (key === 'guest') theme.guest(c);
  else if (key === 'o') theme.crate(c);
  else if (key === 'u') { dot(c, 0, 0, 44, theme.css.accent, '#3a2432', 5); dot(c, 0, 0, 31, '#fffdf6'); dot(c, 0, 0, 19, 'rgba(0,0,0,0)', theme.css.accent, 5); }
  else if (key[0] === 'o') crate(c, theme, +key[1]);
  else if (key[0] === 'q') bell(c, theme, +key[1]);
  else if (key[0] === 'u') spot(c, theme, +key[1]);
  else if (key[0] === 'y') badge(c, theme, +key[1]);
  else if (key === 'zip' || key === 'puff') theme[key](c);
  else {
    const piece = theme.pieces[+key[1]], kind = key.slice(2);
    if (kind) {
      c.save();
      if (kind === 'puff') theme.puff(c);
      else {
        if (kind === 'col') c.rotate(Math.PI / 2);
        theme.zip(c);
      }
      c.restore();
      // Drawn on its own first, so the pale halo goes around the whole piece and not around every line in it.
      const m = c.getTransform(), scale = Math.hypot(m.a, m.b), side = Math.ceil(80 * scale), flat = document.createElement('canvas'); flat.width = flat.height = side;
      const f = flat.getContext('2d')!; f.translate(side / 2, side / 2); f.scale(scale * 0.71, scale * 0.71); piece.draw(f);
      c.save(); c.shadowColor = '#ffffff'; c.shadowBlur = 3 * scale; for (let n = 0; n < 2; n++) c.drawImage(flat, -40, -40, side / scale, side / scale); c.restore(); flat.width = flat.height = 0;
      if (kind !== 'puff') { if (kind === 'col') c.rotate(Math.PI / 2); for (const s of [1, -1]) shape(c, `M${s * 39} -9 L${s * 49} 0 L${s * 39} 9Z`, '#fff', 'rgba(40,20,40,.75)', 5); }
    } else piece.draw(c);
  }
  c.restore();
}
/** The theme's box, with the piece it wants shown in a pale window. */
function crate(c: CanvasRenderingContext2D, theme: Theme, k: number) {
  theme.crate(c);
  dot(c, 0, 2, 28, '#fffdf6', 'rgba(50,25,35,.75)', 5);
  c.save(); c.translate(0, 2); c.scale(0.52, 0.52); theme.pieces[k].draw(c); c.restore();
}
/** The theme's bell and two lamps underneath, lit as it fills. The third knock rings it. */
function bell(c: CanvasRenderingContext2D, theme: Theme, n: number) {
  c.save(); c.translate(0, -8); c.scale(0.86, 0.86); theme.bell(c); c.restore();
  for (let i = 0; i < 2; i++) dot(c, (i * 2 - 1) * 14, 39, 10, i < n - 1 ? '#ffdd33' : '#fffdf6', '#3a2432', 5);
}
/** A place setting: a plate in the wanted piece's colour, wide enough to show round whatever stands on it. */
function spot(c: CanvasRenderingContext2D, theme: Theme, k: number) {
  dot(c, 0, 0, 46, theme.pieces[k].color, '#3a2432', 5);
  dot(c, 0, 0, 35, 'rgba(255,255,255,.55)');
}
/** The corner label of a place setting: the wanted piece, small, on a tag. */
function badge(c: CanvasRenderingContext2D, theme: Theme, k: number) {
  dot(c, 0, 0, 44, '#fffdf6', '#3a2432', 9);
  c.save(); c.scale(0.76, 0.76); theme.pieces[k].draw(c); c.restore();
}
export class Art {
  private kept = new Map<string, HTMLCanvasElement>();
  theme: Theme; size: number;
  constructor(theme: Theme, size: number) { this.theme = theme; this.size = Math.max(8, Math.round(size)); } // size: one square in real pixels
  get(key: string) {
    let made = this.kept.get(key);
    if (!made) {
      made = document.createElement('canvas');
      made.width = made.height = Math.ceil(this.size * UNITS / 100);
      const c = made.getContext('2d')!;
      c.translate(made.width / 2, made.height / 2); c.scale(this.size / 100, this.size / 100);
      if (key[0] === 'p' && !key.slice(2) || key === 'item') { c.shadowColor = this.theme.css.shade; c.shadowOffsetY = this.size * 0.03; c.shadowBlur = this.size * 0.02; c.scale(0.94, 0.94); }
      if (key[0] === 'p' && !key.slice(2)) { // shadow under the whole drawing, not under each line of it
        const flat = document.createElement('canvas'); flat.width = flat.height = made.width;
        const f = flat.getContext('2d')!; f.translate(flat.width / 2, flat.height / 2); f.scale(this.size / 100 * 0.94, this.size / 100 * 0.94);
        paint(f, this.theme, key); c.setTransform(1, 0, 0, 1, 0, 0); c.drawImage(flat, 0, 0); flat.width = flat.height = 0;
      } else { c.shadowColor = 'transparent'; paint(c, this.theme, key); }
      this.kept.set(key, made);
    }
    return made;
  }
  drop() { for (const c of this.kept.values()) c.width = c.height = 0; this.kept.clear(); }
}
/** A picture for a button, chip or window. */
export function picture(theme: Theme, key: string, size: number, label = '') {
  const c = document.createElement('canvas'), scale = Math.min(devicePixelRatio || 1, 2);
  c.width = c.height = Math.round(size * scale); c.style.width = c.style.height = size + 'px'; c.className = 'pic';
  if (label) { c.setAttribute('role', 'img'); c.setAttribute('aria-label', label); } else c.setAttribute('aria-hidden', 'true');
  const g = c.getContext('2d')!; g.scale(c.width / UNITS, c.width / UNITS); g.translate(UNITS / 2, UNITS / 2);
  if (key === 'score') star(g, theme); else paint(g, theme, key);
  return c;
}
function star(c: CanvasRenderingContext2D, theme: Theme) {
  const p = new Path2D(); for (let i = 0; i < 10; i++) { const a = i / 10 * Math.PI * 2, r = i % 2 ? 21 : 43; p.lineTo(Math.sin(a) * r, -Math.cos(a) * r); } p.closePath();
  shape(c, p, '#ffc93c', theme.css.ink === '#efeaff' ? '#7a4d10' : theme.css.ink, 8); dot(c, -9, -10, 5, 'rgba(255,255,255,.8)');
}
/** The tray the pieces sit on, any shape. Drawn with its top left square at 0,0. */
export function tray(c: CanvasRenderingContext2D, theme: Theme, floor: number[], w: number, cell: number) {
  const b = theme.board, each = (f: (x: number, y: number) => void) => floor.forEach((on, i) => { if (on) f(i % w, Math.floor(i / w)); });
  const plate = (color: string, grow: number, r: number, dy = 0) => { const p = new Path2D(); each((x, y) => {
    p.roundRect(x * cell - grow, y * cell - grow + dy, cell + grow * 2, cell + grow * 2, r);
    if (x < w - 1 && floor[y * w + x + 1]) p.rect((x + 0.5) * cell, y * cell - grow + dy, cell, cell + grow * 2); // no notches between neighbours
    if (floor[(y + 1) * w + x]) p.rect(x * cell - grow, (y + 0.5) * cell + dy, cell + grow * 2, cell);
  }); c.fillStyle = color; c.fill(p); };
  c.save(); c.shadowColor = theme.css.shade; c.shadowBlur = 16; c.shadowOffsetY = 6; plate(b.rim, 6, 12, 2); c.restore();
  plate(b.edge, 4, 10); plate(b.a, 1, 5);
  each((x, y) => { if ((x + y) % 2) { c.fillStyle = b.b; c.beginPath(); c.roundRect(x * cell + 0.5, y * cell + 0.5, cell - 1, cell - 1, 5); c.fill(); } });
}
