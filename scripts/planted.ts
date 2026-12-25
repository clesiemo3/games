// A save can come from somebody else's problem report, and parts of it end up on the page. This puts code in every place in turn.
import assert from 'node:assert/strict';
const CODE = '<img src=x onerror=alert(1)>';
type Any = Record<string, any>;
function* spoiled(v: any): Generator<any> {
  yield CODE; yield [CODE];
  if (!v || typeof v !== 'object') return;
  if (Array.isArray(v)) { yield [...v, CODE]; for (let i = 0; i < Math.min(v.length, 60); i++) for (const x of spoiled(v[i])) yield v.map((o, j) => (j === i ? x : o)); return; }
  for (const k of Object.keys(v)) { for (const x of spoiled(v[k])) yield { ...v, [k]: x }; yield { ...v, [CODE]: v[k] }; }
}
/** Fails if `read` lets any of it through. `save` should have something in every part. */
export function planted(save: Any, read: (text: string) => unknown) {
  let n = 0;
  for (const bad of spoiled(save)) { n++; const out = JSON.stringify(read(JSON.stringify(bad))) ?? ''; assert.ok(!out.includes('<img'), `let through: ${out.slice(Math.max(0, out.indexOf('<img') - 80), out.indexOf('<img') + 10)}`); }
  assert.ok(n > 20);
}
