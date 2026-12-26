// Everything saved on this device. It is only sent anywhere if the player signs in (`saves` in main.ts) or includes it in a problem report (`reports`).
import { cleanFeats } from '../../shared/feats.ts';
import { PERKS, PERK_IDS, UPGRADE_IDS, UPGRADE_LEVELS, noPerks, noUpgrades } from './data.ts';
import type { Perks, Upgrades } from './data.ts';
import { STAGES } from './stages.ts';
/** `won` holds the most soldiers brought home, stage by stage; its length is how many stages are beaten. */
export type Save = { v: 1; coins: number; up: Upgrades; perks: Perks; won: number[]; best: number; sound: boolean; taught: boolean; feats: string[] };
const KEY = 'gate-squad';
export const blank = (): Save => ({ v: 1, coins: 0, up: noUpgrades(), perks: noPerks(), won: [], best: 0, sound: true, taught: false, feats: [] });
const whole = (v: unknown, max: number) => (typeof v === 'number' && Number.isFinite(v) ? Math.min(max, Math.max(0, Math.floor(v))) : 0);

/** Turns whatever was stored into a save that works, keeping every part that still makes sense. */
export function clean(raw: unknown): Save {
  const s = blank();
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return s;
  const r = raw as Record<string, unknown>, part = (v: unknown) => (v && typeof v === 'object' ? v as Record<string, unknown> : {}), up = part(r.up), perks = part(r.perks);
  s.coins = whole(r.coins, 1e6); s.best = whole(r.best, 1e6);
  for (const id of UPGRADE_IDS) s.up[id] = whole(up[id], UPGRADE_LEVELS);
  for (const id of PERK_IDS) s.perks[id] = whole(perks[id], PERKS[id].costs.length);
  s.feats = cleanFeats(r.feats);
  if (Array.isArray(r.won)) s.won = r.won.slice(0, STAGES.length).map(n => whole(n, 9999));
  s.sound = r.sound !== false; s.taught = r.taught === true || s.won.length > 0;
  return s;
}
export function read(text: string | null): Save { try { return clean(JSON.parse(text ?? 'null')); } catch { return blank(); } }
function stored() { try { return localStorage.getItem(KEY); } catch { return null; } }
export const save: Save = read(stored());
export const after = { keep() {} }; // called after every save
export function keep() {
  try { localStorage.setItem(KEY, JSON.stringify(save)); } catch { /* private browsing: play on without saving */ }
  after.keep();
}
