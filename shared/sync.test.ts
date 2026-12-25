import test from 'node:test';
import assert from 'node:assert/strict';
import { find } from './sync.ts';

test('sign-in stays out of sight until it is live, except where it is being tried', () => {
  const store: Record<string, string> = {};
  (globalThis as any).localStorage = { getItem: (k: string) => store[k] ?? null, setItem: (k: string, v: string) => { store[k] = v; } };
  const site = (search = '', hostname = 'clesiemo3.com') => ({ hostname, search }), live = 'https://saves.clesiemo3.com';
  assert.equal(find(site(), false), ''); assert.equal(find(site(), true), live);
  assert.equal(find(site('?try-saves', 'elsewhere.example'), true), ''); assert.equal(find(undefined, true), '');
  assert.equal(find(site('?try-saves'), false), live); assert.equal(find(site(), false), live, 'remembered');
  assert.equal(find(site(), false, 'try-reports'), '', 'each has its own switch'); assert.equal(find(site('?try-reports'), false, 'try-reports'), live);
});
