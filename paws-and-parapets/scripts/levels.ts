// Prints wins and lives left for every plan on every map and level: node scripts/levels.ts
import { LEVELS } from '../src/data.ts';
import { LEVEL_PLANS, careless, mapIds, run } from '../test/bot.ts';
LEVELS.forEach((l, k) => {
  console.log(l.name);
  for (const p of LEVEL_PLANS) console.log('  ' + p.name.padEnd(22) + mapIds.map(i => { const r = run(i, p, 1, { level: k }); return (r.won ? String(r.lives) : `x${r.wave}`).padStart(4); }).join(''));
  console.log('  careless, of 12'.padEnd(24) + mapIds.map(i => String(Array.from({ length: 12 }, (_, s) => careless(i, s + 1, k)).filter(r => r.won).length).padStart(4)).join(''));
});
