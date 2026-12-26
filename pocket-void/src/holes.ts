// The holes: how each is earned and its small twist in play. Looks are in holelook.ts.
export type Perk = { reach?: number; pull?: number; forgive?: boolean; time?: number; speed?: number; sure?: boolean; head?: number; surge?: number; wide?: number; keen?: boolean }; // wide: sees further. keen: the arrow on big maps comes sooner
/** What the player has done so far, worked out from the save. */
export type Deeds = { won: number; stars: number; eaten: number; clean: number; daily: number; threes: number; relaxed: number; maps: number };
export type HoleDef = { id: string; name: string; twist: string; perk: Perk; how: string; goal: number; done: (d: Deeds) => number };

export const HOLES: HoleDef[] = [
  { id: 'pocket', name: 'Plain Pocket', twist: 'A good, honest hole.', perk: {}, how: 'Yours from the start', goal: 0, done: () => 0 },
  { id: 'button', name: 'Buttonhole', twist: 'Stitched a touch wider: reaches 6% further.', perk: { reach: 0.06 }, how: 'Win 3 stages', goal: 3, done: d => d.won },
  { id: 'drain', name: 'Bath Drain', twist: 'Small things near the rim slide towards it.', perk: { pull: 0.45 }, how: 'Swallow 500 things', goal: 500, done: d => d.eaten },
  { id: 'crumpet', name: 'Crumpet', twist: 'Soft and springy: the first bomb does no harm.', perk: { forgive: true }, how: 'Win 5 bomb stages without a bomb', goal: 5, done: d => d.clean },
  { id: 'catflap', name: 'Cat Flap', twist: 'Has ears. Runs 8% faster.', perk: { speed: 0.08 }, how: 'Win 8 stages', goal: 8, done: d => d.won },
  { id: 'cuckoo', name: 'Cuckoo Clock', twist: 'Starts with 8 extra seconds.', perk: { time: 8 }, how: 'Earn 20 stars', goal: 20, done: d => d.stars },
  { id: 'puddle', name: 'Rain Puddle', twist: 'Nothing slows it: not syrup, not currents.', perk: { sure: true }, how: 'Win 12 stages', goal: 12, done: d => d.won },
  { id: 'burrow', name: 'Rabbit Burrow', twist: 'Had breakfast: starts halfway to size 2.', perk: { head: 7 }, how: 'Win 3 daily stages', goal: 3, done: d => d.daily },
  { id: 'horseshoe', name: 'Lucky Horseshoe', twist: 'Every 15th bite sets off a short magnet pull.', perk: { surge: 15 }, how: 'Get 3 stars on 10 stages', goal: 10, done: d => d.threes },
  { id: 'galaxy', name: 'Small Galaxy', twist: 'A little of everything: reach, speed and pull.', perk: { reach: 0.03, speed: 0.04, pull: 0.3 }, how: 'Win 20 stages', goal: 20, done: d => d.won },
  { id: 'lens', name: 'Looking Glass', twist: 'Sees 12% further. On big maps the arrow comes twice as soon.', perk: { wide: 0.12, keen: true }, how: 'Win 5 big maps', goal: 5, done: d => d.maps },
  { id: 'crown', name: 'Paper Crown', twist: 'For whoever swallowed it all: reach, speed, and a harmless first bomb.', perk: { reach: 0.05, speed: 0.06, forgive: true }, how: 'Win all 44 stages', goal: 44, done: d => d.won },
];
/** Which stages are big maps to search. A test checks it against stages.ts, which is too much to load just for this. */
export const MAPS = [21, 23, 25, 27, 30, 31, 34, 36, 38, 39, 40, 42, 43, 44];
/** Takes a save as it was read, or raw: the achievements page has only that. */
export function deeds(s: { stars?: Record<string, number>; calm?: string[]; eaten?: number; clean?: string[]; daily?: string[] }): Deeds {
  const stars = Object.values(s.stars ?? {}), calm = s.calm ?? [], won = new Set([...Object.keys(s.stars ?? {}), ...calm]);
  return { won: won.size, stars: stars.reduce((a, b) => a + b, 0), eaten: s.eaten ?? 0, clean: (s.clean ?? []).length, daily: (s.daily ?? []).length, threes: stars.filter(n => n === 3).length, relaxed: calm.length, maps: MAPS.filter(n => won.has(String(n))).length };
}
export const holeOf = (id: string) => HOLES.find(h => h.id === id) ?? HOLES[0];
export const earned = (h: HoleDef, d: Deeds) => h.done(d) >= h.goal;
