// Tiny synthesised sounds, no audio files.
import { save } from './store.ts';
let ctx: AudioContext | null = null, out: GainNode, hiss: AudioBuffer | null = null;
export function wake() { if (!save.sound) return; try { if (!ctx) { ctx = new AudioContext(); const squash = ctx.createDynamicsCompressor(); out = ctx.createGain(); out.gain.value = 0.8; out.connect(squash).connect(ctx.destination); } if (ctx.state !== 'running') void ctx.resume(); } catch { /* no sound available */ } }
export const hush = () => { if (ctx?.state === 'running') void ctx.suspend(); };
function note(freq: number, start: number, length: number, volume: number, slide = 1, type: OscillatorType = 'triangle') {
  const o = ctx!.createOscillator(), g = ctx!.createGain(), t = ctx!.currentTime + start; o.type = type; o.frequency.setValueAtTime(freq, t); if (slide !== 1) o.frequency.exponentialRampToValueAtTime(freq * slide, t + length);
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(volume, t + 0.012); g.gain.exponentialRampToValueAtTime(0.0001, t + length); o.connect(g).connect(out); o.start(t); o.stop(t + length + 0.02);
}
function puff(start: number, length: number, volume: number, freq: number) {
  if (!hiss) { hiss = ctx!.createBuffer(1, 22050, 22050); const d = hiss.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; }
  const s = ctx!.createBufferSource(), g = ctx!.createGain(), f = ctx!.createBiquadFilter(), t = ctx!.currentTime + start; s.buffer = hiss; f.type = 'bandpass'; f.frequency.value = freq; g.gain.setValueAtTime(volume, t); g.gain.exponentialRampToValueAtTime(0.0001, t + length); s.connect(f).connect(g).connect(out); s.start(t); s.stop(t + length);
}
export type Sound = 'click' | 'walk' | 'sit' | 'bump' | 'dinner' | 'two' | 'up' | 'purr' | 'snore' | 'full' | 'won' | 'star' | 'undo' | 'hint';
/** `n`: which cushion, so that a filling row climbs. */
export function play(what: Sound, n = 0) {
  if (!save.sound || !ctx || ctx.state !== 'running') return; const up = 2 ** (n / 6);
  switch (what) {
    case 'click': note(520, 0, 0.06, 0.08); break; case 'undo': note(520, 0, 0.12, 0.09, 0.7); break; case 'hint': note(660, 0, 0.3, 0.09, 1, 'sine'); note(990, 0.09, 0.35, 0.07, 1, 'sine'); break;
    case 'walk': [0, 0.07, 0.14, 0.21].forEach((t, i) => puff(t, 0.05, 0.12, 500 + i % 2 * 160)); break; case 'sit': puff(0, 0.12, 0.2, 260); note(300 * up, 0, 0.16, 0.13, 1.25, 'sine'); break;
    case 'bump': note(170, 0, 0.13, 0.16, 0.7, 'sine'); note(620, 0.05, 0.16, 0.05, 1.25); break; case 'up': note(240, 0, 0.12, 0.12, 0.8); note(200, 0.16, 0.14, 0.12, 0.75); puff(0.05, 0.3, 0.07, 700); break;
    case 'dinner': case 'two': [523, 659, 784, 1047].forEach((f, i) => note(f * (what === 'two' ? 1.122 : 1), i * 0.075, 0.45, 0.12, 1, 'sine')); [0.42, 0.55, 0.7, 0.83].forEach(t => puff(t, 0.05, 0.16, 1900)); if (what === 'two') note(1568, 0.34, 0.7, 0.09, 1, 'sine'); break;
    case 'purr': for (let i = 0; i < 12; i++) note(58, i * 0.05, 0.05, 0.12, 0.9); break; case 'snore': puff(0, 0.5, 0.08, 240); note(330, 0.5, 0.3, 0.03, 0.6, 'sine'); break; case 'full': note(330, 0, 0.2, 0.1, 0.85); note(262, 0.18, 0.3, 0.1, 0.85); break;
    case 'won': [392, 523, 659, 784, 659, 1047].forEach((f, i) => note(f, i * 0.11, 0.6, 0.11, 1, 'sine')); break; case 'star': note(1319, 0, 0.6, 0.09, 1, 'sine'); note(1976, 0.08, 0.6, 0.05, 1, 'sine'); break;
  }
}
