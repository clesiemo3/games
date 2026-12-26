// The save, without a screen. Levels are kept under their ids. The first version with 40 levels kept them by number: those are read through FIRST_ORDER.
import { cleanFeats } from '../../shared/feats.ts';
import { CATS, FIRST_ORDER } from './levels.ts';
import type { CatId } from './levels.ts';
export type Save = { /** Ids of the levels won. */ done: string[]; sound: boolean; /** Best points of each level won. */ best: Record<string, number>; /** Tricks the player has used. */ seen: Partial<Record<CatId, boolean>>; /** First lessons finished or skipped. */ taught: boolean; /** Has read "turn your phone". */ turned: boolean; /** Achievements earned. */ feats: string[] };
export const KEY = 'pillow-fort', blank = (): Save => ({ done: [], sound: true, best: {}, seen: {}, taught: false, turned: false, feats: [] });
const ID = /^[a-z][a-z-]{0,40}$/;
/** Reads what it can. An id this version does not know is kept, so that a newer save loses nothing. */
export function read(text: string | null): Save {
  const save = blank(); let s: Record<string, any> = {};
  try { const v = JSON.parse(text ?? '{}'); if (v && typeof v === 'object') s = v; } catch { return save; }
  const got = new Set<string>(); for (const n of Array.isArray(s.done) ? s.done.slice(0, 500) : []) {
    const id = Number.isInteger(n) ? FIRST_ORDER[n - 1] : typeof n === 'string' && ID.test(n) ? n : undefined; if (!id) continue; got.add(id);
    const v = s.best?.[n]; if (Number.isFinite(v) && v > 0 && v < 1e6) save.best[id] = Math.max(Object.hasOwn(save.best, id) ? save.best[id] : 0, Math.floor(v));
  }
  save.done = [...got]; save.sound = s.sound !== false; save.turned = s.turned === true; save.taught = s.taught === true || save.done.length > 0;
  for (const id of Object.keys(CATS) as CatId[]) if (s.seen?.[id] === true) save.seen[id] = true;
  save.feats = cleanFeats(s.feats); return save;
}
