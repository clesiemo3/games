// Tiny synthesised sounds, no audio files.
import { save } from './store.ts';
import type { WeaponId } from './data.ts';
let ctx: AudioContext | null = null, out: GainNode | null = null, hiss: AudioBuffer | null = null;
const last = new Map<string, number>();
/** Call from a tap: phones only allow sound after one. */
export function wake() {
  if (!save.sound) return;
  try {
    if (!ctx) {
      ctx = new AudioContext(); out = ctx.createGain(); out.gain.value = 0.8;
      const squash = ctx.createDynamicsCompressor(); out.connect(squash).connect(ctx.destination);
      hiss = ctx.createBuffer(1, ctx.sampleRate * 0.5, ctx.sampleRate); const d = hiss.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    }
    if (ctx.state !== 'running') void ctx.resume();
  } catch { /* no sound available */ }
}
export function hush() { if (ctx?.state === 'running') void ctx.suspend(); }
function shape(length: number, volume: number, start: number) {
  const g = ctx!.createGain(), t = ctx!.currentTime + start;
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(volume, t + 0.006); g.gain.exponentialRampToValueAtTime(0.0001, t + length); g.connect(out!); return { g, t };
}
function note(freq: number, start: number, length: number, volume: number, slide = 1, type: OscillatorType = 'triangle') {
  const o = ctx!.createOscillator(), { g, t } = shape(length, volume, start);
  o.type = type; o.frequency.setValueAtTime(freq, t); o.frequency.exponentialRampToValueAtTime(freq * slide, t + length); o.connect(g); o.start(t); o.stop(t + length + 0.02);
}
function puff(freq: number, start: number, length: number, volume: number, slide = 0.4) {
  const n = ctx!.createBufferSource(), f = ctx!.createBiquadFilter(), { g, t } = shape(length, volume, start);
  n.buffer = hiss; f.type = 'bandpass'; f.Q.value = 0.8; f.frequency.setValueAtTime(freq, t); f.frequency.exponentialRampToValueAtTime(freq * slide, t + length); n.connect(f).connect(g); n.start(t, Math.random() * 0.1); n.stop(t + length + 0.02);
}
const SOUNDS = {
  pea: [0.09, () => note(520 + Math.random() * 60, 0, 0.05, 0.035, 0.5)], rattle: [0.07, () => note(900 + Math.random() * 90, 0, 0.03, 0.025, 0.6, 'square')],
  fan: [0.1, () => puff(2400, 0, 0.07, 0.07)], rocket: [0.14, () => puff(700, 0, 0.18, 0.1, 2.4)], pencil: [0.1, () => note(1300, 0, 0.06, 0.03, 0.4)],
  pop: [0.045, () => { note(300 + Math.random() * 260, 0, 0.09, 0.07, 1.9); }], tick: [0.06, () => note(1050, 0, 0.04, 0.03, 1.2)], hit: [0.08, () => note(190, 0, 0.04, 0.05, 0.7)],
  good: [0.1, () => [523, 659, 784].forEach((f, i) => note(f, i * 0.055, 0.2, 0.1))], bad: [0.1, () => [330, 262, 196].forEach((f, i) => note(f, i * 0.08, 0.2, 0.09, 0.9))],
  fade: [0.1, () => note(500, 0, 0.2, 0.06, 0.5)], coin: [0.05, () => note(1320, 0, 0.09, 0.05, 1.3)],
  break: [0.1, () => { puff(900, 0, 0.25, 0.3); note(140, 0, 0.18, 0.2, 0.5); }], weapon: [0.1, () => [392, 587, 784, 1175].forEach((f, i) => note(f, 0.08 + i * 0.06, 0.22, 0.09))],
  lose: [0.09, () => note(420, 0, 0.13, 0.09, 0.45)], bump: [0.15, () => { note(110, 0, 0.2, 0.25, 0.5); puff(400, 0, 0.12, 0.2); }], blast: [0.12, () => { puff(500, 0, 0.35, 0.3, 0.2); note(80, 0, 0.3, 0.25, 0.4); }],
  warn: [0.3, () => { note(880, 0, 0.12, 0.08, 1, 'square'); note(880, 0.2, 0.12, 0.08, 1, 'square'); }], slam: [0.15, () => { note(70, 0, 0.4, 0.4, 0.4); puff(300, 0, 0.3, 0.35, 0.3); }],
  shut: [0.3, () => [700, 520, 700, 520].forEach((f, i) => note(f, i * 0.07, 0.1, 0.06, 1, 'square'))],
  boss: [1, () => [110, 104, 98, 147].forEach((f, i) => note(f, i * 0.2, 0.35, 0.16, 1, 'sawtooth'))], win: [1, () => [392, 494, 587, 784, 988, 1175].forEach((f, i) => note(f, i * 0.1, 0.45, 0.1))],
  over: [1, () => [392, 370, 349, 262].forEach((f, i) => note(f, i * 0.17, 0.35, 0.1))], buy: [0.05, () => [660, 990].forEach((f, i) => note(f, i * 0.07, 0.18, 0.09))], tap: [0.03, () => note(600, 0, 0.05, 0.05, 1.2)],
} satisfies Record<string, [number, () => unknown]>;
export type SoundId = keyof typeof SOUNDS | WeaponId;
/** Each sound has a shortest gap between two plays, so a crowd never turns into a roar. */
export function play(what: SoundId) {
  if (!save.sound || !ctx || ctx.state !== 'running') return;
  const [gap, go] = SOUNDS[what], now = ctx.currentTime;
  if (now - (last.get(what) ?? -9) < gap) return;
  last.set(what, now);
  try { go(); } catch { /* no sound available */ }
}
