// Tiny synthesised sounds, no audio files. Each place has an old tune, and every bulb that lights plays its next note:
// a long throw plays a longer piece of the song. All tunes are far out of copyright, and the notes were written out here.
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
/** Notes: a letter (capital: an octave lower, ' an octave higher, ^ sharp) and its length in eighths. */
const D = 'g3f1e2d2 c2d2e2c2 d1e1f1d1e3d1 c2B2c4', J = 'e2e2e4 e2e2e4 e2g2c3d1 e8 f2f2f3f1 f2e2e2e1e1', S = 'G3A1G2 E6 G3A1G2 E6 d4d2 B6 c4c2 G6 A4A2 c3B1A2 G3A1G2 E6 A4A2 c3B1A2 G3A1G2 E6', W = 'c2c2c2d2 c2c2G4 A2G2A2B2 c4c4', T = 'c2c2g2g2 a2a2g4 f2f2e2e2 d2d2c4';
export const TUNES = [
  { name: 'Deck the Halls', from: 'Welsh, 1500s', notes: `${D} ${D} d3e1f2d2 e3f1g2d2 e1^f1g2a1b1c'2 b2a2g4 g3f1e2d2 c2d2e2c2 a1a1a1a1g3f1 e2d2c4` },
  { name: 'Silent Night', from: 'Franz Gruber, 1818', notes: `${S} d4d2 f3d1B2 c6 e6 c2G2E2 G3F1D2 C6` },
  { name: 'Jingle Bells', from: 'James Pierpont, 1857', notes: `${J} e2d2d2e2 d4g4 ${J} g2g2f2d2 c8` },
  { name: 'Good King Wenceslas', from: 'tune from 1582', notes: `${W} ${W} g2f2e2d2 e2d2c4 A2G2A2B2 c4c4 G2G2A2B2 c2c2d4 g2f2e2d2 c4f4 c8` },
  { name: 'Auld Lang Syne', from: 'Scottish, 1700s', notes: 'G2 c3c1c2e2 d3c1d2e2 c3c1e2g2 a6a2 g3e1e2c2 d3c1d2e2 c3A1A2G2 c6a2 g3e1e2c2 d3c1d2a2 g3e1e2g2 a6a2 g3e1e2c2 d3c1d2e2 c3A1A2G2 c6' },
  { name: 'Twinkle, Twinkle', from: 'French, 1761', notes: `${T} g2g2f2f2 e2e2d4 g2g2f2f2 e2e2d4 ${T}` },
];
const STEP: Record<string, number> = { c: 0, d: 2, e: 4, f: 5, g: 7, a: 9, b: 11 };
export function parse(notes: string): [semitone: number, eighths: number][] { return [...notes.matchAll(/(\^?)([a-gA-G])('?)(\d)/g)].map(m => [STEP[m[2].toLowerCase()] + (m[1] ? 1 : 0) + (m[3] ? 12 : 0) - (m[2] < 'a' ? 12 : 0), Number(m[4])]); }
const READY = TUNES.map(t => parse(t.notes)), hz = (semi: number) => 523.25 * 2 ** (semi / 12);

function note(freq: number, start: number, length: number, volume: number, slide = 1, type: OscillatorType = 'triangle') {
  const osc = ctx!.createOscillator(), gain = ctx!.createGain(), t = ctx!.currentTime + start;
  osc.type = type; osc.frequency.setValueAtTime(freq, t); if (slide !== 1) osc.frequency.exponentialRampToValueAtTime(freq * slide, t + length);
  gain.gain.setValueAtTime(0.0001, t); gain.gain.exponentialRampToValueAtTime(volume, t + 0.008); gain.gain.exponentialRampToValueAtTime(0.0001, t + length);
  osc.connect(gain).connect(out); osc.start(t); osc.stop(t + length + 0.02);
}
/** A music box: one clear tone and a short bright one above it. */
const chime = (semi: number, start: number, volume: number, bright = 0.3) => { note(hz(semi), start, 0.9, volume, 1, 'sine'); note(hz(semi) * 3, start, 0.18, volume * bright, 1, 'sine'); };
let hiss: AudioBuffer | null = null;
function puff(start: number, length: number, volume: number, freq: number) {
  if (!hiss) { hiss = ctx!.createBuffer(1, 22050, 22050); const d = hiss.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; }
  const src = ctx!.createBufferSource(), gain = ctx!.createGain(), f = ctx!.createBiquadFilter(), t = ctx!.currentTime + start;
  src.buffer = hiss; f.type = 'bandpass'; f.frequency.value = freq; f.Q.value = 0.8; gain.gain.setValueAtTime(volume, t); gain.gain.exponentialRampToValueAtTime(0.0001, t + length);
  src.connect(f).connect(gain).connect(out); src.start(t); src.stop(t + length);
}
const on = () => save.sound && ctx?.state === 'running';
let at = 0, tune = 0;
/** A new picture: its song starts from the beginning. */
export function song(place: number) { tune = place; at = 0; box = 0; }
/** The next note. The longer the chain, the brighter it rings. With the music on, bulbs climb a scale instead, to stay out of the song's way. */
export function bulb(chain: number) {
  if (!on()) return;
  try { const semi = save.music ? [0, 2, 4, 7, 9][chain % 5] + 12 * Math.min(1, Math.floor(chain / 5)) : READY[tune][at++ % READY[tune].length][0]; chime(semi, 0, Math.min(0.17, 0.09 + chain * 0.006), 0.2 + Math.min(0.6, chain * 0.05)); if (chain > 6) note(hz(semi + 12), 0.03, 0.5, Math.min(0.05, chain * 0.004), 1, 'sine'); } catch { /* fine */ }
}
/** The end of the song, for the last bulb: slow, with a chord under it. */
export function finale() { if (!on()) return; const end = READY[tune].slice(-4); let t = 0.25; try { chime(end.at(-1)![0], 0, 0.14); for (const [semi, long] of end) { chime(semi, t, 0.13, 0.4); note(hz(semi) / 2, t, 0.8, 0.04, 1, 'sine'); t += 0.15 + long * 0.1; } for (const s of [-24, -12, -8, -5, 0]) chime(s, t - 0.1 + (s + 24) * 0.006, 0.07); } catch { /* fine */ } }
// The song as quiet background music, off until the player turns it on.
let box = 0, due = 0;
export function music(live: boolean) {
  if (!save.music || !on() || !live) { due = 0; return; }
  const now = ctx!.currentTime; if (!due || due < now - 1) due = now + 0.2;
  while (due < now + 0.4) { const list = READY[tune], [semi, long] = list[box % list.length], t = due - now, beat = 0.24; try { chime(semi - 12, t, 0.035, 0.15); if (long > 1) note(hz(semi % 12 === 7 || semi % 12 === 2 || semi % 12 === 11 ? -17 : semi % 12 === 5 || semi % 12 === 9 ? -19 : -24), t, 0.7, 0.03, 1, 'sine'); } catch { /* fine */ } due += long * beat + (box % list.length === list.length - 1 ? 2 : 0); box++; }
}
/** Same sound at most this often, in milliseconds. */
const GAP: Record<string, number> = { tap: 50, bar: 60, wall: 80, wrong: 200, purr: 700 };
export function play(what: string, force = 1) {
  if (!on()) return; const now = performance.now(); if (now - (last[what] ?? 0) < (GAP[what] ?? 40)) return; last[what] = now;
  try {
    switch (what) {
      case 'click': note(520, 0, 0.05, 0.05); break; case 'aim': note(900, 0, 0.02, 0.015); break;
      case 'throw': puff(0, 0.14, 0.1, 900); note(280, 0, 0.12, 0.06, 1.8, 'sine'); break; case 'tap': note(330, 0, 0.05, 0.025 * force, 0.8, 'sine'); break;
      case 'bar': case 'wall': note(170, 0, 0.07, 0.07 * force, 0.7, 'sine'); break; case 'wrong': note(230, 0, 0.12, 0.06, 0.8); break;
      case 'pillow': note(160, 0, 0.18, 0.14, 2.4, 'sine'); puff(0, 0.1, 0.06, 400); break; case 'bell': for (const [f, v] of [[880, 0.08], [2217, 0.04], [3520, 0.02]]) note(f, 0, 1.3, v, 1, 'sine'); break;
      case 'ice': for (let i = 0; i < 5; i++) note(1900 + i * 420, i * 0.03, 0.14, 0.03, 0.9, 'sine'); puff(0, 0.12, 0.06, 5000); break; case 'globe': note(700, 0, 0.5, 0.06, 0.5, 'sine'); break; case 'shoot': note(300, 0, 0.16, 0.08, 2.6, 'sine'); break;
      case 'door': note(420, 0, 0.09, 0.06, 0.6); note(620, 0.08, 0.09, 0.05, 1.4); break; case 'split': [0, 0.05, 0.1].forEach((t, i) => note(600 + i * 160, t, 0.1, 0.05)); break; case 'bat': puff(0, 0.1, 0.1, 1400); note(360, 0, 0.12, 0.08, 2); break;
      case 'nose': note(500, 0, 0.12, 0.1, 1.9, 'sine'); bark(0.12, 260); break; case 'land': puff(0, 0.16, 0.05, 500); break;
      case 'fetch': bark(0, 220); bark(0.16, 250); [4, 7, 12].forEach((s, i) => chime(s, 0.12 + i * 0.07, 0.07)); break; case 'garland': [0, 4, 7, 12, 16].forEach((s, i) => chime(s, i * 0.06, 0.08)); break;
      case 'star': chime(12, 0, 0.1, 0.6); chime(19, 0.06, 0.06); break; case 'purr': for (let i = 0; i < 16; i++) note(27 + (i % 2) * 3, i * 0.045, 0.05, 0.16, 1, 'sawtooth'); break; case 'meow': note(430, 0, 0.16, 0.06, 1.5, 'sawtooth'); note(640, 0.14, 0.24, 0.06, 0.62, 'sawtooth'); break;
      case 'out': [7, 4, 2].forEach((s, i) => chime(s - 12, i * 0.22, 0.07)); break;
    }
  } catch { /* no sound available */ }
}
const bark = (t: number, f: number) => { note(f, t, 0.11, 0.13, 0.55, 'sawtooth'); puff(t, 0.08, 0.09, 700); };
