// Small made-up sounds: felt, wood and little bells. No audio files.
import { save } from './store.ts';
let ctx: AudioContext | null = null;
function note(freq: number, start: number, length: number, volume: number, type: OscillatorType = 'triangle', slide = 1) {
  if (!ctx) return;
  const osc = ctx.createOscillator(), gain = ctx.createGain(), t = ctx.currentTime + start;
  osc.type = type; osc.frequency.setValueAtTime(freq, t); osc.frequency.exponentialRampToValueAtTime(freq * slide, t + length);
  gain.gain.setValueAtTime(0.0001, t); gain.gain.exponentialRampToValueAtTime(volume, t + 0.01); gain.gain.exponentialRampToValueAtTime(0.0001, t + length);
  osc.connect(gain).connect(ctx.destination); osc.start(t); osc.stop(t + length + 0.02);
}
const SCALE = [0, 2, 4, 7, 9, 12, 14, 16, 19, 21], step = (n: number) => 392 * 2 ** (SCALE[Math.min(n, 9)] / 12);
export type Noise = 'pop' | 'merge' | 'tool' | 'give' | 'lift' | 'back' | 'no' | 'restore' | 'undo' | 'page';
export function play(what: Noise, n = 1) {
  if (!save.sound) return;
  try {
    ctx ??= new AudioContext();
    if (ctx.state !== 'running') void ctx.resume();
    if (what === 'pop') note(330 + Math.random() * 60, 0, 0.09, 0.08, 'sine', 1.7);
    if (what === 'merge') { note(step(n), 0, 0.16, 0.09); note(step(n + 2), 0.07, 0.24, 0.07); }
    if (what === 'tool') [0, 2, 4, 5].forEach((s, i) => note(step(s), i * 0.08, 0.3, 0.08));
    if (what === 'give') [2, 4, 5].forEach((s, i) => note(step(s), i * 0.09, 0.34, 0.08));
    if (what === 'lift') note(240, 0, 0.16, 0.05, 'sine', 1.9);
    if (what === 'back') note(260, 0, 0.14, 0.08, 'sine', 0.55);
    if (what === 'no') note(170, 0, 0.09, 0.06, 'sine', 0.85);
    if (what === 'undo') note(420, 0, 0.12, 0.05, 'sine', 0.7);
    if (what === 'page') note(520, 0, 0.05, 0.03, 'sine', 0.8);
    if (what === 'restore') [0, 2, 3, 5, 7].forEach((s, i) => { note(step(s), i * 0.11, 0.55, 0.08); note(step(s) / 2, i * 0.11, 0.55, 0.04, 'sine'); });
  } catch { /* no sound available */ }
}
export function hush(quiet: boolean) { if (!ctx) return; void (quiet ? ctx.suspend() : ctx.resume()).catch(() => {}); }
