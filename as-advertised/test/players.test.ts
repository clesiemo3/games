// Automatic players prove the balance. `npm run balance` prints the full table.
import { slow } from '../../scripts/slow.ts';
import assert from 'node:assert/strict';
import { noUpgrades } from '../src/data.ts';
import { STAGES, buildEndless, buildStage } from '../src/stages.ts';
import { careless, human, normalUpgrades, play, sensible, still } from './players.ts';
import type { Player } from './players.ts';
const RUNS = 30, ups = normalUpgrades(i => buildStage(i).coins, STAGES.length);
const wins = (i: number, p: Player, runs = RUNS) => Array.from({ length: runs }, (_, k) => play(buildStage(i, k + 500), ups[i]!, k + 500, p)).filter(s => s.state === 'won').length / runs;
slow('a sensible player wins nearly every stage 4 times in 5, with only the upgrades from winning each earlier stage once', () => {
  STAGES.forEach((d, i) => { const w = wins(i, sensible); assert.ok(w >= (i < 16 ? 0.8 : 0.7), `${d.name}: ${w}`); });
});
slow('stage 33 is won by playing well, not by luck: whether the first popper crate gave way in time once decided it', () => { const w = wins(32, sensible, 100); assert.ok(w >= 0.78, `${w}`); assert.ok(wins(32, human, 100) < w - 0.12); });
slow('someone late, shaky and sometimes wrong wins most early stages and more than half of the last ones, with no sudden wall', () => {
  const w = STAGES.map((_, i) => wins(i, human)), mean = (l: number[]) => l.reduce((a, b) => a + b) / l.length; console.log('human:', w.map(v => Math.round(v * 100)).join(' '));
  assert.ok(mean(w.slice(0, 3)) >= 0.85); assert.ok(w.every(v => v >= 0.35));
  const five = Array.from({ length: 8 }, (_, k) => mean(w.slice(k * 5, k * 5 + 5))); five.forEach((v, k) => { if (k) assert.ok(v < five[k - 1]! + 0.08 && v > five[k - 1]! - 0.2, `stages ${k * 5 + 1} on: ${five}`); }); assert.ok(five[7]! >= 0.45 && five[7]! <= 0.7);
});
slow('standing still loses most stages most of the time', () => {
  const w = STAGES.map((_, i) => wins(i, still, 8)); console.log('still:', w.map(v => Math.round(v * 100)).join(' '));
  assert.ok(w.slice(1).every(v => v <= 0.13));
});
slow('sliding about without looking does not win everything', () => {
  const w = STAGES.map((_, i) => wins(i, careless, 10)); console.log('careless:', w.map(v => Math.round(v * 100)).join(' '));
  assert.ok(w.reduce((a, b) => a + b) / w.length < 0.3);
});
slow('the first stage can be won by someone new nearly every time', () => assert.ok(wins(0, sensible) >= 0.95));
slow('the endless road always ends, and looking helps', () => {
  const far = (p: Player) => Array.from({ length: 10 }, (_, k) => play(buildEndless(), noUpgrades(), k + 1, p, 1800)).map(s => { assert.equal(s.state, 'lost'); return s.dist; }).sort((a, b) => a - b)[5]!;
  assert.ok(far(sensible) > far(still) * 2);
});
