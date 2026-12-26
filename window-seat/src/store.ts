// Everything saved on this device. It is only sent anywhere if the player signs in (`saves` in main.ts) or includes it in a problem report.
import { cleanFeats } from '../../shared/feats.ts';
import { COUNT } from './windows.ts';
/** A game under way is its seed and its moves (see `replay`). `at.id`: a window's number or a date. */
export type Save = { stars: Record<string, number>; days: Record<string, number>; best: number; bestCats: number; left: number; warmed: number; run: { seed: number; moves: string; v: number } | null; at: { id: string; moves: string; v: number } | null; seen: string[]; sound: boolean; feats: string[] };
/** Goes up when the rules or the windows change. A game left half-way under other rules would come back as something else, so it is dropped. */
export const RULES = 2;
export const KEY = 'window-seat-1';
export const blank = (): Save => ({ stars: {}, days: {}, best: 0, bestCats: 0, left: 0, warmed: 0, run: null, at: null, seen: [], sound: true, feats: [] });
const whole = (v: unknown, max = 1e9): v is number => Number.isInteger(v) && (v as number) >= 0 && (v as number) <= max;
const isWindow = (k: string) => /^[1-9]\d?$/.test(k) && Number(k) <= COUNT, isDate = (k: string) => /^\d{4}-\d\d-\d\d$/.test(k), isMoves = (v: unknown): v is string => typeof v === 'string' && v.length <= 9000 && /^([0-2][0-7][0-7])*$/.test(v);
/** Reads a save, dropping anything damaged and keeping the rest. */
export function read(text: string | null): Save {
  const s = blank();
  try {
    const raw = JSON.parse(text ?? 'null'); if (!raw || typeof raw !== 'object') return s;
    const map = (k: 'stars' | 'days', ok: (id: string) => boolean) => { if (raw[k] && typeof raw[k] === 'object') for (const [id, v] of Object.entries(raw[k])) if (ok(id) && whole(v, 3) && v) s[k][id] = v; };
    map('stars', isWindow); map('days', isDate); if (whole(raw.best, 999)) s.best = raw.best; for (const k of ['bestCats', 'left', 'warmed'] as const) if (whole(raw[k])) s[k] = raw[k];
    if (raw.run?.v === RULES && whole(raw.run.seed, 2 ** 31) && isMoves(raw.run.moves)) s.run = { seed: raw.run.seed, moves: raw.run.moves, v: RULES };
    if (raw.at?.v === RULES && typeof raw.at.id === 'string' && (isWindow(raw.at.id) || isDate(raw.at.id)) && isMoves(raw.at.moves)) s.at = { id: raw.at.id, moves: raw.at.moves, v: RULES };
    if (Array.isArray(raw.seen)) s.seen = [...new Set<string>(raw.seen.filter((x: unknown) => typeof x === 'string' && /^[a-z0-9-]{1,20}$/.test(x)))].slice(0, 60).sort();
    if (typeof raw.sound === 'boolean') s.sound = raw.sound; s.feats = cleanFeats(raw.feats);
  } catch { /* damaged: start afresh */ }
  return s;
}
const stored = () => { try { return localStorage.getItem(KEY); } catch { return null; } };
export const save: Save = read(stored());
/** A half-played game from before a change was dropped: home says so, once. */
export const dropped = { note: (() => { try { const raw = JSON.parse(stored() ?? 'null'); return !!((raw?.run?.moves && !save.run) || (raw?.at?.moves && !save.at)); } catch { return false; } })() };
export const after = { keep() {} }; // called after every save
export function keep() { try { localStorage.setItem(KEY, JSON.stringify(save)); } catch { /* private browsing: play on without saving */ } after.keep(); }
export const wins = (s = save) => Object.keys(s.stars).length;
export const total = (s = save) => Object.values(s.stars).reduce((a, b) => a + b, 0);
/** The first window not done yet, or 0. */
export const upNext = (s = save) => { for (let n = 1; n <= COUNT; n++) if (!s.stars[n]) return n; return 0; };
/** Three windows are open at a time, so one hard one never stops anybody. */
export const isOpen = (n: number, s = save) => { let gaps = 0; for (let i = 1; i < n; i++) if (!s.stars[i]) gaps++; return gaps < 3; };
export const has = (what: string) => save.seen.includes(what);
export const saw = (what: string) => { if (!has(what)) save.seen = [...save.seen, what].sort(); };
