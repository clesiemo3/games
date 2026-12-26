import { finishedTrail } from './trail';
import { cleanFeats } from '../../shared/feats.ts';
// Everything saved on this device. It is only sent anywhere if the player signs in (`saves` in main.ts) or includes it in a problem report (`reports`).
export type Game = { cells: string; elapsed: number; hints: number; done: boolean; at: number; counted?: boolean; treats?: number; retried?: boolean;
  crossed?: boolean; inOrder?: boolean }; // for achievements: ever crossed a square; cats found top row to bottom
export const TREATS = 3;
export const treatsLeft = (g: Game) => g.treats ?? TREATS; // saves from before treats existed have none
type Save = { games: Record<string, Game>; best: Record<string, number>; solved: Record<string, number>; days: string[]; pastDays: string[]; music: boolean; dogs: boolean; autoCross: boolean; tool: 'x' | 'c'; sound: boolean; taught: boolean; trail: string[]; feats: string[] };
const KEY = 'catnap-quilt-1';
export const after = { keep() {} }; // called after every save
const blank: Save = { games: {}, best: {}, solved: {}, days: [], pastDays: [], music: false, dogs: false, autoCross: false, tool: 'x', sound: true, taught: false, trail: [], feats: [] };

/** Reads the save, dropping anything damaged. Null if there is nothing to read. */
export function load(): Save | null { try { return read(localStorage.getItem(KEY)); } catch { return null; } }
export function read(text: string | null): Save | null {
  try {
    const raw = JSON.parse(text ?? 'null');
    if (!raw || typeof raw !== 'object') return null;
    const s: Save = { ...blank, ...raw };
    for (const k of ['games', 'best', 'solved'] as const) if (!s[k] || typeof s[k] !== 'object') s[k] = {};
    for (const k of ['days', 'pastDays'] as const) if (!Array.isArray(s[k])) s[k] = [];
    // These numbers are shown on screen as they are, and a save can come from somebody else's report.
    for (const k of ['best', 'solved'] as const) s[k] = Object.fromEntries(Object.entries(s[k]).filter(([, v]) => Number.isFinite(v)));
    s.games = Object.fromEntries(Object.entries(s.games).filter(([code, g]) =>
      /^[A-H][0-9A-Z]{5}$/.test(code) && typeof g?.cells === 'string' && [g.elapsed, g.hints, g.at, g.treats ?? 0].every(Number.isFinite)));
    s.feats = cleanFeats(s.feats);
    s.trail = finishedTrail({ trail: Array.isArray(s.trail) ? s.trail.filter(c => /^[A-H][0-9A-Z]{5}$/.test(c)) : [], games: s.games });
    return s;
  } catch { return null; }
}
export const save: Save = load() ?? structuredClone(blank);
/** The save as it is stored: without untouched quilts, and only the latest 200. */
export function written() {
  save.trail = finishedTrail(save); // before the oldest quilts are dropped
  const games = Object.fromEntries(Object.entries(save.games).filter(([, g]) => g.done || /[xcw]/.test(g.cells))
    .sort((a, b) => b[1].at - a[1].at).slice(0, 200));
  return JSON.stringify({ ...save, games });
}
export function keep() {
  try { localStorage.setItem(KEY, written()); } catch { /* private browsing: play on without saving */ }
  after.keep();
}
export const replace = (text: string | null) => { Object.assign(save, read(text) ?? structuredClone(blank)); };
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
