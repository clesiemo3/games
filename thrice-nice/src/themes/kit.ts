// Small drawing helpers shared by the themes.
type C = CanvasRenderingContext2D;
export type Paint = string | CanvasGradient;
export const TAU = Math.PI * 2;
export function down(c: C, y0: number, y1: number, ...colors: string[]) {
  const g = c.createLinearGradient(0, y0, 0, y1); colors.forEach((k, i) => g.addColorStop(i / (colors.length - 1), k)); return g;
}
export function glow(c: C, x: number, y: number, r: number, ...colors: string[]) {
  const g = c.createRadialGradient(x, y, 0, x, y, r); colors.forEach((k, i) => g.addColorStop(i / (colors.length - 1), k)); return g;
}
export function shape(c: C, d: string | Path2D, fill?: Paint | null, line?: Paint, width = 5) {
  const p = typeof d === 'string' ? new Path2D(d) : d;
  c.lineJoin = c.lineCap = 'round';
  if (line) { c.strokeStyle = line; c.lineWidth = width; c.stroke(p); } // the line sits half behind the fill, so the edge stays soft
  if (fill) { c.fillStyle = fill; c.fill(p); }
}
export function stroke(c: C, d: string, line: Paint, width: number) { c.lineJoin = c.lineCap = 'round'; c.strokeStyle = line; c.lineWidth = width; c.stroke(new Path2D(d)); }
export function dot(c: C, x: number, y: number, r: number, fill: Paint, line?: Paint, width = 4, ry = r, turn = 0) {
  const p = new Path2D(); p.ellipse(x, y, r, ry, turn, 0, TAU); shape(c, p, fill, line, width);
}
export const shine = (c: C, x: number, y: number, rx: number, ry: number, turn = -0.5, a = 0.55) => dot(c, x, y, rx, `rgba(255,255,255,${a})`, undefined, 0, ry, turn);
/** A closed ring of bumps (n round lobes) or spikes. */
export function ring(n: number, inner: number, outer: number, sharp = false, turn = 0) {
  const p = new Path2D(), at = (a: number, r: number) => [Math.sin(a + turn) * r, -Math.cos(a + turn) * r] as const;
  p.moveTo(...at(0, sharp ? outer : inner));
  for (let i = 0; i < n; i++) {
    const a = i / n * TAU, b = (i + 1) / n * TAU, m = (a + b) / 2;
    if (sharp) { p.lineTo(...at(m, inner)); p.lineTo(...at(b, outer)); }
    else p.bezierCurveTo(...at(a + (b - a) * 0.1, outer * 1.09), ...at(b - (b - a) * 0.1, outer * 1.09), ...at(b, inner));
  }
  p.closePath(); return p;
}
export function box(x: number, y: number, w: number, h: number, r: number) { const p = new Path2D(); p.roundRect(x, y, w, h, r); return p; }
export function mirrored(c: C, draw: () => void) { draw(); c.save(); c.scale(-1, 1); draw(); c.restore(); }
export function clipped(c: C, d: string | Path2D, draw: () => void) { c.save(); c.clip(typeof d === 'string' ? new Path2D(d) : d); draw(); c.restore(); }
/** The same "random" number every time for a given seed. */
export const chance = (n: number) => { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
