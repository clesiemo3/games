// Everything saved on this device. It is only sent anywhere if the player signs in (`saves` in main.ts) or includes it in a problem report.
import { CATS, CAT_IDS, ITEMS, ITEM_MAX, OPENS, WING_IDS, DEEPEST, ROOMS, itemOf, places } from './data.ts';
import type { HeroId, WingId } from './data.ts';
import { FOES } from './foes.ts';
import { STORY } from './areas.ts';
import { ODDS, TREE, spentOn } from './dreams.ts';
import { cleanFeats } from '../../shared/feats.ts';
export type Place = 'stairs' | WingId;
/** One way down: how deep, which room, and the floor that was too much last time (0: none). `held` counts rooms since then. */
export type Spot = { floor: number; room: number; stuck: number; held: number };
/** What a proper nap ends. */
export type Run = { seed: number; best: number; kibble: number; earned: number; time: number; levels: Partial<Record<HeroId, number>>; place: Place; stay: boolean; odd: string | null; spots: Record<Place, Spot> };
export type Team = { front: HeroId[]; back: HeroId[]; worn: Partial<Record<HeroId, [string, string]>> };
export type Save = {
  at: number; lent: number; owed: number; // when time was last counted (see `since`)
  deep: number; ended: boolean; run: Run; buttons: number; sewn: number; dreamt: number; naps: number; tree: Record<string, number>; done: string[];
  teams: Team[]; team: number; picks: Partial<Record<HeroId, [number, number]>>; gear: Record<string, number>; slept: Record<string, number>; camp: string[];
  seen: string[]; auto: boolean; stats: { rooms: number; boops: number; mice: number; losses: number }; feats: string[]; sound: boolean; buy: number;
};
export const KEY = 'catnaps-and-catacombs-1';
export const spot = (floor = 1): Spot => ({ floor, room: 0, stuck: 0, held: 0 });
export const freshRun = (seed: number, floor = 1, odd: string | null = null): Run => ({ seed, best: floor, kibble: 0, earned: 0, time: 0, levels: {}, place: 'stairs', stay: false, odd,
  spots: { stairs: spot(floor), pantry: spot(floor), sewing: spot(floor), attic: spot(floor) } });
export const blank = (seed = 7): Save => ({
  at: 0, lent: 0, owed: 0, deep: 1, ended: false, run: freshRun(seed), buttons: 0, sewn: 0, dreamt: 0, naps: 0, tree: {}, done: [],
  teams: [0, 1, 2].map(() => ({ front: ['fighter'], back: ['wizard'], worn: {} })), team: 0, picks: {}, gear: {}, slept: {}, camp: [],
  seen: [], auto: true, stats: { rooms: 0, boops: 0, mice: 0, losses: 0 }, feats: [], sound: false, buy: 1,
});
export const joined = (deep: number, id: HeroId) => deep >= CATS[id].from;
export const seats = (tree: Record<string, number>) => 1 + (tree.fire ?? 0);
/** No number in a save goes above this, so nothing can turn into Infinity. */
export const MOST = 1e200;
const n = (v: unknown, max = MOST, min = 0) => (typeof v === 'number' && Number.isFinite(v) ? Math.max(min, Math.min(max, v)) : min);
const whole = (v: unknown, max: number, min = 0) => Math.floor(n(v, max, min));
const obj = (v: unknown): Record<string, any> => (v && typeof v === 'object' && !Array.isArray(v) ? v as Record<string, any> : {});
const only = (v: unknown, ok: (x: any) => boolean): any[] => (Array.isArray(v) ? [...new Set(v.filter(x => typeof x === 'string' && ok(x)))] : []);
const counts = (v: unknown, ids: string[], max: (id: string) => number) => Object.fromEntries(ids.map(id => [id, whole(obj(v)[id], max(id))]).filter(([, x]) => (x as number) > 0)) as Record<string, number>;
export const LABELS = new Set([...STORY.map(m => m.id), ...OPENS.map(o => o.id), ...CAT_IDS, 'hello', 'back', 'napped', 'ending']);

