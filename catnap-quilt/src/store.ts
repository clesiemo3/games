// Everything saved on this device. Nothing is sent anywhere.
export type Game = { cells: string; elapsed: number; hints: number; done: boolean; at: number; counted?: boolean; treats?: number; retried?: boolean };
export const TREATS = 3;
export const treatsLeft = (g: Game) => g.treats ?? TREATS; // saves from before treats existed have none
type Save = { games: Record<string, Game>; best: Record<string, number>; solved: Record<string, number>; days: string[]; pastDays: string[]; music: boolean; dogs: boolean; autoCross: boolean; tool: 'x' | 'c'; sound: boolean; taught: boolean };
const KEY = 'catnap-quilt-1';
const blank: Save = { games: {}, best: {}, solved: {}, days: [], pastDays: [], music: false, dogs: false, autoCross: false, tool: 'x', sound: true, taught: false };

/** Reads the save, dropping anything damaged. Null if there is nothing to read. */
export function load(): Save | null {
  try {
    const raw = JSON.parse(localStorage.getItem(KEY) ?? 'null');
    if (!raw || typeof raw !== 'object') return null;
    const s: Save = { ...blank, ...raw };
    for (const k of ['games', 'best', 'solved'] as const) if (!s[k] || typeof s[k] !== 'object') s[k] = {};
    for (const k of ['days', 'pastDays'] as const) if (!Array.isArray(s[k])) s[k] = [];
    s.games = Object.fromEntries(Object.entries(s.games).filter(([code, g]) =>
      /^[A-H][0-9A-Z]{5}$/.test(code) && typeof g?.cells === 'string' && [g.elapsed, g.hints, g.at].every(Number.isFinite)));
    return s;
  } catch { return null; }
}
export const save: Save = load() ?? structuredClone(blank);
export function keep() {
  const games = Object.fromEntries(Object.entries(save.games).filter(([, g]) => g.done || /[xcw]/.test(g.cells))
    .sort((a, b) => b[1].at - a[1].at).slice(0, 200));
  try { localStorage.setItem(KEY, JSON.stringify({ ...save, games })); } catch { /* private browsing: play on without saving */ }
}
export function today(shift = 0) {
  const d = new Date();
  d.setDate(d.getDate() + shift);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}
export function streak() {
  let back = save.days.includes(today()) ? 0 : 1, count = 0;
  while (save.days.includes(today(-back))) { back++; count++; }
  return count;
}
