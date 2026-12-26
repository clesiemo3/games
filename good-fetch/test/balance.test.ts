import assert from 'node:assert/strict';
import { slow } from '../../scripts/slow.ts';
import { COUNT, level } from '../src/levels.ts';
import { CATS } from '../src/cats.ts';
import { PLAYERS, play } from './bot.ts';
const rate = (n: number, games: number, cat?: (typeof CATS)[number]['id']) => { let w = 0; for (let i = 0; i < games; i++) if (play(level(n), n * 31 + i, PLAYERS.average, cat, n).over === 'won') w++; return w / games; };
slow('the average player wins often at first, and more than half the time at the end', () => {
  const all = Array.from({ length: COUNT }, (_, i) => rate(i + 1, 24)); all.forEach((r, i) => assert.ok(r >= 0.33, `level ${i + 1}: ${r}`));
  const mean = (a: number, b: number) => all.slice(a, b).reduce((x, y) => x + y, 0) / (b - a), first = mean(0, 10), last = mean(50, 60); assert.ok(first > 0.8, `first ten ${first}`); assert.ok(last > 0.5 && last < 0.8, `last ten ${last}`); assert.ok(first > last);
});
slow('no cat is useless, and none is needed', () => { const by = CATS.map(c => [35, 44, 52, 59].reduce((s, n) => s + rate(n, 30, c.id), 0) / 4); by.forEach((r, i) => assert.ok(r > 0.4, `${CATS[i].name} ${r}`)); assert.ok(Math.max(...by) - Math.min(...by) < 0.45, by.map(r => r.toFixed(2)).join(' ')); });
