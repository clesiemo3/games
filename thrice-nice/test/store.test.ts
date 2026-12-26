import test from 'node:test';
import assert from 'node:assert/strict';
const box = new Map<string, string>();
(globalThis as any).localStorage = { getItem: (k: string) => box.get(k) ?? null, setItem: (k: string, v: string) => { box.set(k, v); } };
const { repair, blank, save, keep, KEY, reached } = await import('../src/store.ts');
const { LEVELS } = await import('../src/levels.ts');
const { newGame } = await import('../src/rules.ts');

test('a damaged save still opens', () => {
  for (const bad of [null, '', '{', 'null', '7', '"x"', '[]', '{"stars":5}', '{"runs":[1,2]}', '{"runs":{"level":{"state":{}}}}', '{"helpers":null,"days":7,"taught":{}}']) assert.deepEqual(repair(bad), blank(), String(bad));
  const s = repair('{"stars":[3,99,-4,"x",null,2.7],"helpers":{"poke":500,"stir":"a"},"endless":1e99,"sound":false,"days":{"2027-01-01":50,"nonsense":4}}');
  assert.deepEqual(s.stars.slice(0, 7), [3, 3, 0, 0, 0, 2, 0]); assert.equal(s.stars.length, LEVELS.length);
  assert.deepEqual(s.helpers, { poke: 9, stir: 0 }); assert.equal(s.sound, false); assert.deepEqual(s.days, { '2027-01-01': 50 });
});
test('an unfinished board survives a round trip, and any damage to it only loses that board', () => {
  const state = newGame(LEVELS[99], 5), run = { mode: 'level', level: 99, extra: 0, date: '', gifts: 0, state };
  const text = JSON.stringify({ ...blank(), stars: LEVELS.map(() => 2), runs: { level: run } });
  assert.deepEqual(repair(text).runs.level!.state, state);
  let dropped = 0;
  for (let i = 0; i < text.length; i += 3) { // rub out a character anywhere
    const s = repair(text.slice(0, i) + text.slice(i + 1)); assert.equal(s.stars.length, LEVELS.length); if (!s.runs.level) dropped++;
  }
  assert.ok(dropped > 100);
  for (const hurt of [{ w: 99 }, { pieces: [] }, { floor: null }, { kinds: [9, 9, 9] }, { moves: 'many' }, { goals: [{ t: 'pick', n: 3, have: 0, k: 77 }] }, { v: 2 }]) {
    const s = repair(JSON.stringify({ ...blank(), endless: 77, runs: { level: { ...run, state: { ...state, ...hurt } } } })); assert.equal(s.runs.level, undefined, JSON.stringify(hurt)); assert.equal(s.endless, 77);
  }
});
test('saving works and full storage does not stop play', () => {
  save.stars[0] = 3; keep(); assert.equal(JSON.parse(box.get(KEY)!).stars[0], 3); assert.equal(reached(), 1);
  (globalThis as any).localStorage.setItem = () => { throw new Error('full'); }; keep();
});

test('a save from before the new levels opens with everything kept and level 31 waiting', () => {
  const old = { v: 1, theme: 'tide', sound: false, stars: Array(30).fill(3), runs: {}, helpers: { poke: 4, stir: 2 }, tries: Array(30).fill(2), losses: Array(30).fill(0), endless: 12345, days: { '2026-12-25': 900 }, taught: [] };
  const s = repair(JSON.stringify(old));
  assert.equal(s.stars.length, 100); assert.deepEqual(s.stars.slice(0, 30), old.stars); assert.ok(s.stars.slice(30).every(n => !n));
  assert.equal(s.endless, 12345); assert.equal(s.theme, 'tide'); assert.deepEqual(s.helpers, old.helpers); assert.deepEqual(s.feats, []);
  Object.assign(save, s); assert.equal(reached(), 30);
});
