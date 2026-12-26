// Tiny made-up sounds, no audio files. Off until the player asks, and soft: this game runs beside other things.
import { save } from './store.ts';
let ctx: AudioContext | null = null, out: GainNode; const last: Record<string, number> = {};
export function wake() {
  if (!save.sound) return;
  try { if (!ctx) { ctx = new AudioContext(); out = ctx.createGain(); out.gain.value = 0.55; out.connect(ctx.destination); } if (ctx.state !== 'running') void ctx.resume(); } catch { /* no sound available */ }
}
export const hush = () => { if (ctx?.state === 'running') void ctx.suspend(); };
function note(freq: number, start: number, length: number, volume: number, slide = 1, type: OscillatorType = 'triangle') {
  const osc = ctx!.createOscillator(), gain = ctx!.createGain(), t = ctx!.currentTime + start; osc.type = type;
  osc.frequency.setValueAtTime(freq, t); osc.frequency.exponentialRampToValueAtTime(freq * slide, t + length);
  gain.gain.setValueAtTime(0.0001, t); gain.gain.exponentialRampToValueAtTime(volume, t + 0.012); gain.gain.exponentialRampToValueAtTime(0.0001, t + length);
  osc.connect(gain).connect(out); osc.start(t); osc.stop(t + length + 0.02);
}
/** Same sound at most this often, in milliseconds. */
const GAP: Record<string, number> = { hit: 260, cast: 700, gone: 300, boop: 90, down: 800 };
export function play(what: string) {
  if (!save.sound || !ctx || ctx.state !== 'running') return;
  const now = performance.now(); if (now - (last[what] ?? 0) < (GAP[what] ?? 50)) return; last[what] = now;
  try { switch (what) {
    case 'tap': note(520, 0, 0.05, 0.05); break; case 'no': note(200, 0, 0.14, 0.06, 0.75); break;
    case 'hit': note(240 + Math.random() * 60, 0, 0.05, 0.018, 0.7); break; case 'boop': note(620, 0, 0.09, 0.05, 1.5, 'sine'); break;
    case 'cast': note(440, 0, 0.12, 0.025, 1.5, 'sine'); note(660, 0.08, 0.14, 0.02, 1.2, 'sine'); break;
    case 'gone': note(420, 0, 0.3, 0.03, 0.5, 'sine'); break; case 'down': note(300, 0, 0.35, 0.04, 0.6, 'sine'); break;
    case 'train': note(523, 0, 0.09, 0.05); note(784, 0.06, 0.14, 0.05); break;
    case 'purr': for (let i = 0; i < 7; i++) note(62, i * 0.07, 0.06, 0.12, 0.9, 'sawtooth'); break;
    case 'mouse': note(1400, 0, 0.07, 0.04, 1.4, 'sine'); note(1700, 0.09, 0.09, 0.04, 0.8, 'sine'); break;
    case 'find': [659, 784, 988].forEach((f, i) => note(f, i * 0.07, 0.25, 0.05)); break; case 'friend': [523, 659, 587, 784].forEach((f, i) => note(f, i * 0.1, 0.25, 0.05)); break;
    case 'floor': [392, 523].forEach((f, i) => note(f, i * 0.08, 0.2, 0.03)); break; case 'big': note(130, 0, 0.4, 0.09, 0.7, 'sawtooth'); break;
    case 'lost': [392, 349, 294].forEach((f, i) => note(f, i * 0.18, 0.35, 0.04, 0.95, 'sine')); break;
    case 'nap': [523, 440, 392, 330, 262].forEach((f, i) => note(f, i * 0.28, 0.6, 0.06, 0.98, 'sine')); break; case 'dream': [784, 988, 1175].forEach((f, i) => note(f, i * 0.09, 0.4, 0.04, 1, 'sine')); break;
  } } catch { /* no sound available */ }
}
