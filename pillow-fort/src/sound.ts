// A few soft sounds made in code.
let ctx: AudioContext | null = null, hiss: AudioBuffer | null = null, last = 0;
export const sound = { on: true };
export function wake() { try { ctx ??= new AudioContext(); if (ctx.state !== 'running') void ctx.resume(); } catch { /* no sound here */ } }
export const hush = () => { if (ctx?.state === 'running') void ctx.suspend(); };
function note(freq: number, start: number, length: number, volume: number, slide = 1, type: OscillatorType = 'sine') {
  if (!ctx || !sound.on || ctx.state !== 'running') return; const o = ctx.createOscillator(), g = ctx.createGain(), t = ctx.currentTime + start;
  o.type = type; o.frequency.setValueAtTime(freq, t); o.frequency.exponentialRampToValueAtTime(freq * slide, t + length); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(volume, t + 0.012); g.gain.exponentialRampToValueAtTime(0.0001, t + length); o.connect(g).connect(ctx.destination); o.start(t); o.stop(t + length + 0.02);
}
function puff(length: number, volume: number, freq: number) {
  if (!ctx || !sound.on || ctx.state !== 'running') return; if (!hiss) { hiss = ctx.createBuffer(1, 11025, 22050); const d = hiss.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; }
  const s = ctx.createBufferSource(), g = ctx.createGain(), f = ctx.createBiquadFilter(), t = ctx.currentTime; s.buffer = hiss; f.type = 'lowpass'; f.frequency.value = freq; g.gain.setValueAtTime(volume, t); g.gain.exponentialRampToValueAtTime(0.0001, t + length); s.connect(f).connect(g).connect(ctx.destination); s.start(t); s.stop(t + length);
}
export const launchSound = () => { note(240, 0, 0.22, 0.09, 2.1, 'triangle'); puff(0.16, 0.08, 900); };
export const trickSound = () => note(520, 0, 0.2, 0.07, 1.6, 'triangle');
export function bump(power: number) { const now = performance.now(); if (now - last < 45) return; last = now; const v = Math.min(1, power / 600); puff(0.1 + v * 0.1, 0.06 + v * 0.16, 260 + v * 500); note(110 - v * 30, 0, 0.12, 0.05 + v * 0.07, 0.7); }
/** Something gives way: soft stuff sighs, cardboard crumples, paper rustles, wood knocks. */
export function crack(kind: string) { if (kind === 'pillow' || kind === 'cushion' || kind === 'bolster' || kind === 'blanket' || kind === 'throw' || kind === 'duvet') puff(0.35, 0.12, 700); else if (kind === 'book' || kind === 'novel' || kind === 'atlas') { puff(0.12, 0.13, 2600); note(180, 0, 0.12, 0.06, 0.8); } else if (kind === 'stool' || kind === 'table' || kind === 'crate' || kind === 'plank') { note(140, 0, 0.18, 0.14, 0.6, 'triangle'); puff(0.12, 0.14, 900); } else { puff(0.16, 0.18, 1300); note(95, 0.02, 0.14, 0.08, 0.7); } }
/** The wrong cat for the job: a dull thud. */
export const thud = () => { note(82, 0, 0.22, 0.2, 0.75); puff(0.09, 0.12, 240); };
export const clatter = (kind: string) => { if (kind === 'pan') [0, 0.09, 0.16, 0.21, 0.25].forEach((t, i) => note(1150 - i * 60, t, 0.16, 0.06 - i * 0.008, 0.97)); else crack(kind === 'news' ? 'book' : kind === 'pad' ? 'pillow' : 'box'); };
export const tick = (n: number) => note(520 + n * 90, 0, 0.12, 0.05);
export const biscuit = () => { note(660, 0, 0.3, 0.08); note(880, 0.09, 0.4, 0.08); };
export const wonSound = () => [523, 659, 784, 1047].forEach((f, i) => note(f, 0.1 + i * 0.11, 0.5, 0.07));
/** The vacuum sets off. */
export const rollSound = () => { note(590, 0, 0.13, 0.05); note(790, 0.14, 0.16, 0.05); puff(0.7, 0.05, 420); };
