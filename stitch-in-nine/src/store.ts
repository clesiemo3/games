// Everything saved on this device. It is only sent anywhere if the player signs in (`saves` in main.ts) or includes it in a problem report (`reports`).
import { cleanFeats } from '../../shared/feats.ts';
import { BOOK, IDS } from './book.ts';
import { isDay } from './daily.ts';
/** `done` by picture and `days` by date: 1 is finished, 2 is finished without Check or Show me. `parts`: unfinished pictures, one digit a square
 *  (0 open, 1 stitched, 2 marked empty) after letters for what was used: h help, u unpicked, m marks. `seen`: things already explained or shown. */
export type Save = { done: Record<string, number>; days: Record<string, number>; parts: Record<string, string>; seen: string[]; stitches: number; last: string; auto: boolean; above: boolean; sound: boolean; feats: string[] };
export const KEY = 'stitch-in-nine-1', OPENS = 4;
export const blank = (): Save => ({ done: {}, days: {}, parts: {}, seen: [], stitches: 0, last: '', auto: false, above: false, sound: true, feats: [] });
const isPart = (id: string) => /^[a-z]{1,20}$/.test(id) || (id.startsWith('day-') && isDay(id.slice(4)));
/** Reads a save, dropping anything damaged and keeping the rest. */
export function read(text: string | null): Save {
  const s = blank();
  try {
    const raw = JSON.parse(text ?? 'null'); if (!raw || typeof raw !== 'object') return s;
    const of = (k: string) => (raw[k] && typeof raw[k] === 'object' && !Array.isArray(raw[k]) ? Object.entries(raw[k]) : []);
    // An id this version does not know is kept: a newer copy may have more pictures.
    for (const [id, v] of of('done').slice(0, 999)) if (/^[a-z]{1,20}$/.test(id) && (v === 1 || v === 2)) s.done[id] = v;
    for (const [id, v] of of('days').slice(0, 9999)) if (isDay(id) && (v === 1 || v === 2)) s.days[id] = v;
    for (const [id, v] of of('parts').slice(-60)) if (isPart(id) && typeof v === 'string' && /^h?u?m?[012]{25,225}$/.test(v)) s.parts[id] = v;
    if (Array.isArray(raw.seen)) s.seen = [...new Set<string>(raw.seen.filter((x: unknown) => typeof x === 'string' && /^[a-z0-9-]{1,30}$/.test(x)))].slice(0, 100).sort();
    if (Number.isInteger(raw.stitches) && raw.stitches >= 0 && raw.stitches < 1e9) s.stitches = raw.stitches;
    if (typeof raw.last === 'string' && isPart(raw.last)) s.last = raw.last;
    for (const k of ['auto', 'above', 'sound'] as const) if (typeof raw[k] === 'boolean') s[k] = raw[k];
    s.feats = cleanFeats(raw.feats);
  } catch { /* damaged: start afresh */ }
  return s;
}
const stored = () => { try { return localStorage.getItem(KEY); } catch { return null; } };
export const save: Save = read(stored());
export const after = { keep() {} }; // called after every save
export function keep() { try { localStorage.setItem(KEY, JSON.stringify(save)); } catch { /* private browsing: play on without saving */ } after.keep(); }
export const has = (what: string) => save.seen.includes(what);
export const saw = (what: string) => { if (!has(what)) save.seen = [...save.seen, what].sort(); };
export const inSheet = (n: number, s = save) => BOOK[n].ids.filter(id => s.done[id]).length;
export const total = (s = save) => IDS.filter(id => s.done[id]).length;
/** A sampler opens after four pictures of the one before it, and stays open. */
export const isOpen = (n: number, s = save): boolean => n === 0 || inSheet(n, s) > 0 || inSheet(n - 1, s) >= OPENS;
/** The easiest picture still to do, going through the samplers in order. */
export const next = (s = save) => BOOK.flatMap((b, n) => (isOpen(n, s) ? b.ids : [])).find(id => !s.done[id]) ?? '';
export const cellsIn = (part: string) => [...part.replace(/^[hum]*/, '')].map(Number);
