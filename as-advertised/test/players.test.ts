// Automatic players prove the balance. `npm run balance` prints the full table.
import { slow } from '../../scripts/slow.ts';
import assert from 'node:assert/strict';
import { noUpgrades } from '../src/data.ts';
import { STAGES, buildEndless, buildStage } from '../src/stages.ts';
import { careless, human, normalUpgrades, play, sensible, still } from './players.ts';
import type { Player } from './players.ts';
const RUNS = 30, ups = normalUpgrades(i => buildStage(i).coins, STAGES.length);
const wins = (i: number, p: Player) => Array.from({ length: RUNS }, (_, k) => play(buildStage(i, k + 500), ups[i]!, k + 500, p)).filter(s => s.state === 'won').length / RUNS;
slow('a sensible player wins every stage at least 4 times in 5, with only the upgrades from winning each earlier stage once', () => {
  STAGES.forEach((d, i) => { const w = wins(i, sensible); assert.ok(w >= 0.8, `${d.name}: ${w}`); });
});
slow('someone late, shaky and sometimes wrong wins most early stages and about half of the last ones', () => {
  const w = STAGES.map((_, i) => wins(i, human)), mean = (l: number[]) => l.reduce((a, b) => a + b) / l.length; console.log('human:', w.map(v => Math.round(v * 100)).join(' '));
  assert.ok(mean(w.slice(0, 3)) >= 0.85); assert.ok(w.every(v => v >= 0.4)); assert.ok(mean(w.slice(12)) >= 0.45 && mean(w.slice(12)) <= 0.75);
});
slow('standing still loses most stages most of the time', () => {
  const w = STAGES.map((_, i) => wins(i, still)); console.log('still:', w.map(v => Math.round(v * 100)).join(' '));
  assert.ok(w.slice(1).every(v => v <= 0.1));
});
slow('sliding about without looking does not win everything', () => {
  const w = STAGES.map((_, i) => wins(i, careless)); console.log('careless:', w.map(v => Math.round(v * 100)).join(' '));
  assert.ok(w.reduce((a, b) => a + b) / w.length < 0.3);
});
slow('the first stage can be won by someone new nearly every time', () => assert.ok(wins(0, sensible) >= 0.95));
slow('the endless road always ends, and looking helps', () => {
  const far = (p: Player) => Array.from({ length: 10 }, (_, k) => play(buildEndless(), noUpgrades(), k + 1, p, 1800)).map(s => { assert.equal(s.state, 'lost'); return s.dist; }).sort((a, b) => a - b)[5]!;
  assert.ok(far(sensible) > far(still) * 2);
});
