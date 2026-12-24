import test from 'node:test';
import assert from 'node:assert/strict';
import { TIERS, makePuzzle, solutions, connected, nextStep, blockedBy, dailyCode, cleanCode, findCode, randomCode, neighbours, dogZone, brokenRule } from '../src/puzzle.ts';
import { DEMO } from '../src/art.ts';

const codes = TIERS.flatMap(t => Array.from({ length: 60 }, (_, i) => t.id + String(i * 7919).padStart(5, '0')));

test('every quilt has one answer, whole patches and a logical path', () => {
  const report: Record<string, { ms: number; worst: number; levels: number[] }> = {};
  for (const code of codes) {
    const start = performance.now(), p = makePuzzle(code), shut = dogZone(p.n, p.dogs), ms = performance.now() - start;
    const r = (report[p.tier.id + ' ' + p.tier.name] ??= { ms: 0, worst: 0, levels: [0, 0, 0, 0, 0] });
    r.ms += ms / 60; r.worst = Math.max(r.worst, ms); r.levels[p.level]++;
    assert.deepEqual(solutions(p.n, p.region, 3, shut), [p.solution], code);
    assert.equal(new Set(p.region).size, p.n);
    for (let g = 0; g < p.n; g++) assert.ok(connected(p.n, p.region, g));
    assert.equal(new Set(p.solution.map(i => i % p.n)).size, p.n);
    assert.equal(new Set(p.solution.map(i => p.region[i])).size, p.n);
    for (const i of p.solution) for (const j of neighbours(p.n, i, true)) assert.ok(!p.solution.includes(j));
    assert.equal(p.dogs.length, p.tier.dogs);
    assert.ok(!p.solution.some(i => shut.has(i)));
    // Following hints from an empty quilt never contradicts the answer.
    const open = p.region.map((_, i) => !shut.has(i)), cats: number[] = [];
    while (cats.length < p.n) {
      const s = nextStep(p.n, p.region, cats, open)!;
      assert.ok(s, code);
      for (const i of s.remove) { assert.ok(!p.solution.includes(i), code + s.text); open[i] = false; }
      if (s.place !== undefined) {
        assert.ok(p.solution.includes(s.place));
        cats.push(s.place); open[s.place] = false;
        for (const i of blockedBy(p.n, p.region, s.place)) open[i] = false;
      }
    }
  }
  console.log(report);
});

test('codes are stable and checked', () => {
  assert.deepEqual(makePuzzle('C0CATS'), makePuzzle('C0CATS'));
  assert.equal(dailyCode('2026-12-24'), dailyCode('2026-12-24'));
  assert.notEqual(dailyCode('2026-12-24'), dailyCode('2026-12-25'));
  for (const t of TIERS) assert.ok(cleanCode(randomCode(t.id)));
  assert.equal(cleanCode(' c0cats '), 'C0CATS');
  assert.equal(cleanCode('Z12345'), null);
});

test('the example in How to play is a real answer', () => {
  assert.ok(solutions(4, DEMO.region, 9).some(s => s.join() === DEMO.nap.join()));
});

test('shared codes still open the same quilts as when first released', () => {
  // If this fails, codes friends already shared now open different quilts.
  const look = (c: string) => { const p = makePuzzle(c); return p.region.join('') + ' ' + p.dogs.map(d => d.cell + '/' + d.who).join(); };
  assert.deepEqual(["A0CATS","B0CATS","C0CATS","D0CATS","E0DOGS","F0DOGS","G0DOGS","H0DOGS"].map(look), ["444400450000550333500333020331000331 ","2200000422040042444114444111446611544461154435555 ","7732222277022221770222110006224400066644050046440554444455554444 ","6616666688666666666866666666686666660558366660005833666755553399975554339225555433992222443332222244 ","102244122244122444112244133334111155 29/1","6653333655500461500041150005515555555522525552222 24/2,41/1","3333372233332222333322206365500066650000666610016644111166444111 30/0,48/1,60/2","7770008888777002818377222221337744222133444421115344411111556661151555665115155566591555556555555555 11/2,87/1,9/0"]);
});

test('codes are found in pasted messages', () => {
  for (const t of ['c0cats ', 'Catnap Quilt C0CATS\nSnooze 8x8 in 2:00', 'https://example.com/#C0CATS']) assert.equal(findCode(t), 'C0CATS');
  assert.equal(findCode('hello there'), null);
});

test('a refused cat is told the right rule', () => {
  const region = DEMO.region, dogs = [{ cell: 15, who: 0 }];
  assert.equal(brokenRule(4, region, [1], dogs, 11), 'dog');
  assert.equal(brokenRule(4, region, [1], dogs, 4), 'touch');
  assert.equal(brokenRule(4, region, [2], dogs, 0), 'row');
  assert.equal(brokenRule(4, region, [1], dogs, 9), 'column');
  assert.equal(brokenRule(4, region, [5], dogs, 13), 'patch');
  assert.equal(brokenRule(4, region, [1], dogs, 7), null);
  for (const code of ['A0CATS', 'G0DOGS', 'H0DOGS']) {
    const p = makePuzzle(code);
    p.solution.forEach((c, r) => assert.equal(brokenRule(p.n, p.region, p.solution.slice(0, r), p.dogs, c), null));
  }
});
