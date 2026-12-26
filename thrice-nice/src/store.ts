// Everything saved on this device. It is only sent anywhere if the player signs in (`saves` in main.ts) or includes it in a problem report (`reports`).
import { revive, type State } from './rules.ts';
import { LEVELS } from './levels.ts';
import { cleanFeats } from '../../shared/feats.ts';
export type Mode = 'level' | 'endless' | 'daily';
export type Run = { mode: Mode; level: number; extra: number; date: string; gifts: number; state: State };
export type Save = {
  v: 1; theme: string; sound: boolean; stars: number[]; runs: Partial<Record<Mode, Run>>; helpers: { poke: number; stir: number };
  tries: number[]; losses: number[]; endless: number; days: Record<string, number>; taught: string[]; feats: string[];
};
export const KEY = 'thrice-nice-1', MOST = 9;
export const blank = (): Save => ({ v: 1, theme: 'bakery', sound: true, stars: LEVELS.map(() => 0), runs: {}, helpers: { poke: 1, stir: 1 }, tries: LEVELS.map(() => 0), losses: LEVELS.map(() => 0), endless: 0, days: {}, taught: [], feats: [] });

const word = (v: unknown): v is string => typeof v === 'string' && /^[\w-]{1,30}$/.test(v); // a save can come from somebody else's report
/** Turns whatever was saved into a save that works, dropping only the damaged parts. */
export function repair(text: string | null): Save {
  const s = blank();
  let raw: any;
  try { raw = JSON.parse(text ?? 'null'); } catch { return s; }
  if (!raw || typeof raw !== 'object') return s;
  const count = (v: unknown, top: number) => typeof v === 'number' && Number.isFinite(v) ? Math.min(top, Math.max(0, Math.floor(v))) : 0;
  if (word(raw.theme)) s.theme = raw.theme;
  if (typeof raw.sound === 'boolean') s.sound = raw.sound;
  for (const [key, top] of [['stars', 3], ['tries', 1e6], ['losses', 99]] as const) if (Array.isArray(raw[key])) s[key] = s[key].map((_, i) => count(raw[key][i], top));
  if (raw.helpers && typeof raw.helpers === 'object') s.helpers = { poke: count(raw.helpers.poke, MOST), stir: count(raw.helpers.stir, MOST) };
  s.endless = count(raw.endless, 1e12);
  if (raw.days && typeof raw.days === 'object') for (const [d, n] of Object.entries(raw.days)) if (/^\d{4}-\d\d-\d\d$/.test(d) && count(n, 1e9)) s.days[d] = count(n, 1e9);
  if (Array.isArray(raw.taught)) s.taught = raw.taught.filter(word).slice(0, 40);
  s.feats = cleanFeats(raw.feats);
  for (const mode of ['level', 'endless', 'daily'] as const) {
    const r = raw.runs?.[mode], state = r && revive(r.state);
    if (state && (mode !== 'level' || (Number.isInteger(r.level) && r.level >= 0 && r.level < LEVELS.length)))
      s.runs[mode] = { mode, level: count(r.level, LEVELS.length - 1), extra: count(r.extra, 9), date: word(r.date) ? r.date : '', gifts: count(r.gifts, 1e6), state };
  }
  return s;
}
const read = () => { try { return localStorage.getItem(KEY); } catch { return null; } };
export const save: Save = repair(read());
export const after = { keep() {} }; // called after every save
export function keep() {
  const days = Object.fromEntries(Object.entries(save.days).sort((a, b) => a[0] < b[0] ? 1 : -1).slice(0, 60));
  try { localStorage.setItem(KEY, JSON.stringify({ ...save, days })); } catch { /* private browsing: play on without saving */ }
  after.keep();
}
export function today() { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; }
/** The furthest level that is open. */
export const reached = () => { const i = save.stars.findIndex(n => !n); return i < 0 ? LEVELS.length - 1 : i; };