function readTeam(v: unknown, deep: number, gear: Record<string, number>): Team {
  const r = obj(v), cat = (x: any) => CAT_IDS.includes(x) && joined(deep, x);
  let front = only(r.front, cat).slice(0, 3) as HeroId[], back = (only(r.back, cat) as HeroId[]).filter(x => !front.includes(x)).slice(0, 3);
  while (front.length + back.length > places(deep)) (back.length ? back : front).pop();
  if (!front.length && !back.length) { front = ['fighter']; back = ['wizard']; }
  const worn: Team['worn'] = {}, taken = new Set<string>();
  for (const id of CAT_IDS) {
    const w = r.worn?.[id]; if (!Array.isArray(w)) continue;
    const at = (slot: 0 | 1) => { const x = w[slot]; if (typeof x !== 'string' || !gear[x] || itemOf(x)?.slot !== slot || taken.has(x)) return ''; taken.add(x); return x; };
    const pair: [string, string] = [at(0), at(1)]; if (pair[0] || pair[1]) worn[id] = pair;
  }
  return { front, back, worn };
}
/** Reads a save, dropping anything damaged and keeping the rest. A save can come from somebody else's report. */
export function read(text: string | null): Save {
  const s = blank(1 + Math.floor(Math.random() * 1e9));
  let raw: Record<string, any>; try { raw = obj(JSON.parse(text ?? 'null')); } catch { return s; }
  if (!Object.keys(raw).length) return s;
  s.deep = whole(raw.deep, DEEPEST, 1); s.ended = raw.ended === true;
  s.at = n(raw.at, 8e15); s.lent = n(raw.lent, 1e6); s.owed = n(raw.owed, 1e6);
  s.buttons = n(raw.buttons); s.sewn = n(raw.sewn); s.dreamt = whole(raw.dreamt, 1e15); s.naps = whole(raw.naps, 1e6);
  s.tree = counts(raw.tree, TREE.map(t => t.id), id => TREE.find(t => t.id === id)!.max);
  while (spentOn(s.tree) > s.dreamt) { const last = Object.keys(s.tree).at(-1); if (!last) break; delete s.tree[last]; } // more spent than earned: cannot be right
  s.done = only(raw.done, x => ODDS.some(o => o.id === x));
  s.gear = counts(raw.gear, ITEMS.map(i => i.id), () => ITEM_MAX); s.slept = counts(raw.slept, Object.keys(FOES), () => 1e12);
  if (Array.isArray(raw.teams)) s.teams = s.teams.map((_, i) => readTeam(raw.teams[i], s.deep, s.gear));
  s.team = whole(raw.team, 2);
  for (const id of CAT_IDS) { const p = obj(raw.picks)[id]; if (Array.isArray(p)) s.picks[id] = [whole(p[0], 2), whole(p[1], 2)]; }
  s.camp = only(raw.camp, x => (s.slept[x] ?? 0) > 0).slice(0, seats(s.tree));
  s.seen = only(raw.seen, x => LABELS.has(x)); s.feats = cleanFeats(raw.feats);
  s.auto = raw.auto !== false; s.sound = raw.sound === true; s.buy = [1, 10, 0].includes(raw.buy) ? raw.buy : 1;
  for (const k of ['rooms', 'boops', 'mice', 'losses'] as const) s.stats[k] = whole(obj(raw.stats)[k], 1e12);
  const r = obj(raw.run), run = s.run;
  run.seed = whole(r.seed, 4294967295); run.best = whole(r.best, s.deep, 1); run.kibble = n(r.kibble); run.earned = n(r.earned); run.time = n(r.time, 1e12);
  for (const id of CAT_IDS) { const L = whole(obj(r.levels)[id], 4000); if (L > 1) run.levels[id] = L; }
  run.place = WING_IDS.includes(r.place) ? r.place : 'stairs'; run.stay = r.stay === true; run.odd = ODDS.some(o => o.id === r.odd) ? r.odd : null;
  for (const p of ['stairs', ...WING_IDS] as Place[]) { const q = obj(obj(r.spots)[p]), top = p === 'stairs' ? run.best : DEEPEST; run.spots[p] = { floor: whole(q.floor, top, 1), room: whole(q.room, ROOMS - 1), stuck: whole(q.stuck, DEEPEST), held: whole(q.held, 1e6) }; }
  return s;
}
const stored = () => { try { return globalThis.localStorage?.getItem(KEY) ?? null; } catch { return null; } };
export const save: Save = read(stored());
export const after = { keep() {} }; // called after every save
export function keep() {
  try { localStorage.setItem(KEY, JSON.stringify(save)); } catch { /* private browsing: play on without saving */ }
  after.keep();
}
/** Seconds since time was last counted, and never the same hours twice. If the clock now shows an earlier time than before, it was ahead
 *  for a while: what was handed out then (`lent`) comes off the next time away (`owed`), and nothing already earned is touched. */
export const CAP = 24 * 3600;
export function since(s: Save, now: number): number {
  const gone = s.at ? (now - s.at) / 1000 : 0; s.at = now;
  if (gone < 0) { s.owed = Math.min(3 * CAP, s.owed + Math.min(-gone, s.lent)); s.lent = 0; return 0; }
  const pay = Math.min(s.owed, gone), counted = Math.min(CAP, gone - pay); s.owed -= pay;
  if (gone > 60) s.lent = Math.min(3 * CAP, s.lent + counted);
  return counted;
}
