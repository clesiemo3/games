// The automatic player wins every stage with the plain starter hole. Careless players do not.
import assert from 'node:assert/strict';
import { slow } from '../../scripts/slow.ts';
import { Bot, Mower, Wanderer } from '../src/bot.ts';
import { Run } from '../src/game.ts';
import { HOLES, MAPS } from '../src/holes.ts';
import { COUNT, daily, stage } from '../src/stages.ts';

const go = (run: Run, p: { step(): void }) => { while (!run.over && run.clock < 400) p.step(); return run; };
slow('every stage: won with at least a third of the time to spare, and still won at a gentle pace', () => {
  const lines: string[] = [];
  for (let n = 1; n <= COUNT; n++) {
    const s = stage(n), a = new Run(s), b = new Run(s); go(a, new Bot(a)); go(b, new Bot(b, 0.6));
    lines.push(`${String(n).padStart(2)} ${s.name.padEnd(20)} limit ${s.time}s  left ${a.time.toFixed(0)}s  at a gentle pace ${b.time.toFixed(0)}s`);
    assert.equal(a.over, 'won', `stage ${n}`); assert.ok(a.time / s.time > 0.33, `stage ${n} is too tight: ${a.time.toFixed(1)} of ${s.time}`);
    assert.equal(b.over, 'won', `stage ${n} at a gentle pace`);
  }
  console.log(lines.join('\n'));
});
slow('somebody who has to search, and overlooks part of the screen, still wins every big map', () => {
  const lines: string[] = [];
  for (const n of MAPS) for (const [pace, squint] of [[0.75, 0.75], [0.6, 0.7]]) { const r = new Run(stage(n)); go(r, new Bot(r, pace, squint)); assert.equal(r.over, 'won', `stage ${n} at ${pace}`); lines.push(`${n}: ${r.time.toFixed(0)} of ${stage(n).time}s left, arrow ${r.aided}x`); }
  console.log(lines.join('\n'));
});
slow('ninety daily stages can all be won', () => {
  let least = 1e9;
  for (let i = 0; i < 90; i++) { const day = new Date(Date.UTC(2026, 11, 24 + i)).toISOString().slice(0, 10), r = new Run(daily(day)); go(r, new Bot(r)); assert.equal(r.over, 'won', day); least = Math.min(least, r.time); }
  console.log(`tightest daily stage: ${least.toFixed(0)}s left`);
});
slow('every hole can win a stage with bombs, syrup and currents', () => {
  for (const h of HOLES) for (const n of [9, 13, 18, 33, 34]) { const r = new Run(stage(n), h.perk); go(r, new Bot(r)); assert.equal(r.over, 'won', `${h.id} on ${n}`); }
});
slow('wandering at random never wins stages 9 to 44, and mowing the floor bombs and all wins few', () => {
  let early = 0, mown = 0;
  for (let n = 1; n <= COUNT; n++) {
    for (let i = 0; i < (n > 20 ? 2 : 8); i++) { const r = new Run(stage(n)); go(r, new Wanderer(r, 40 + i)); if (n <= 8) early += Number(r.over === 'won'); else assert.notEqual(r.over, 'won', `stage ${n}, seed ${40 + i}`); }
    const m = new Run(stage(n)); go(m, new Mower(m)); mown += Number(m.over === 'won');
  }
  console.log(`random wanderer: ${early} of 64 early tries won, none of the later ones. Mower: ${mown} of ${COUNT} stages.`);
  assert.ok(mown <= 12);
});
