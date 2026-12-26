import test from 'node:test';
import { checkFeats } from '../../scripts/feats-check.ts';
import { FEATS } from '../src/feats.ts';
import { COUNT } from '../src/stages.ts';
import { blank } from '../src/store.ts';

test('the achievements add up, and a full save earns all it can show', () => {
  const full = blank(); for (let n = 1; n <= COUNT; n++) { full.stars[n] = 3; full.clean.push(String(n)); } full.eaten = 5000; full.daily = ['2026-12-24', '2026-12-25', '2026-12-26'];
  checkFeats(FEATS, blank(), full);
});
