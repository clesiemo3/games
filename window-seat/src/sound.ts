// Tiny synthesised sounds, no audio files.
import { save } from './store.ts';
let ctx: AudioContext | null = null, out: GainNode;
const last: Record<string, number> = {};
export function wake() { try { if (!ctx) { ctx = new AudioContext(); const squash = ctx.createDynamicsCompressor(); out = ctx.createGain(); out.gain.value = 0.8; out.connect(squash).connect(ctx.destination); } if (ctx.state !== 'running') void ctx.resume(); } catch { /* no sound available */ } }
export const hush = () => { if (ctx?.state === 'running') void ctx.suspend(); };
function note(freq: number, start: number, length: number, volume: number, slide = 1, type: OscillatorType = 'sine') {
  const osc = ctx!.createOscillator(), gain = ctx!.createGain(), t = ctx!.currentTime + start; osc.type = type; osc.frequency.setValueAtTime(freq, t); if (slide !== 1) osc.frequency.exponentialRampToValueAtTime(freq * slide, t + length);
  gain.gain.setValueAtTime(0.0001, t); gain.gain.exponentialRampToValueAtTime(volume, t + 0.012); gain.gain.exponentialRampToValueAtTime(0.0001, t + length); osc.connect(gain).connect(out); osc.start(t); osc.stop(t + length + 0.02);
}
const hz = (semi: number) => 392 * 2 ** (semi / 12), chime = (semi: number, start: number, v: number) => { note(hz(semi), start, 0.8, v); note(hz(semi) * 3, start, 0.16, v * 0.25); };
const SCALE = [0, 2, 4, 7, 9, 12, 14, 16, 19, 21, 24, 26];
/** `n`: how many cats get up, or lines. */
export function play(what: string, n = 1) {
  if (!save.sound || ctx?.state !== 'running') return; const now = performance.now(); if (now - (last[what] ?? 0) < (what === 'purr' ? 600 : 50)) return; last[what] = now;
  try { switch (what) {
    case 'click': note(500, 0, 0.05, 0.05, 1, 'triangle'); break; case 'lift': note(300, 0, 0.12, 0.05, 1.5); break; case 'back': note(320, 0, 0.14, 0.05, 0.7); break;
    case 'down': note(170, 0, 0.13, 0.13, 0.7); note(340, 0.02, 0.07, 0.03); break; case 'step': note(720, 0, 0.025, 0.012); break;
    case 'up': for (let i = 0; i < Math.min(n, 12); i++) chime(SCALE[i], 0.06 + i * 0.065, 0.085); break; case 'lines': [0, 4, 7, 12, 16].slice(0, n + 1).forEach((s, i) => chime(s - 12, i * 0.03, 0.08)); break;
    case 'warm': chime(19, 0.25, 0.05); chime(24, 0.34, 0.05); break; case 'tidy': note(900, 0.12, 0.08, 0.05, 1.4, 'triangle'); note(1200, 0.2, 0.1, 0.04, 1.3, 'triangle'); break;
    case 'hour': [0, 4, 7, 12].forEach((s, i) => chime(s, 0.4 + i * 0.16, 0.08)); break; case 'won': [0, 4, 7, 12, 7, 12, 16].forEach((s, i) => chime(s, 0.45 + i * 0.13, 0.08)); break; case 'full': [7, 4, 0].forEach((s, i) => chime(s - 12, 0.3 + i * 0.22, 0.07)); break;
    case 'purr': for (let i = 0; i < 16; i++) note(27 + (i % 2) * 3, i * 0.045, 0.05, 0.16, 1, 'sawtooth'); break; case 'zap': note(1500, 0, 0.05, 0.03, 0.5, 'square'); note(1100, 0.06, 0.05, 0.02, 0.5, 'square'); break;
  } } catch { /* no sound available */ }
}
