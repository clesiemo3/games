import test from 'node:test';
import assert from 'node:assert/strict';
import { newest, tidy } from './updates.ts';

const answer = (body: string, status = 200) => (async () => new Response(body, { status })) as typeof fetch;
test('the newest version is read, and anything odd counts as not knowing', async () => {
  assert.equal(await newest(answer('{"version":"2026-12-25 0bed632"}')), '2026-12-25 0bed632');
  for (const odd of ['<!DOCTYPE html>', '{}', 'null', '{"version":5}', '{"version":"<b>x</b>"}', `{"version":"${'x'.repeat(41)}"}`]) assert.equal(await newest(answer(odd)), null, odd);
  assert.equal(await newest(answer('{"version":"a"}', 404)), null);
  assert.equal(await newest((async () => { throw new Error('offline'); }) as typeof fetch), null);
});
test('the update mark leaves the address and everything else stays', () => {
  assert.equal(tidy('?update=abc'), ''); assert.equal(tidy('?try-reports'), '?try-reports'); assert.equal(tidy('?a=1&update=abc'), '?a=1'); assert.equal(tidy(''), '');
});
