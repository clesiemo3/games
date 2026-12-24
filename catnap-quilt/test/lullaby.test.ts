import test from 'node:test';
import assert from 'node:assert/strict';
import { registerHooks } from 'node:module';
import { BEATS, CHORDS, RANGE, SCALE, makeBar, tempo } from '../src/lullaby-notes.ts';

const SEEDS = Array.from({ length: 80 }, (_, i) => i * 104729), BARS = 96;

test('notes stay in the scale and range, and every bar adds up', () => {
  for (const seed of SEEDS) {
    assert.ok(tempo(seed) >= 66 && tempo(seed) <= 76);
    for (let i = 0; i < BARS; i++) {
      const { notes, tune } = makeBar(seed, i), where = `seed ${seed} bar ${i}`;
      assert.equal(tune.reduce((sum, n) => sum + n.beats, 0), BEATS, where);
      assert.equal(notes.filter(n => n.part === 'bass').length, 1, where);
      for (const n of notes) {
        assert.ok(SCALE.includes((n.midi - 65 + 120) % 12), `${where} midi ${n.midi}`);
        assert.ok(n.midi >= RANGE[n.part][0] && n.midi <= RANGE[n.part][1], `${where} ${n.part} ${n.midi}`);
        assert.ok(n.beat >= 0 && n.beat < BEATS && n.level > 0 && n.level <= 1, where);
      }
    }
  }
});

test('the same seed gives the same notes, and the tune varies and rests', () => {
  const piece = (seed: number, from = 0) => JSON.stringify(Array.from({ length: CHORDS.length }, (_, i) => makeBar(seed, from + i).tune));
  let rests = 0;
  for (const seed of SEEDS) {
    assert.equal(piece(seed), piece(seed));
    assert.notEqual(piece(seed), piece(seed, CHORDS.length));
    for (let i = 0; i < BARS; i++) if (makeBar(seed, i).tune.some(n => n.midi === null)) rests++;
  }
  assert.equal(new Set(SEEDS.map(s => piece(s))).size, SEEDS.length);
  assert.ok(rests > SEEDS.length * BARS * 0.15);
});

test('the player never piles up notes, frees them, and starts and stops safely', async t => {
  registerHooks({ resolve: (name, context, next) => next(name === './lullaby-notes' ? './lullaby-notes.ts' : name, context) });
  t.mock.timers.enable({ apis: ['setInterval', 'setTimeout'] });
  const page = { hidden: false };
  Object.assign(globalThis, { document: page });
  const starts: number[] = [], live = new Set<any>(), wired = new Set<any>();
  const param = () => ({ value: 0, setValueAtTime() {}, linearRampToValueAtTime() {}, setTargetAtTime() {} });
  const node = (extra = {}) => {
    const n: any = { gain: param(), frequency: param(), Q: param(), delayTime: param(), connect() { wired.add(n); }, disconnect() { wired.delete(n); }, ...extra };
    return n;
  };
  const ctx: any = {
    state: 'running', currentTime: 0, destination: {}, resume: async () => { ctx.state = 'running'; },
    createGain: () => node(), createBiquadFilter: () => node(), createDelay: () => node(), createPeriodicWave: () => ({}),
    createOscillator: () => {
      const n = node({ setPeriodicWave() {}, onended: null, end: Infinity,
        start(at: number) { assert.ok(at >= ctx.currentTime && at <= ctx.currentTime + 1.5); starts.push(at); live.add(n); },
        stop(at = ctx.currentTime) { n.end = at; } });
      return n;
    },
  };
  let most = 0;
  const run = (seconds: number) => {
    for (let i = 0; i < seconds * 4; i++) {
      if (ctx.state === 'running') ctx.currentTime += 0.25;
      for (const n of [...live]) if (n.end <= ctx.currentTime) { live.delete(n); n.onended?.(); }
      t.mock.timers.tick(250);
      most = Math.max(most, live.size);
    }
  };
  const { startLullaby, stopLullaby, lullabyPlaying } = await import('../src/lullaby.ts');
  stopLullaby();
  assert.equal(lullabyPlaying(), false);
  startLullaby(ctx); startLullaby(ctx);
  assert.equal(lullabyPlaying(), true);
  assert.equal(wired.size - 2 * live.size, 6, 'a second start adds nothing');
  run(600);
  assert.ok(starts.length > 600 && most <= 24, `${starts.length} notes, ${most} at once`);

  page.hidden = true; run(60);
  assert.equal(live.size, 0);
  const before = starts.length;
  page.hidden = false; run(0.25);
  assert.ok(starts.length - before <= 6, 'no burst after being hidden');
  ctx.state = 'suspended';
  const paused = starts.length; run(60);
  assert.equal(starts.length, paused);
  ctx.state = 'running'; run(10);

  stopLullaby(); stopLullaby(); startLullaby(ctx); stopLullaby();
  assert.equal(lullabyPlaying(), false);
  t.mock.timers.tick(1000);
  assert.equal(wired.size, 0, 'everything is disconnected');
});
