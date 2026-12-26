import { slow } from '../../scripts/slow.ts';
import assert from 'node:assert/strict';
import { HEROES, HERO_IDS } from '../src/data.ts';
import { PLANS, careless, near, only, run } from './bot.ts';

slow('every map can be won by at least two of the three sensible plans, whatever the dice say', () => {
  for (const seed of [1, 2, 3]) {
    const table = PLANS.map(p => near.map(i => run(i, p, seed)));
    console.log(`seed ${seed}\n` + PLANS.map((p, k) => p.name.padEnd(18) + table[k].map(r => (r.won ? `${r.lives}` : `x${r.wave}`).padStart(4)).join('')).join('\n'));
    near.forEach((id, j) => assert.ok(table.filter(row => row[j].won).length >= 2, `map ${id}, seed ${seed}`));
  }
});
slow('no single class wins everything it can be used on', () => {
  for (const id of HERO_IDS.filter(h => HEROES[h].from <= 12)) for (const b of [0, 1] as const) {
    const maps = near.filter(i => i >= HEROES[id].from), won = maps.filter(i => run(i, only(id, b)).won);
    console.log(`only ${HEROES[id].job}, ${HEROES[id].specs[b].name}: won ${won.length} of ${maps.length} (${won.join(' ')})`); assert.ok(won.length <= maps.length / 2, id);
  }
});
slow('a careless player wins some early maps and hardly any late ones', () => {
  const wins = near.map(i => Array.from({ length: 12 }, (_, s) => careless(i, s + 1)).filter(r => r.won).length);
  console.log('careless wins out of 12, by map: ' + wins.join(' ')); assert.ok(wins[0] >= 2, 'the first map is kind'); assert.ok(wins.slice(4).every(w => w <= 6)); assert.ok(wins.slice(8).reduce((a, b) => a + b) <= 6);
});
