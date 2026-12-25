import { slow } from '../../scripts/slow.ts';
import assert from 'node:assert/strict';
import { LEVELS, levelSeed } from '../src/levels.ts';
import { needed, rate } from '../scripts/play.ts';
slow('every level can be won, none is unfair, and careless play is not enough later on', () => {
  const games = 150; let late = 0;
  LEVELS.forEach((l, i) => {
    const run = (who: 'careful' | 'careless') => rate(Array.from({ length: games }, (_, g) => needed(l, levelSeed(i + 1, 5000 + g), who, l.moves)), l.moves);
    const good = run('careful'), random = run('careless');
    assert.ok(good >= 0.35, `level ${i + 1}: careful player wins only ${good}`);
    if (i >= 9) assert.ok(good < 0.97, `level ${i + 1} is trivial: ${good}`);
    if (i > 0) assert.ok(random < good - 0.15, `level ${i + 1}: careless ${random} against careful ${good}`);
    if (i >= 15) late += random / 15;
  });
  assert.ok(late < 0.15, `careless players win ${late} of the later levels`);
});
