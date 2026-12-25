// Everything saved on this device. It is only sent anywhere if the player signs in (`saves` in main.ts) or includes it in a problem report (`reports`).
import type { Deeds } from './holes.ts';
export const STICKS = ['free', 'left', 'middle', 'right'] as const; // free: the joystick appears under the thumb
export type Save = {
  stick: typeof STICKS[number];
  stars: Record<string, number>; best: Record<string, number>; clean: string[]; calm: string[];
  eaten: number; daily: string[]; hole: string; seen: string[]; relaxed: boolean; sound: boolean; taught: boolean;
};
export const KEY = 'pocket-void-1';
export const blank = (): Save => ({ stick: 'free', stars: {}, best: {}, clean: [], calm: [], eaten: 0, daily: [], hole: 'pocket', seen: ['pocket'], relaxed: false, sound: true, taught: false });

const word = (v: unknown): v is string => typeof v === 'string' && /^[\w-]{1,30}$/.test(v); // a save can come from somebody else's report
/** Reads a save, keeping what makes sense and dropping anything damaged. */
export function read(text: string | null): Save {
  const s = blank();
  let raw: Record<string, unknown>;
  try { raw = JSON.parse(text ?? 'null'); } catch { return s; }
  if (!raw || typeof raw !== 'object') return s;
  const stage = (k: string) => /^([1-9]|1\d|20)$/.test(k), obj = (v: unknown) => (v && typeof v === 'object' && !Array.isArray(v) ? Object.entries(v) : []);
  for (const [k, v] of obj(raw.stars)) if (stage(k) && Number.isInteger(v) && v >= 1 && v <= 3) s.stars[k] = v;
  for (const [k, v] of obj(raw.best)) if (stage(k) && Number.isFinite(v) && v >= 0) s.best[k] = v;
  const words = (v: unknown, ok: (k: string) => boolean) => [...new Set((Array.isArray(v) ? v : []).filter((k): k is string => typeof k === 'string' && ok(k)))];
  s.clean = words(raw.clean, stage); s.calm = words(raw.calm, stage);
  s.daily = words(raw.daily, k => /^\d{4}-\d\d-\d\d$/.test(k)).slice(-400);
  s.seen = words(raw.seen, word); if (!s.seen.includes('pocket')) s.seen.push('pocket');
  if (typeof raw.eaten === 'number' && Number.isFinite(raw.eaten) && raw.eaten >= 0) s.eaten = Math.floor(raw.eaten);
  if (word(raw.hole)) s.hole = raw.hole;
  s.stick = STICKS.find(k => k === raw.stick) ?? (raw.side === 'left' || raw.side === 'right' ? raw.side : 'free'); // `side`: for a day in Dec 2026, always saved, 'middle' unless chosen
  for (const k of ['relaxed', 'sound', 'taught'] as const) if (typeof raw[k] === 'boolean') s[k] = raw[k];
  return s;
}
/** Stages won, timed or relaxed. */
export const wonStage = (s: Save, n: number) => !!s.stars[n] || s.calm.includes(String(n));
export function deeds(s: Save): Deeds {
  const stars = Object.values(s.stars);
  return { won: new Set([...Object.keys(s.stars), ...s.calm]).size, stars: stars.reduce((a, b) => a + b, 0), eaten: s.eaten, clean: s.clean.length, daily: s.daily.length, threes: stars.filter(n => n === 3).length, relaxed: s.calm.length };
}
/** A stage opens when the one before it is won. */
export const unlocked = (s: Save, n: number) => n === 1 || wonStage(s, n - 1) || wonStage(s, n);
export function today(d = new Date()) { return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; }

const has = typeof localStorage !== 'undefined';
export const save: Save = read((() => { try { return has ? localStorage.getItem(KEY) : null; } catch { return null; } })());
export const after = { keep() {} }; // called after every save
export function keep() {
  try { localStorage.setItem(KEY, JSON.stringify(save)); } catch { /* private browsing: play on without saving */ }
  after.keep();
}
