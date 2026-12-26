// Everything saved on this device. It is only sent anywhere if the player signs in or includes it in a problem report.
import { cleanFeats } from '../../shared/feats.ts';
import { COUCHES } from './couches.ts';
import type { Hard } from './make.ts';
export const COUNT = COUCHES.length, HARDS: Hard[] = ['easy', 'medium', 'hard'];
/** got: couch number to 1 (emptied) or 2 (without Undo or a hint, so with a star). days: the same by date. far: endless couches emptied. row: couches of 12 cats or more emptied one after another without Undo or a hint, and the best such row. */
export type Save = { got: Record<string, number>; days: Record<string, number>; far: Record<Hard, number>; hard: Hard; row: number; best: number; dinners: number; seen: string[]; sound: boolean; feats: string[] };
export const KEY = 'off-the-couch-1';
export const blank = (): Save => ({ got: {}, days: {}, far: { easy: 0, medium: 0, hard: 0 }, hard: 'easy', row: 0, best: 0, dinners: 0, seen: [], sound: true, feats: [] });
const whole = (v: unknown, max = 1e6): v is number => Number.isInteger(v) && (v as number) >= 0 && (v as number) <= max;
/** Reads a save, dropping anything damaged and keeping the rest. */
export function read(text: string | null): Save {
  const s = blank();
  try {
    const raw = JSON.parse(text ?? 'null'); if (!raw || typeof raw !== 'object') return s;
    const map = (k: 'got' | 'days', ok: (id: string) => boolean) => { if (raw[k] && typeof raw[k] === 'object') for (const [id, v] of Object.entries(raw[k])) if (ok(id) && (v === 1 || v === 2)) s[k][id] = v; };
    map('got', id => /^[1-9]\d?$/.test(id) && +id <= COUNT); map('days', id => /^\d{4}-\d\d-\d\d$/.test(id));
    for (const h of HARDS) if (whole(raw.far?.[h])) s.far[h] = raw.far[h];
    for (const k of ['row', 'best', 'dinners'] as const) if (whole(raw[k])) s[k] = raw[k];
    if (HARDS.includes(raw.hard)) s.hard = raw.hard; if (typeof raw.sound === 'boolean') s.sound = raw.sound;
    if (Array.isArray(raw.seen)) s.seen = [...new Set<string>(raw.seen.filter((x: unknown) => typeof x === 'string' && /^[a-z0-9-]{1,20}$/.test(x)))].slice(0, 100).sort();
    s.feats = cleanFeats(raw.feats);
  } catch { /* damaged: start afresh */ }
  return s;
}
const stored = () => { try { return localStorage.getItem(KEY); } catch { return null; } };
export const save: Save = read(stored());
export const after = { keep() {} }; // called after every save
export function keep() { try { localStorage.setItem(KEY, JSON.stringify(save)); } catch { /* private browsing: play on without saving */ } after.keep(); }
export const wins = (s = save) => Object.keys(s.got).length;
export const stars = (s = save) => Object.values(s.got).filter(v => v === 2).length;
/** The next two unsolved couches stay open beside the first, so one hard couch never blocks the way. */
export const opened = (s = save) => Math.min(COUNT, wins(s) + 3);
export const next = (s = save) => { for (let n = 1; n <= COUNT; n++) if (!s.got[n]) return n; return 0; };
export const has = (what: string) => save.seen.includes(what);
export const saw = (what: string) => { if (!has(what)) save.seen = [...save.seen, what].sort(); };
