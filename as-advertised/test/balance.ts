// Prints win rates per stage: npm run balance [runs]
import { noUpgrades } from '../src/data.ts';
import { STAGES, buildEndless, buildStage } from '../src/stages.ts';
import { careless, human, normalUpgrades, play, sensible, still } from './players.ts';
import type { Player } from './players.ts';
const runs = Number(process.argv[2] ?? 40), ups = normalUpgrades(i => buildStage(i).coins, STAGES.length), t0 = performance.now();
console.log('stage                  upgrades  human  exact  human,no-upgr  careless  still | left  peak  secs  lost at');
STAGES.forEach((d, i) => {
  const go = (p: Player, up = ups[i]!) => Array.from({ length: runs }, (_, k) => play(buildStage(i, k + 1), up, k + 1, p));
  const rate = (l: ReturnType<typeof go>) => `${Math.round(l.filter(s => s.state === 'won').length / runs * 100)}%`;
  const a = go(human), won = a.filter(s => s.state === 'won'), mean = (f: (s: (typeof a)[0]) => number, l = won) => Math.round(l.reduce((t, s) => t + f(s), 0) / Math.max(1, l.length));
  console.log(`${String(i + 1).padStart(2)} ${d.name.padEnd(20)} ${Object.values(ups[i]!).join('')}`.padEnd(32), rate(a).padStart(5), rate(go(sensible)).padStart(6), rate(go(human, noUpgrades())).padStart(14), rate(go(careless)).padStart(9), rate(go(still)).padStart(6), '|',
    String(mean(s => s.squad)).padStart(4), String(mean(s => s.peak)).padStart(5), String(mean(s => s.time)).padStart(5), '  ', a.filter(s => s.state !== 'won').map(s => s.boss ? 'boss' : Math.round(s.progress * 100)).slice(0, 12).join(' '));
});
const far = (up = noUpgrades(), p: Player = human) => Array.from({ length: runs }, (_, k) => Math.round(play(buildEndless(), up, k + 1, p, 1500).dist)).sort((a, b) => a - b);
const max = { start: 5, damage: 5, rate: 5, gates: 5 }, show = (l: number[]) => `lowest ${l[0]}, middle ${l[runs >> 1]}, best ${l.at(-1)}`;
console.log('endless, no upgrades: ', show(far())); console.log('endless, all upgrades:', show(far(max))); console.log('endless, still:       ', show(far(noUpgrades(), still)));
console.log(`${Math.round(performance.now() - t0)} ms`);
