// Everything saved on this device. It is only sent anywhere if the player signs in (`saves` in main.ts) or includes it in a problem report (`reports`).
import { LEVELS } from './data.ts';
import { MAPS } from './maps.ts';
import { REWARDS } from './rewards.ts';
import type { Slot } from './rewards.ts';
import { pack, unpack } from './sim.ts';
import type { Saved } from './sim.ts';
import { cleanFeats } from '../../shared/feats.ts';
/** Stars and endless bests are kept under the map number plus the level's letter: '4' is House Cat (as in older saves), '4t' Tiny Tiger. */
export type Save = { level: number; wear: Record<Slot, number>; stars: Record<string, number>; endless: Record<string, number>; battle: Saved | null; sound: boolean; speed: number; taught: number; met: string[]; feats: string[] };
export const KEY = 'nine-lives-keep-1';
export const blank = (): Save => ({ level: 1, wear: { cushion: 0, flag: 0, neck: 0, keep: 0 }, stars: {}, endless: {}, battle: null, sound: true, speed: 1, taught: 0, met: [], feats: [] });
const word = (v: unknown): v is string => typeof v === 'string' && /^[\w-]{1,30}$/.test(v); // a save can come from somebody else's report
/** Reads a save, dropping anything damaged and keeping the rest. */
export function read(text: string | null): Save {
  const s = blank();
  try {
    const raw = JSON.parse(text ?? 'null');
    if (!raw || typeof raw !== 'object') return s;
    const ok = (id: string) => MAPS.some(m => LEVELS.some(l => m.id + l.key === id));
    for (const [k, max] of [['stars', 3], ['endless', 9999]] as const) if (raw[k] && typeof raw[k] === 'object')
      for (const [id, v] of Object.entries(raw[k])) if (ok(id) && Number.isInteger(v) && (v as number) > 0) s[k][id] = Math.min(max, v as number);
    if (Number.isInteger(raw.level) && LEVELS[raw.level]) s.level = raw.level;
    if (raw.wear && typeof raw.wear === 'object') for (const r of REWARDS) if (raw.wear[r.slot] === r.id && total(s) >= r.at) s.wear[r.slot] = r.id;
    if (typeof raw.sound === 'boolean') s.sound = raw.sound;
    if ([1, 2, 3].includes(raw.speed)) s.speed = raw.speed;
    if (Number.isInteger(raw.taught)) s.taught = Math.max(0, Math.min(9, raw.taught));
    if (Array.isArray(raw.met)) s.met = raw.met.filter(word).slice(0, 60);
    s.feats = cleanFeats(raw.feats);
    const battle = raw.battle && unpack(raw.battle); if (battle) s.battle = pack(battle);
  } catch { /* damaged: start afresh */ }
  return s;
}
const stored = () => { try { return localStorage.getItem(KEY); } catch { return null; } };
export const save: Save = read(stored());
export const after = { keep() {} }; // called after every save
export function keep() {
  try { localStorage.setItem(KEY, JSON.stringify(save)); } catch { /* private browsing: play on without saving */ }
  after.keep();
}
export const slotOf = (map: number, level: number) => map + LEVELS[level].key;
/** Stars on one map and level. Winning as House Cat covers Kitten too, so nobody has to go back for it. */
export function starsAt(map: number, level: number, s = save): number { const n = s.stars[slotOf(map, level)] ?? 0; return level ? n : Math.max(n, s.stars[slotOf(map, 1)] ?? 0); }
export const levelTotal = (level: number, s = save) => MAPS.reduce((n, m) => n + starsAt(m.id, level, s), 0);
export function total(s = save): number { return LEVELS.reduce((n, _, k) => n + levelTotal(k, s), 0); }
/** Kitten and House Cat are always open; the harder two open by winning the level before on that map. */
export const levelOpen = (map: number, level: number, s = save) => level < 2 || starsAt(map, level - 1, s) > 0;
const won = (map: number, s: Save) => LEVELS.some((_, k) => starsAt(map, k, s) > 0);
/** The furthest map that can be played: a win on any level opens the next. */
export const opened = (s = save) => { let n = 1; while (n < MAPS.length && won(n, s)) n++; return n; };
/** Endless mode opens with the Treat Heist, map 12, where the game first ended. */
export const HEIST = 12;
export const finished = (s = save) => won(HEIST, s);
export const allDone = (s = save) => won(MAPS.length, s);
