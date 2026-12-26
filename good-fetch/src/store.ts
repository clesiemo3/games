// Everything saved on this device. It is only sent anywhere if the player signs in (`saves` in main.ts) or includes it in a problem report (`reports`).
import { cleanFeats } from '../../shared/feats.ts';
import { CATS } from './cats.ts';
import { COUNT } from './levels.ts';
import type { CatId } from './sim.ts';
export type Run = { seed: number; n: number; balls: number };
/** stars and misses go by level number, days by date. `full`: levels where the player lit every single bulb. `seen`: stories and explanations already shown. */
export type Save = { stars: Record<string, number>; misses: Record<string, number>; full: number[]; skip: number[]; days: Record<string, number>; best: number; run: Run | null; lit: number; fetched: number; cats: Record<string, number>; seen: string[]; cat: CatId; sound: boolean; music: boolean; feats: string[] };
export const KEY = 'good-fetch-1';
export const blank = (): Save => ({ stars: {}, misses: {}, full: [], skip: [], days: {}, best: 0, run: null, lit: 0, fetched: 0, cats: {}, seen: [], cat: 'midna', sound: true, music: false, feats: [] });
const whole = (v: unknown, max = 1e9): v is number => Number.isInteger(v) && (v as number) >= 0 && (v as number) <= max;
const isLevel = (k: string) => /^[1-9]\d?$/.test(k) && Number(k) <= COUNT;
/** Reads a save, dropping anything damaged and keeping the rest. */
export function read(text: string | null): Save {
  const s = blank();
  try {
    const raw = JSON.parse(text ?? 'null'); if (!raw || typeof raw !== 'object') return s;
    const map = (k: 'stars' | 'misses' | 'days' | 'cats', ok: (id: string) => boolean, max: number) => { if (raw[k] && typeof raw[k] === 'object') for (const [id, v] of Object.entries(raw[k])) if (ok(id) && whole(v, max)) s[k][id] = v; };
    map('stars', isLevel, 3); map('misses', isLevel, 9999); map('days', id => /^\d{4}-\d\d-\d\d$/.test(id), 3); map('cats', id => CATS.some(c => c.id === id), 1e6);
    for (const k of ['full', 'skip'] as const) if (Array.isArray(raw[k])) s[k] = [...new Set<number>(raw[k].filter((n: unknown) => whole(n, COUNT) && n > 0))].sort((a, b) => a - b);
    for (const k of ['best', 'lit', 'fetched'] as const) if (whole(raw[k])) s[k] = raw[k];
    if (raw.run && whole(raw.run.seed) && whole(raw.run.n, 9999) && whole(raw.run.balls, 999) && raw.run.balls) s.run = { seed: raw.run.seed, n: raw.run.n, balls: raw.run.balls };
    if (Array.isArray(raw.seen)) s.seen = [...new Set<string>(raw.seen.filter((x: unknown) => typeof x === 'string' && /^[a-z0-9-]{1,20}$/.test(x)))].slice(0, 100).sort();
    if (CATS.some(c => c.id === raw.cat)) s.cat = raw.cat;
    for (const k of ['sound', 'music'] as const) if (typeof raw[k] === 'boolean') s[k] = raw[k];
    s.feats = cleanFeats(raw.feats);
  } catch { /* damaged: start afresh */ }
  return s;
}
const stored = () => { try { return localStorage.getItem(KEY); } catch { return null; } };
export const save: Save = read(stored());
export const after = { keep() {} }; // called after every save
export function keep() { try { localStorage.setItem(KEY, JSON.stringify(save)); } catch { /* private browsing: play on without saving */ } after.keep(); }
export const won = (n: number, s = save) => (s.stars[n] ?? 0) > 0;
/** The furthest level that can be played. A level left dark for now opens the next one too. */
export const opened = (s = save) => { let n = 1; while (n < COUNT && (won(n, s) || s.skip.includes(n))) n++; return n; };
export const wins = (s = save) => Object.values(s.stars).filter(v => v > 0).length;
export const total = (s = save) => Object.values(s.stars).reduce((a, b) => a + b, 0);
export const has = (what: string) => save.seen.includes(what);
export const saw = (what: string) => { if (!has(what)) save.seen = [...save.seen, what].sort(); };
export const unlocked = (from: number) => opened() >= from;
