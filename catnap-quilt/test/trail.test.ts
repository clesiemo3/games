import test from 'node:test';
import assert from 'node:assert/strict';
import { makePuzzle, solutions, dogZone, blockedBy, nextStep, TIERS } from '../src/puzzle.ts';
import { TRAIL, PER, trace, covered, lifted, seen, finishedTrail, nextOnTrail, extra } from '../src/trail.ts';
import { CHAPTERS, EXTRAS } from '../src/trail-data.ts';
import { FEATS } from '../src/feats.ts';
import { catnap } from '../../shared/merges.ts';
import { checkFeats } from '../../scripts/feats-check.ts';

const quilts = TRAIL.map(makePuzzle);

test('80 different quilts in 8 chapters, each solvable by reasoning with exactly one answer', () => {
  assert.equal(TRAIL.length, 80);
  assert.equal(new Set(TRAIL).size, 80);
  for (const c of CHAPTERS) assert.equal(c.codes.split(' ').length, PER);
  for (const code of Object.keys(EXTRAS)) assert.ok(TRAIL.includes(code));
  for (const p of quilts) {
    const t = trace(p);
    assert.ok(t.solved, p.code);
    assert.deepEqual([...t.cats].sort((a, b) => a - b), p.solution, p.code);
    assert.equal(solutions(p.n, p.region, 3, dogZone(p.n, p.dogs)).length, 1);
  }
});

test('the trail rises gently', () => {
  assert.equal(quilts[0].n, 6);
  assert.equal(quilts.at(-1)!.n, 10);
  assert.ok(quilts.at(-1)!.dogs.length);
  const plain = CHAPTERS.map((_, k) => quilts.slice(k * PER, (k + 1) * PER).map(p => trace(p, {}).work));
  const mean = plain.map(w => w.reduce((a, b) => a + b) / PER);
  console.log('thinking per chapter:', mean.join(' '));
  mean.forEach((m, k) => assert.ok(!k || m > mean[k - 1], `chapter ${k + 1}`));
});

test('twists: early sleepers are right, blankets hide something and lift', () => {
  let blankets = 0, sleepers = 0;
  for (const p of quilts) {
    const { asleep, blanket } = extra(p.code);
    if (asleep !== undefined) { sleepers++; assert.ok(p.solution.includes(asleep)); assert.ok(trace(p).work > 20, p.code); }
    if (!blanket) continue;
    blankets++;
    const under = covered(p, blanket);
    assert.ok(under.size > 2 && !lifted(p.n, under, []));
    assert.ok(trace(p).liftAt >= 1, p.code);
    assert.equal(new Set(seen(p, under, []).filter((_, i) => under.has(i))).size, under.size, 'nothing tells the covered squares apart');
    // With the blanket on, no step relies on what is under it: every one agrees with the answer.
    const step = nextStep(p.n, seen(p, under, []), [], p.region.map((_, i) => !dogZone(p.n, p.dogs).has(i)))!;
    assert.ok(step.remove.every(i => !p.solution.includes(i)) && (step.place === undefined || p.solution.includes(step.place)));
    assert.ok(blockedBy(p.n, seen(p, under, []), [...under][0]).length);
  }
  assert.ok(blankets >= 4 && sleepers >= 4);
});

test('trail quilts still come out as when released', () => {
  // People's finished quilts are recorded by code: these must never change.
  let n = 7;
  for (const p of quilts) for (const c of p.code + p.region.join('') + p.dogs.map(d => d.cell + '/' + d.who).join()) n = Math.imul(n ^ c.charCodeAt(0), 0x5bd1e995) ^ (n >>> 13);
  assert.equal(n >>> 0, FINGERPRINT);
});
const FINGERPRINT = 1603616623;

test('finished quilts count, wherever they were played, and survive syncing', () => {
  const game = (done: boolean, at = 1) => ({ cells: 'c', elapsed: 1, hints: 0, done, at });
  assert.deepEqual(finishedTrail({ games: { [TRAIL[0]]: game(true), [TRAIL[1]]: game(false), C0CATS: game(true) } }), [TRAIL[0]]);
  assert.equal(nextOnTrail([TRAIL[0]]), 1);
  assert.equal(nextOnTrail(TRAIL), -1);
  const mine = { games: {}, solved: {}, trail: [TRAIL[1]] }, theirs = { games: {}, solved: {}, trail: [TRAIL[0]] };
  assert.deepEqual(catnap(null, mine, theirs).trail, [TRAIL[0], TRAIL[1]].sort());
  // An older copy without a trail takes nothing away, and 200 newer games do not either.
  const many = Object.fromEntries(Array.from({ length: 250 }, (_, i) => ['A' + String(i).padStart(5, '0'), game(true, 100 + i)]));
  assert.deepEqual(catnap(mine, mine, { games: many, solved: {} }).trail, [TRAIL[1]]);
});

test('achievements', () => {
  const days = Array.from({ length: 20 }, (_, i) => `2026-12-${i + 1}`);
  const full = { games: {}, trail: TRAIL, solved: Object.fromEntries(TIERS.map(t => [t.id, 20])), days, pastDays: [] };
  checkFeats(FEATS, { games: {}, best: {}, solved: {}, days: [], pastDays: [], trail: [], feats: [] }, full);
});
