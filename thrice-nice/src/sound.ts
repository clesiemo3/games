// Sounds made on the spot, no audio files. Each theme sets the voice: wave, key, scale, echo.
import { save } from './store.ts';
import type { Theme } from './themes/index.ts';
let ctx: AudioContext | null = null, out: GainNode | null = null, echo: GainNode | null = null, hiss: AudioBuffer | null = null, voice: Theme['sound'];
export function setVoice(v: Theme['sound']) { voice = v; if (echo) echo.gain.value = v.echo; }
/** Phones only allow sound after a touch, so this runs on every touch until it works. */
export function wake() {
  if (!save.sound) return;
  try {
    if (!ctx) {
      ctx = new AudioContext(); out = ctx.createGain(); out.gain.value = 0.9;
      const press = ctx.createDynamicsCompressor(); out.connect(press).connect(ctx.destination);
      const delay = ctx.createDelay(0.5), again = ctx.createGain(); delay.delayTime.value = 0.21; again.gain.value = 0.3;
      echo = ctx.createGain(); echo.gain.value = voice.echo; out.connect(echo).connect(delay).connect(again).connect(delay); delay.connect(press);
      hiss = ctx.createBuffer(1, ctx.sampleRate / 2, ctx.sampleRate); const d = hiss.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    }
    if (ctx.state !== 'running') void ctx.resume().catch(() => {});
  } catch { /* no sound available */ }
}
export function hush() { if (ctx?.state === 'running') void ctx.suspend().catch(() => {}); }
function note(step: number, start: number, volume: number, length = voice.length, bend = voice.bend, wave = voice.wave) {
  if (!ctx || !out) return;
  const o = ctx.createOscillator(), g = ctx.createGain(), t = ctx.currentTime + start, n = voice.scale.length;
  const f = voice.root * 2 ** ((voice.scale[((step % n) + n) % n] + 12 * Math.floor(step / n)) / 12);
  o.type = wave; o.frequency.setValueAtTime(f / bend, t); o.frequency.exponentialRampToValueAtTime(f, t + Math.min(0.07, length / 2));
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(volume, t + 0.008); g.gain.exponentialRampToValueAtTime(0.0001, t + length);
  o.connect(g).connect(out); o.start(t); o.stop(t + length + 0.03);
}
function whoosh(start: number, length: number, volume: number, from: number, to: number) {
  if (!ctx || !out || !hiss) return;
  const s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain(), t = ctx.currentTime + start;
  s.buffer = hiss; f.type = 'bandpass'; f.Q.value = 1.2; f.frequency.setValueAtTime(from, t); f.frequency.exponentialRampToValueAtTime(to, t + length);
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(volume, t + length * 0.25); g.gain.exponentialRampToValueAtTime(0.0001, t + length);
  s.connect(f).connect(g).connect(out); s.start(t, 0, length + 0.02);
}
export type Sound = 'tap' | 'swap' | 'no' | 'pop' | 'make' | 'row' | 'puff' | 'wild' | 'break' | 'wipe' | 'free' | 'item' | 'mix' | 'win' | 'lose' | 'star' | 'gift';
export function play(what: Sound, n = 0) {
  if (!save.sound || !ctx || ctx.state !== 'running') return;
  const v = voice.noise;
  switch (what) {
    case 'tap': note(5, 0, 0.05, 0.08); break;
    case 'swap': note(2, 0, 0.05, 0.1); note(4, 0.05, 0.05, 0.1); break;
    case 'no': note(1, 0, 0.08, 0.13, 1, 'triangle'); note(-1, 0.1, 0.08, 0.18, 1, 'triangle'); break;
    case 'pop': { const s = Math.min(n, 9); note(s, 0, 0.12); note(s + 2, 0.045, 0.1); note(s + 4, 0.09, 0.09); whoosh(0, 0.09, 0.08 * v, 1800, 3200); break; }
    case 'make': [3, 5, 7].forEach((s, i) => note(s, i * 0.05, 0.11, 0.3)); break;
    case 'row': whoosh(0, 0.34, 0.25 * (v + 0.3), 500, 4200); note(7, 0.02, 0.07, 0.3, 2.4); break;
    case 'puff': whoosh(0, 0.3, 0.34 * (v + 0.3), 900, 160); note(-5, 0, 0.2, 0.3, 0.6); break;
    case 'wild': for (let i = 0; i < 9; i++) note(i, i * 0.045, 0.08, 0.35); break;
    case 'break': whoosh(0, 0.12, 0.3, 1400, 500); note(-3, 0, 0.11, 0.1, 0.7, 'triangle'); break;
    case 'wipe': whoosh(0, 0.15, 0.09, 2200, 3800); break;
    case 'free': note(6, 0, 0.09, 0.12); note(8, 0.06, 0.08, 0.16); break;
    case 'item': [4, 6, 9].forEach((s, i) => note(s, i * 0.08, 0.13, 0.4)); break;
    case 'mix': whoosh(0, 0.5, 0.16, 400, 2400); break;
    case 'win': [0, 2, 4, 5, 7, 9].forEach((s, i) => note(s, i * 0.09, 0.12, 0.5)); break;
    case 'lose': [4, 2, 0].forEach((s, i) => note(s, i * 0.16, 0.08, 0.4)); break;
    case 'star': note(5 + n * 2, 0, 0.13, 0.45); note(9 + n * 2, 0.07, 0.1, 0.5); break;
    case 'gift': [5, 7, 10].forEach((s, i) => note(s, i * 0.07, 0.1, 0.35)); break;
  }
}
