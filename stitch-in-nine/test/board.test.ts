// The board itself, with a pretend canvas, fingers and clock.
import test from 'node:test';
import assert from 'node:assert/strict';
import type { Board as B } from '../src/board.ts';
const G = globalThis as any; let frames: ((t: number) => void)[] = [];
G.matchMedia = () => ({ matches: false }); G.requestAnimationFrame = (f: (t: number) => void) => frames.push(f); G.devicePixelRatio ??= 1; G.innerWidth ??= 360; G.innerHeight ??= 740;
G.document ??= { createElement: () => canvas() };
const pen = () => new Proxy({}, { get: (o: any, k) => k in o ? o[k] : (k === 'measureText' ? () => ({ width: 8 }) : () => new Proxy({}, { get: () => () => 0 })), set: (o: any, k, v) => { o[k] = v; return true; } });
const canvas = () => { const on: Record<string, (e: any) => void> = {}, c = pen(); return { on, width: 0, height: 0, clientWidth: 360, clientHeight: 500, style: {}, getContext: () => c, addEventListener: (k: string, f: any) => { on[k] = f; }, setPointerCapture() {}, getBoundingClientRect: () => ({ left: 0, top: 0, width: 360, height: 500 }) }; };
const { Board } = await import('../src/board.ts'), { BOOK } = await import('../src/book.ts'), { get } = await import('../src/book.ts');
const frame = (t: number) => { const f = frames; frames = []; f.forEach(x => x(t)); };
const seat = (id: string) => { const p = get(id)!, el = canvas(); let ends = 0; frames = []; const b: B = new Board(el as any, p, '#334', null, { change: () => { if (b.solved) { ends++; b.finish(); } }, feel() {}, view() {} }); const at = (i: number) => { const c = (b as any).centre(i); return { clientX: c.x, clientY: c.y }; }; const ev = (k: string, i: number, finger = 1) => el.on[k]({ ...at(i), pointerId: finger, pointerType: 'touch', button: 0, preventDefault() {} }); return { b, p, ev, ends: () => ends }; };
const need = (p: { on: ArrayLike<number> }) => Array.from(p.on).flatMap((v, i) => (v ? [i] : []));

test('the last stitch ends every picture, also when the frame is older than the finger', () => {
  for (const id of BOOK.flatMap(s => s.ids)) {
    const { b, p, ev, ends } = seat(id), all = need(p); all.forEach(i => { if (b.g[i] !== 1) { ev('pointerdown', i); ev('pointerup', i); } });
    assert.equal(ends(), 1, id); frame(performance.now() - 12); assert.ok(b.won >= 0, `${id} went back to unfinished`);
    frame(performance.now() + 5000); assert.ok(b.won >= 4, `${id}: the ending did not run to its end`);
  }
});

test('two quick fingers stitch both squares', () => {
  for (const first of [1, 2]) {
    const { b, p, ev, ends } = seat('crown'), all = need(p), [y, z] = all.slice(-2); all.slice(0, -2).forEach(i => { ev('pointerdown', i); ev('pointerup', i); });
    ev('pointerdown', y, 1); ev('pointerdown', z, 2); ev('pointerup', first === 1 ? y : z, first); ev('pointerup', first === 1 ? z : y, 3 - first);
    assert.equal(b.g[y], 1); assert.equal(b.g[z], 1); assert.equal(ends(), 1);
  }
});

test('a pinch stitches nothing', () => {
  const { b, ev } = seat('midna'); ev('pointerdown', 40, 1); ev('pointerdown', 80, 2); ev('pointermove', 27, 1); ev('pointermove', 120, 2); ev('pointerup', 27, 1); ev('pointerup', 120, 2);
  assert.ok(b.g.every(v => !v)); assert.ok(b.z > 1);
});
