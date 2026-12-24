// Tiny synthesised sounds, no audio files.
import { save } from './store';
let ctx: AudioContext | null = null;
function note(freq: number, start: number, length: number, volume: number, slide = 1) {
  if (!ctx) return;
  const osc = ctx.createOscillator(), gain = ctx.createGain(), t = ctx.currentTime + start;
  osc.type = 'triangle';
  osc.frequency.setValueAtTime(freq, t);
  osc.frequency.exponentialRampToValueAtTime(freq * slide, t + length);
  gain.gain.setValueAtTime(0.0001, t);
  gain.gain.exponentialRampToValueAtTime(volume, t + 0.012);
  gain.gain.exponentialRampToValueAtTime(0.0001, t + length);
  osc.connect(gain).connect(ctx.destination);
  osc.start(t); osc.stop(t + length + 0.02);
}
export const audio = () => (ctx ??= new AudioContext());
export function play(what: 'cat' | 'cross' | 'oops' | 'win') {
  if (!save.sound) return;
  try {
    ctx ??= new AudioContext();
    if (ctx.state !== 'running') void ctx.resume();
    if (what === 'cat') { note(520, 0, 0.13, 0.09, 1.5); note(760, 0.1, 0.18, 0.07, 0.75); }
    if (what === 'cross') note(300, 0, 0.05, 0.05, 0.7);
    if (what === 'oops') note(210, 0, 0.2, 0.09, 0.7);
    if (what === 'win') [392, 494, 587, 784, 988].forEach((f, i) => note(f, i * 0.12, 0.5, 0.08));
  } catch { /* no sound available */ }
}
