import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { checkFeats } from '../../scripts/feats-check.ts';
import { TOTAL, type FeatList } from '../../shared/feats.ts';
import { GAMES } from '../src/games.ts';
import { parse, tally, score, title, ribbons, closest, scores, TITLES } from '../src/tally.ts';
import { fromAccount } from '../src/cloud.ts';

const list = (game: string): FeatList => ({ game, title: game, key: game, list: [
  { id: 'one', name: 'One', how: '', points: 100, count: s => [s.level ?? 0, 1] },
  { id: 'ten', name: 'Ten', how: '', points: 250, count: s => [s.level ?? 0, 10] },
  { id: 'trick', name: 'Trick', how: '', points: 100, special: true },
  { id: 'hush', name: 'Hush', how: '', points: 50, secret: true, count: s => [s.hush.n, 4] }, // throws on a save without it
] });
const A = list('a'), B = list('b');
const got = (g: ReturnType<typeof tally>) => g.rows.filter(r => r.got).map(r => r.feat.id);

test('totals across games', () => {
  const games = [tally(A, [{ level: 10, feats: ['trick'] }]), tally(B, [null])];
  assert.deepEqual(score(games), { have: 450, of: 2 * TOTAL });
  assert.equal(games[0]!.done, 3); assert.equal(games[1]!.points, 0);
});

test('the device and the account are joined', () => {
  const g = tally(A, [{ level: 4 }, { level: 2, feats: ['trick'], hush: { n: 4 } }]);
  assert.deepEqual(got(g), ['one', 'trick', 'hush']);
  assert.equal(g.points, 250);
  assert.deepEqual([g.rows[1]!.have, g.rows[1]!.need], [4, 10]); // the further bar
  assert.equal(tally(A, [null, { level: 10 }]).points, 350); // a new phone
});

test('damaged saves count as far as they can and never throw', () => {
  for (const text of [null, '', 'nonsense', '{"level":', '7', '"words"', '[1,2]', 'null', 42]) assert.equal(parse(text), null);
  for (const text of ['{}', '{"level":"lots"}', '{"level":1e999}', '{"feats":"trick"}', '{"feats":[null,{},"<b>","unknown"]}', '{"level":null,"hush":7}']) {
    const g = tally(A, [parse(text)]);
    assert.equal(g.points, 0, text);
    for (const r of g.rows) assert.ok(r.have >= 0 && r.have <= r.need, text);
  }
  assert.equal(tally(A, [parse('{"level":99,"feats":[5,"trick"]}')]).points, 450);
  for (const l of GAMES) for (const text of ['{}', '{"stars":7,"levels":"x","feats":{}}', '{"games":null,"best":[]}']) tally(l, [parse(text)]);
});

test('titles climb', () => {
  assert.ok(TITLES.every((t, i) => !i || t[0] > TITLES[i - 1]![0]));
  assert.equal(title(0).name, 'Kitten');
  assert.deepEqual(title(45).next, { name: TITLES[1]![1], at: 50, need: 5 });
  assert.equal(title(50).name, TITLES[1]![1]);
  assert.equal(title(GAMES.length * TOTAL).next, null);
});

test('ribbons need every game', () => {
  const full = { level: 10, feats: ['trick'], hush: { n: 4 } };
  assert.deepEqual(ribbons([tally(A, [full]), tally(B, [full])]).map(r => r.got), [true, true, true, true]);
  assert.deepEqual(ribbons([tally(A, [full]), tally(B, [{ level: 1 }])]).map(r => r.have), [2, 1, 1, 1]);
  assert.ok(ribbons([tally({ ...A, list: [] }, [full])]).every(r => !r.got)); // a game with no list yet
});

test('closest to done', () => {
  const near = closest([tally(A, [{ level: 9, hush: { n: 3 } }]), tally(B, [null])]);
  assert.deepEqual(near.map(n => n.game.list.game + ' ' + n.row.feat.id), ['a ten', 'b one']); // no secrets, nothing earned
  assert.equal(closest([tally(A, [null]), tally(B, [null])]).length, 2); // a new player: one a game
});

test('scores keep games this page does not know', () => {
  assert.deepEqual(JSON.parse(scores([tally(A, [{ level: 1 }])], '{"other":5,"a":999}')), { other: 5, a: 100 });
  for (const bad of [null, 'x', '[1]', '3']) assert.deepEqual(JSON.parse(scores([tally(A, [null])], bad)), { a: 0 });
});

test('the account is only read, and trouble is told', async () => {
  const methods: string[] = [];
  const ask = (answer: (path: string) => unknown) => async (_: string, method: string, path: string) => { methods.push(method); return answer(path); };
  const refuse = (status: number) => () => { throw Object.assign(new Error(), { status }); };
  const ok = await fromAccount('s', 't', ['a', 'b'], ask(p => ({ data: p.endsWith('a') ? '{"level":1}' : '<junk' })));
  assert.deepEqual(ok, { saves: { a: { level: 1 }, b: null }, trouble: '' });
  assert.equal((await fromAccount('s', 't', ['a'], ask(refuse(401)))).trouble, 'out');
  assert.equal((await fromAccount('s', 't', ['a'], ask(refuse(404)))).trouble, '');
  assert.equal((await fromAccount('s', 't', ['a', 'b'], ask(refuse(500)))).trouble, 'all');
  assert.equal((await fromAccount('s', 't', ['a', 'b'], ask(p => (p.endsWith('a') ? null : refuse(500)())))).trouble, 'some');
  assert.deepEqual([...new Set(methods)], ['GET']);
});

test('the games listed', () => {
  assert.equal(new Set(GAMES.map(g => g.game)).size, GAMES.length);
  assert.equal(new Set(GAMES.map(g => g.key)).size, GAMES.length);
  for (const g of GAMES) checkFeats(g, {});
});

test('each list reads the save its game really writes', () => {
  for (const g of GAMES) {
    const store = readFileSync(new URL(`../../${g.game}/src/store.ts`, import.meta.url), 'utf8');
    assert.equal(g.key, /\bKEY = '([^']+)'/.exec(store)?.[1], g.game);
  }
});

test('every public game is listed', () => {
  const root = new URL('../../', import.meta.url);
  const games = readdirSync(root).filter(d => existsSync(new URL(d + '/src/feats.ts', root)));
  assert.deepEqual(GAMES.map(g => g.game).sort(), games.sort());
});

test('a new player and a damaged save with every real list', () => {
  const none = GAMES.map(l => tally(l, [null, null]));
  assert.equal(score(none).have, 0);
  assert.ok(closest(none).length >= 3);
  for (const text of ['{}', '{"stars":7,"solved":"x","state":3,"endless":null}', '{"stars":[null],"state":{"done":7},"cats":null,"full":"abc"}']) {
    for (const g of GAMES.map(l => tally(l, [parse(text)]))) { assert.equal(g.points, 0, g.list.game + ' ' + text); for (const r of g.rows) assert.ok(Number.isFinite(r.have) && r.have <= r.need); }
  }
});
