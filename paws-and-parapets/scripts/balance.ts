// Prints how the automatic players do on every map: npm run balance
import { HEROES, HERO_IDS } from '../src/data.ts';
import { MAPS } from '../src/maps.ts';
import { PLANS, careless, mapIds, only, run } from '../test/bot.ts';
const cell = (r: { won: boolean; lives: number; wave: number }) => (r.won ? `${r.lives}L` : `x${r.wave}`).padStart(4);
const quick = process.argv.includes('--quick');
console.log(''.padEnd(24) + mapIds.map(i => String(i).padStart(4)).join(''));
for (const p of PLANS) for (const seed of [1, 2]) console.log((p.name + ' ' + seed).padEnd(24) + mapIds.map(i => cell(run(i, p, seed))).join(''));
for (const p of PLANS) console.log(('specialists, ' + p.name).slice(0, 23).padEnd(24) + mapIds.map(i => String(run(i, p).heroes.filter(h => h.level > 3).length).padStart(4)).join(''));
console.log('minutes'.padEnd(24) + mapIds.map(i => run(i, PLANS[0]).minutes.toFixed(1).padStart(4)).join(''));
console.log('careless wins of 20'.padEnd(24) + mapIds.map(i => String(Array.from({ length: 20 }, (_, s) => careless(i, s + 1)).filter(r => r.won).length).padStart(4)).join(''));
for (const id of HERO_IDS) for (const b of [0, 1] as const) console.log((`${only(id).name}, ${HEROES[id].specs[b].name}`).slice(0, 23).padEnd(24) + mapIds.map(i => (HEROES[id].from > i ? '   .' : cell(run(i, only(id, b))))).join(''));
if (!quick) {
  console.log('\nShare of the damage done, and what happens without each hero (lives lost over all plans and maps; a lost map counts as 9)');
  const lost = (r: { won: boolean; lives: number }) => (r.won ? 9 - r.lives : 9 + 3);
  const base = PLANS.map(p => mapIds.map(i => run(i, p)));
  for (const id of HERO_IDS) {
    let share = 0, all = 0, cost = 0, n = 0;
    PLANS.forEach((p, k) => { if (!p.build.includes(id)) return; mapIds.forEach((i, j) => {
      if (HEROES[id].from > i) return; const r = base[k][j]; all += r.heroes.reduce((s, h) => s + h.tally, 0); share += r.heroes.filter(h => h.cls === id).reduce((s, h) => s + h.tally, 0);
      cost += lost(run(i, { ...p, build: p.build.filter(c => c !== id) })) - lost(r); n++; }); });
    console.log(HEROES[id].job.padEnd(12), `${(100 * share / all).toFixed(1)}% of damage`.padEnd(20), `without: ${cost >= 0 ? '+' : ''}${cost} lives lost over ${n} games`);
  }
}
console.log(MAPS.map(m => m.hp).join(' '));
