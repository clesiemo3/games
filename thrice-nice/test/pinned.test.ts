// What players already know must not move: the daily board of a date, and levels 1 to 30.
// The numbers were written down from the game as first published. If one changes, the change is wrong, not the number.
import test from 'node:test';
import assert from 'node:assert/strict';
import { LEVELS, daily, levelSeed } from '../src/levels.ts';
import { hash, newGame, swap, type Spec, type State } from '../src/rules.ts';
import { careless } from '../src/players.ts';

const face = (s: State) => [s.floor, s.pieces, s.cover, s.block, s.lock, s.kinds, s.moves, s.score, s.goals, s.rng];
/** A board as dealt, then after some swaps: the same start and the same falls. */
function print(spec: Spec, seed: number) {
  const s = newGame(spec, seed); let r = 7; const random = () => (r = r * 48271 % 2147483647) / 2147483647;
  const seen: unknown[] = [face(s)];
  for (let t = 0; t < 12 && s.moves; t++) swap(s, ...careless(s, random)!);
  return hash(JSON.stringify([...seen, face(s)]));
}
const DATES = ['2026-12-25', '2027-01-01', '2027-03-17', '2027-07-04', '2028-02-29'];
const got = () => ({
  daily: DATES.map(d => { const q = daily(d); return print(q.spec, q.seed); }),
  plans: LEVELS.slice(0, 30).map(l => hash(JSON.stringify([l.map, l.kinds, l.moves, l.stars, l.goals, l.needs, l.items, l.tip]))),
  boards: LEVELS.slice(0, 30).map((l, i) => print(l, levelSeed(i + 1, 0))),
});
const WANT = {"daily":[-633656386,303297539,399415220,1062968264,1907357887],"plans":[839768229,-1385993519,2138901291,-376850750,-1215340810,-970201129,-624533523,1552963632,-671327562,-289736261,1326449784,-108226103,1951667125,-258911488,481900491,-1504262145,990479615,-1960080583,110248770,1087029540,-1082973924,-1319089564,137398002,141096186,1912283847,1837054541,-1920744825,-406324971,-816152722,-1483407447],"boards":[-911374797,1633319192,-1138661196,-1652535869,1610894048,-1719438768,1455284706,-2096754263,-1857974002,-696762013,-242282366,1375977380,813210923,1457806754,1475331481,1798307545,-375493067,-801382697,143154487,740628529,-1755773933,-2036789532,-350311926,-770765748,-209686401,-727133851,1740014664,-829264183,2013888772,1628219219]};
test('daily boards and the first thirty levels are as they were', () => { assert.deepEqual(got(), WANT); });
