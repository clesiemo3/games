// Numbers as plain words, for the hero panel and the hero book.
import { HEROES } from './data.ts';
import type { FoeId, HeroId, Stats } from './data.ts';
const pct = (n: number) => `${Math.round(n * 100)}%`, sec = (n: number) => `${+n.toFixed(2)}s`;
export function facts(id: HeroId, s: Stats): [string, string][] {
  const out: [string, string][] = [];
  if (s.dmg) out.push(['Damage', String(s.dmg)]);
  if (s.mice) out.push(['Mice', `${s.mice} × ${s.mouse}`]);
  out.push(['Every', sec(s.rate)]);
  if (id === 'fighter') out.push(['Holds', String(s.hold)], ['Stamina', String(s.stamina)]); else out.push(['Reach', String(s.range)]);
  if (s.splash) out.push(['Burst', String(s.splash)]);
  if (s.chain) out.push(['Jumps', String(s.chain)]);
  if (s.shots) out.push(['Targets', String(s.shots)]);
  if (s.mark) out.push(['Marks', `+${pct(s.mark)}`]);
  if (s.heal) out.push(['Heals', `${s.heal}/s`]);
  if (s.haste) out.push(['Friends', `+${pct(s.haste)} speed`]);
  if (s.might) out.push(['Friends', `+${pct(s.might)} damage`]);
  if (s.lull) out.push(['Sleep', sec(s.lull)]);
  if (s.slow) out.push(['Slows', pct(s.slow)]);
  if (s.root) out.push(['Grabs', sec(s.root)]);
  if (s.push) out.push(['Pushes', String(s.push)]);
  if (s.stun) out.push(['Stuns', sec(s.stun)]);
  if (s.bump) out.push(['Dizzy', sec(s.bump)]);
  if (s.coins) out.push(['Biscuits', `+${pct(s.coins)}`]);
  if (s.backstab) out.push(['If held or slowed', `× ${s.backstab}`]);
  return out;
}
/** What one more level changes, in a few words. */
export function gains(id: HeroId, a: Stats, b: Stats): string {
  const from = new Map(facts(id, a));
  return facts(id, b).filter(([k, v]) => from.get(k) !== v && k !== 'Every').slice(0, 3).map(([k, v]) => `${k} ${from.has(k) ? `${from.get(k)} → ` : ''}${v}`).join(', ');
}
/** Advice after a loss, for the enemy that got in most. */
export const TIPS: Record<FoeId, string> = {
  cucumber: 'Put heroes where the path bends, so they reach it twice.', dust: 'Crowds hate bursts: Midna the Wizard, or Chego the Barbarian.', laser: 'Laser dots slip past blockers. Long reach and slowing brambles help.',
  vacuum: 'Vacuums shrug off small hits. Cassian the Rogue and magic get through.', spray: 'Spray bottles freshen their friends. Burst the whole group, or push them apart.', squirrel: 'Only Triscuit the Ranger sees squirrels from afar. Other heroes notice them right beside the path.',
  pigeon: 'Pigeons fly over blockers. Triscuit, Midna, Lene, Waffles and Soba can reach them.', box: 'Boxes spill dust bunnies. Keep a burst hero behind the first line.', cone: 'Magic bounces off cones. Bring claws: Toby, Triscuit, Cassian or Chego.',
  winston: 'Winston startles heroes nearby. Spread out, and let Lene mark him for everyone.'.replace(' him', ''), buster: 'Buster sprints. Slow the path near the keep and save the Big Yawn.', umbreon: 'Umbreon slips out of sight unless Triscuit is watching. Two Rangers cover more roof.',
};
export const jobOf = (id: HeroId) => `${HEROES[id].cat} the ${HEROES[id].job}`;
