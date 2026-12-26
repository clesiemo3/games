// Smooth paths and distances along them. Pure numbers.
export type P = { x: number; y: number };
export const STEP = 4;
export type Path = { pts: P[]; len: number };
export function smooth(way: [number, number][]): Path {
  const raw: P[] = [];
  const at = (i: number) => way[Math.max(0, Math.min(way.length - 1, i))];
  for (let i = 0; i < way.length - 1; i++) {
    const [a, b, c, d] = [at(i - 1), at(i), at(i + 1), at(i + 2)];
    for (let k = 0; k < 40; k++) {
      const t = k / 40, f = (j: 0 | 1) => {
        const m1 = (c[j] - a[j]) * 0.46, m2 = (d[j] - b[j]) * 0.46, t2 = t * t, t3 = t2 * t;
        return (2 * t3 - 3 * t2 + 1) * b[j] + (t3 - 2 * t2 + t) * m1 + (-2 * t3 + 3 * t2) * c[j] + (t3 - t2) * m2;
      };
      raw.push({ x: f(0), y: f(1) });
    }
  }
  raw.push({ x: way.at(-1)![0], y: way.at(-1)![1] });
  const pts: P[] = [raw[0]]; let need = STEP;
  for (let i = 1; i < raw.length; i++) {
    let a = raw[i - 1]; const b = raw[i]; let d = Math.hypot(b.x - a.x, b.y - a.y);
    while (d >= need) { a = { x: a.x + (b.x - a.x) * need / d, y: a.y + (b.y - a.y) * need / d }; pts.push(a); d -= need; need = STEP; }
    need -= d;
  }
  return { pts, len: (pts.length - 1) * STEP };
}
export function pointAt(p: Path, s: number, out: P = { x: 0, y: 0 }): P {
  const k = Math.max(0, Math.min(p.pts.length - 1.001, s / STEP)), i = Math.floor(k), f = k - i, a = p.pts[i], b = p.pts[i + 1];
  out.x = a.x + (b.x - a.x) * f; out.y = a.y + (b.y - a.y) * f; return out;
}
/** `skip`: a stretch that does not count. */
export function nearest(p: Path, x: number, y: number, skip?: [number, number]) {
  let best = 1e9, s = 0;
  p.pts.forEach((q, i) => { if (skip && i * STEP > skip[0] - 14 && i * STEP < skip[1] + 14) return; const d = Math.hypot(q.x - x, q.y - y); if (d < best) { best = d; s = i * STEP; } });
  return { d: best, s };
}
