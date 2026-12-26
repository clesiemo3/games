// Small sounds made on the spot, no audio files.
import { save } from './store.ts';
let ctx: AudioContext | null = null, out: GainNode, noise: AudioBuffer;
function ready() {
  if (!save.sound) return false;
  try {
    if (!ctx) {
      ctx = new AudioContext(); out = ctx.createGain(); out.gain.value = 0.8;
      const squash = ctx.createDynamicsCompressor(); out.connect(squash).connect(ctx.destination);
      noise = ctx.createBuffer(1, ctx.sampleRate * 0.4, ctx.sampleRate); const d = noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    }
    if (ctx.state !== 'running') void ctx.resume();
    return true;
  } catch { return false; }
}
/** Phones only allow sound after a touch: call this from one. */
export const wakeSound = () => { ready(); };
export const hush = () => { if (ctx?.state === 'running') void ctx.suspend(); };
function note(f: number, at: number, len: number, vol: number, slide = 1, type: OscillatorType = 'triangle') {
  const o = ctx!.createOscillator(), g = ctx!.createGain(), t = ctx!.currentTime + at;
  o.type = type; o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(f * slide, t + len);
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, t + len);
  o.connect(g).connect(out); o.start(t); o.stop(t + len + 0.02);
}
function puff(at: number, len: number, vol: number, f: number, to = f) {
  const s = ctx!.createBufferSource(), b = ctx!.createBiquadFilter(), g = ctx!.createGain(), t = ctx!.currentTime + at;
  s.buffer = noise; b.type = 'lowpass'; b.frequency.setValueAtTime(f, t); b.frequency.exponentialRampToValueAtTime(to, t + len);
  g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + len);
  s.connect(b).connect(g).connect(out); s.start(t); s.stop(t + len);
}
const SCALE = [0, 2, 4, 7, 9, 12, 14, 16, 19, 21, 24];
let last = 0, run = 0, lastLand = 0;
export type Sound = 'eat' | 'target' | 'bomb' | 'saved' | 'grow' | 'blocked' | 'gate' | 'clock' | 'magnet' | 'land' | 'win' | 'lose' | 'tap' | 'tick' | 'star' | 'ready' | 'found';
export function play(what: Sound, size = 1) {
  if (!ready()) return;
  const now = ctx!.currentTime;
  if (what === 'eat' || what === 'target') {
    // Bites in quick succession climb a scale. Big things sound lower.
    run = now - last < 0.7 ? Math.min(run + 1, SCALE.length - 1) : 0;
    if (now - last < 0.028) return;
    last = now;
    const f = 330 * 2 ** ((SCALE[run] - (size - 1) * 4) / 12);
    note(f * 1.5, 0, 0.13, 0.1, 0.62, 'sine');
    if (what === 'target') note(f * 3, 0.03, 0.12, 0.035);
    if (size > 2) puff(0, 0.2, 0.09 * size / 3, 300, 80);
  }
  if (what === 'land' && now - lastLand > 0.05) { lastLand = now; puff(0, 0.07, Math.min(0.11, 0.022 * size), 700, 200); }
  if (what === 'blocked') { note(150, 0, 0.09, 0.09, 0.85); note(130, 0.1, 0.1, 0.07, 0.85); }
  if (what === 'bomb') { puff(0, 0.4, 0.5, 1600, 60); note(110, 0, 0.4, 0.28, 0.35, 'sine'); }
  if (what === 'saved') { note(240, 0, 0.25, 0.12, 2, 'sine'); note(480, 0.12, 0.2, 0.08, 1.4, 'sine'); }
  if (what === 'grow') [392, 523, 659].forEach((f, i) => note(f, i * 0.07, 0.24, 0.09, 1.02));
  if (what === 'gate') { puff(0, 0.35, 0.16, 400, 120); note(196, 0.05, 0.4, 0.09, 1.5); }
  if (what === 'clock') { for (let i = 0; i < 6; i++) note(i % 2 ? 1175 : 988, i * 0.055, 0.06, 0.05); }
  if (what === 'magnet') note(180, 0, 0.5, 0.07, 3.2, 'sawtooth');
  if (what === 'ready') note(520 + size * 130, 0.03, 0.1, 0.06, 1.05);
  if (what === 'found') [523, 659, 880].forEach((f, i) => note(f, 0.05 + i * 0.06, 0.18, 0.07));
  if (what === 'tick') note(900, 0, 0.04, 0.05, 0.8, 'sine');
  if (what === 'tap') note(520, 0, 0.06, 0.05, 1.3, 'sine');
  if (what === 'star') note(784 * 2 ** (size * 4 / 12), 0, 0.35, 0.09, 1.01);
  if (what === 'win') [392, 494, 587, 784].forEach((f, i) => note(f, i * 0.1, 0.45, 0.08));
  if (what === 'lose') [330, 277, 220].forEach((f, i) => note(f, i * 0.17, 0.3, 0.08, 0.94));
}
