// A level's picture as a small drawing: one dot for each bulb, one path for each colour.
import { lay } from './levels.ts';
import { COLOURS } from './words.ts';
const made = new Map<number, string>();
export function thumb(n: number, lit: boolean) {
  const key = lit ? n : -n, had = made.get(key); if (had) return had;
  const by: Record<string, string> = {}; for (const s of lay(n - 1).seeds) by[s.c] = (by[s.c] ?? '') + `M${Math.round(s.x)} ${Math.round(s.y)}h0`;
  const path = (d: string, c: string, o: number, w: number) => `<path d="${d}" stroke="${c}" stroke-opacity="${o}" stroke-width="${w}" stroke-linecap="round"/>`;
  const svg = `<svg viewBox="16 108 368 364" aria-hidden="true">${lit ? Object.entries(by).map(([c, d]) => path(d, COLOURS[c], 0.2, 30) + path(d, COLOURS[c], 1, 17)).join('') : path(Object.values(by).join(''), '#8b95c4', 0.5, 17)}</svg>`; made.set(key, svg); return svg;
}
