// Small soft sounds made in code: a needle through cloth, thread pulled tight, and a music box when a picture is finished.
import { save } from './store.ts';
let ctx: AudioContext | null = null, out: GainNode, hiss: AudioBuffer | null = null;
export function wake() {
  try {
    if (!ctx) { ctx = new AudioContext(); const squash = ctx.createDynamicsCompressor(); out = ctx.createGain(); out.gain.value = 0.8; out.connect(squash).connect(ctx.destination); }
    if (ctx.state !== 'running') void ctx.resume();
  } catch { /* no sound available */ }
}
export const hush = () => { if (ctx?.state === 'running') void ctx.suspend(); };
const TUNE = [0, 2, 4, 7, 9, 12, 14, 16, 19, 21, 24], hz = (semi: number) => 392 * 2 ** (semi / 12);
function note(freq: number, start: number, length: number, volume: number, slide = 1, type: OscillatorType = 'sine') {
  const osc = ctx!.createOscillator(), gain = ctx!.createGain(), t = ctx!.currentTime + start;
  osc.type = type; osc.frequency.setValueAtTime(freq, t); if (slide !== 1) osc.frequency.exponentialRampToValueAtTime(freq * slide, t + length);
  gain.gain.setValueAtTime(0.0001, t); gain.gain.exponentialRampToValueAtTime(volume, t + 0.008); gain.gain.exponentialRampToValueAtTime(0.0001, t + length);
  osc.connect(gain).connect(out); osc.start(t); osc.stop(t + length + 0.02);
}
function puff(start: number, length: number, volume: number, freq: number) {
  if (!hiss) { hiss = ctx!.createBuffer(1, 11025, 22050); const d = hiss.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; }
  const src = ctx!.createBufferSource(), gain = ctx!.createGain(), f = ctx!.createBiquadFilter(), t = ctx!.currentTime + start;
  src.buffer = hiss; f.type = 'bandpass'; f.frequency.value = freq; f.Q.value = 1.2; gain.gain.setValueAtTime(volume, t); gain.gain.exponentialRampToValueAtTime(0.0001, t + length);
  src.connect(f).connect(gain).connect(out); src.start(t); src.stop(t + length);
}
const on = () => save.sound && ctx?.state === 'running';
export type Noise = 'stitch' | 'mark' | 'unpick' | 'line' | 'hold' | 'click' | 'look' | 'purr' | 'done' | 'piece';
/** `n`: how far along a drag this square is, so a long pull climbs a little. */
export function play(what: Noise, n = 0) {
  if (!on()) return;
  switch (what) {
    case 'stitch': puff(0, 0.06, 0.16, 2300); note(hz(TUNE[Math.min(n, 10)] - 12), 0.005, 0.16, 0.09, 1, 'triangle'); break;
    case 'mark': note(620, 0, 0.05, 0.05, 0.8); break;
    case 'unpick': puff(0, 0.09, 0.1, 1200); note(hz(-5), 0, 0.1, 0.06, 0.8, 'triangle'); break;
    case 'line': note(hz(12), 0.05, 0.35, 0.08); note(hz(16), 0.13, 0.45, 0.07); break;
    case 'hold': case 'click': note(480, 0, 0.05, 0.06); break;
    case 'look': note(hz(7), 0, 0.3, 0.07); note(hz(9), 0.1, 0.4, 0.07); break;
    case 'purr': for (let i = 0; i < 26; i++) puff(i * 0.045, 0.04, i % 13 < 11 ? 0.2 : 0.05, 130); break;
    case 'done': [0, 4, 7, 12, 9, 12, 16, 19].forEach((s, i) => { note(hz(s), i * 0.12, 0.9, 0.09); note(hz(s) * 3, i * 0.12, 0.2, 0.02); }); break;
    case 'piece': [0, 7, 12, 16, 14, 12, 9, 7, 12, 16, 19, 24].forEach((s, i) => { note(hz(s), 0.3 + i * 0.16, 1.1, 0.09); note(hz(s - 12), 0.3 + i * 0.16, 0.7, 0.04, 1, 'triangle'); }); break;
  }
}
