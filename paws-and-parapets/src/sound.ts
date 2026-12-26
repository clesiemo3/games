// Tiny synthesised sounds, no audio files.
import { save } from './store.ts';
let ctx: AudioContext | null = null, out: GainNode;
const last: Record<string, number> = {};
export function wake() {
  try {
    if (!ctx) { ctx = new AudioContext(); const squash = ctx.createDynamicsCompressor(); out = ctx.createGain(); out.gain.value = 0.9; out.connect(squash).connect(ctx.destination); }
    if (ctx.state !== 'running') void ctx.resume();
  } catch { /* no sound available */ }
}
export const hush = () => { if (ctx?.state === 'running') void ctx.suspend(); };
function note(freq: number, start: number, length: number, volume: number, slide = 1, type: OscillatorType = 'triangle') {
  const osc = ctx!.createOscillator(), gain = ctx!.createGain(), t = ctx!.currentTime + start;
  osc.type = type; osc.frequency.setValueAtTime(freq, t); osc.frequency.exponentialRampToValueAtTime(freq * slide, t + length);
  gain.gain.setValueAtTime(0.0001, t); gain.gain.exponentialRampToValueAtTime(volume, t + 0.01); gain.gain.exponentialRampToValueAtTime(0.0001, t + length);
  osc.connect(gain).connect(out); osc.start(t); osc.stop(t + length + 0.02);
}
let hiss: AudioBuffer | null = null;
function puff(start: number, length: number, volume: number, freq: number) {
  if (!hiss) { hiss = ctx!.createBuffer(1, 22050, 22050); const d = hiss.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; }
  const src = ctx!.createBufferSource(), gain = ctx!.createGain(), f = ctx!.createBiquadFilter(), t = ctx!.currentTime + start;
  src.buffer = hiss; f.type = 'bandpass'; f.frequency.value = freq; f.Q.value = 0.8;
  gain.gain.setValueAtTime(volume, t); gain.gain.exponentialRampToValueAtTime(0.0001, t + length);
  src.connect(f).connect(gain).connect(out); src.start(t); src.stop(t + length);
}
const meow = (base: number, v = 0.07) => { note(base, 0, 0.16, v, 1.5, 'sawtooth'); note(base * 1.5, 0.14, 0.24, v, 0.62, 'sawtooth'); };
/** Same sound at most this often, in milliseconds. */
const GAP: Record<string, number> = { claw: 70, arrow: 70, magic: 90, burst: 90, coin: 60, push: 120, zoom: 400, spin: 120, zap: 110, ring: 500, squawk: 300 };
export function play(what: string) {
  if (!save.sound || !ctx || ctx.state !== 'running') return;
  const now = performance.now(); if (now - (last[what] ?? 0) < (GAP[what] ?? 40)) return; last[what] = now;
  try {
    switch (what) {
      case 'tap': note(520, 0, 0.05, 0.05); break;
      case 'no': note(200, 0, 0.14, 0.07, 0.75); break;
      case 'place': note(300, 0, 0.1, 0.1, 1.4); meow(420, 0.035); break;
      case 'upgrade': [523, 659, 784].forEach((f, i) => note(f, i * 0.06, 0.18, 0.08)); break;
      case 'special': [392, 523, 659, 784, 1047].forEach((f, i) => note(f, i * 0.07, 0.3, 0.08)); break;
      case 'sell': note(600, 0, 0.1, 0.07, 0.6); note(900, 0.08, 0.1, 0.05); break;
      case 'claw': puff(0, 0.06, 0.07, 2600); break;
      case 'arrow': note(900, 0, 0.06, 0.03, 0.5); break;
      case 'magic': note(620, 0, 0.12, 0.03, 1.6, 'sine'); break;
      case 'burst': puff(0, 0.18, 0.12, 500); note(180, 0, 0.14, 0.07, 0.6); break;
      case 'zap': note(1400, 0, 0.09, 0.03, 0.3, 'square'); break;
      case 'push': note(240, 0, 0.12, 0.07, 1.7, 'sine'); break;
      case 'spin': puff(0, 0.14, 0.07, 1200); break;
      case 'coin': note(980, 0, 0.06, 0.035); note(1310, 0.05, 0.09, 0.03); break;
      case 'crit': note(784, 0, 0.09, 0.08); note(1175, 0.07, 0.2, 0.08); break;
      case 'leak': note(330, 0, 0.18, 0.12, 0.7); note(220, 0.14, 0.3, 0.12, 0.6); break;
      case 'bark': for (const t of [0, 0.2]) { note(210, t, 0.12, 0.18, 0.55, 'sawtooth'); puff(t, 0.1, 0.12, 700); } break;
      case 'wave': [330, 440, 550].forEach((f, i) => note(f, i * 0.09, 0.2, 0.08)); break;
      case 'clear': [523, 659, 784, 1047].forEach((f, i) => note(f, i * 0.08, 0.25, 0.07)); break;
      case 'yawn': note(500, 0, 0.8, 0.09, 0.4, 'sine'); note(380, 0.1, 0.9, 0.06, 0.45); break;
      case 'zoom': note(520, 0, 0.12, 0.045, 1.8, 'sine'); break;
      case 'ring': for (let i = 0; i < 6; i++) note(i % 2 ? 1560 : 1320, i * 0.05, 0.06, 0.04, 1, 'square'); break;
      case 'splash': puff(0, 0.3, 0.1, 900); note(420, 0, 0.2, 0.05, 0.5, 'sine'); break;
      case 'cold': note(1500, 0, 0.18, 0.04, 1.3, 'sine'); note(1900, 0.09, 0.2, 0.035, 1.2, 'sine'); break;
      case 'squawk': note(900, 0, 0.14, 0.05, 0.7, 'sawtooth'); break;
      case 'dig': puff(0, 0.12, 0.09, 1500); puff(0.13, 0.12, 0.09, 1200); break;
      case 'nap': note(300, 0, 0.4, 0.06, 0.6, 'sine'); break;
      case 'won': [392, 494, 587, 784, 988].forEach((f, i) => note(f, i * 0.12, 0.5, 0.09)); break;
      case 'lost': [392, 349, 311, 262].forEach((f, i) => note(f, i * 0.2, 0.4, 0.08)); break;
    }
  } catch { /* no sound available */ }
}
