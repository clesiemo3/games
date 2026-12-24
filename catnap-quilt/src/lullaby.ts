// Quiet music-box background music, made on the spot from lullaby-notes.ts. No audio files.
import { BEATS, makeBar, tempo, type Note } from './lullaby-notes';

const AHEAD = 1.5, EVERY = 250, FADE = 0.6, MOST = 24; // seconds, milliseconds, seconds, voices
// `partials` are the strengths of each overtone, `ring` is how long a note lasts in seconds.
const PARTS = {
  bass: { volume: 0.03, attack: 0.06, ring: 3.4, partials: [0, 1, 0.35, 0.12] },
  chord: { volume: 0.012, attack: 0.05, ring: 2.8, partials: [0, 1, 0.12] },
  tune: { volume: 0.026, attack: 0.018, ring: 3, partials: [0, 1, 0.05, 0.12, 0, 0.03] },
};
interface Player { ctx: AudioContext; stop(): void }
let player: Player | null = null;

function makePlayer(ctx: AudioContext): Player {
  const seed = Math.floor(Math.random() * 2 ** 31), beat = 60 / tempo(seed);
  const tone = ctx.createBiquadFilter(), rise = ctx.createGain(), out = ctx.createGain();
  const echo = ctx.createDelay(1), again = ctx.createGain(), wet = ctx.createGain();
  const graph = [tone, rise, out, echo, again, wet];
  tone.type = 'lowpass'; tone.frequency.value = 2200; tone.Q.value = 0.3;
  echo.delayTime.value = beat / 2; again.gain.value = 0.28; wet.gain.value = 0.22;
  tone.connect(rise);
  tone.connect(echo); echo.connect(again); again.connect(echo); echo.connect(wet); wet.connect(rise);
  rise.connect(out); out.connect(ctx.destination);
  rise.gain.setValueAtTime(0, ctx.currentTime);
  rise.gain.linearRampToValueAtTime(1, ctx.currentTime + 2);
  const wave = (p: number[]) => ctx.createPeriodicWave(new Float32Array(p.length), new Float32Array(p));
  const waves = { bass: wave(PARTS.bass.partials), chord: wave(PARTS.chord.partials), tune: wave(PARTS.tune.partials) };

  const voices = new Map<OscillatorNode, GainNode>();
  function drop(osc: OscillatorNode) {
    osc.onended = null;
    osc.disconnect(); voices.get(osc)?.disconnect(); voices.delete(osc);
  }
  function sound(note: Note, t: number) {
    if (voices.size >= MOST) return;
    const { volume, attack, ring } = PARTS[note.part], osc = ctx.createOscillator(), gain = ctx.createGain();
    osc.setPeriodicWave(waves[note.part]);
    osc.frequency.value = 440 * 2 ** ((note.midi - 69) / 12);
    gain.gain.setValueAtTime(0, t);
    gain.gain.linearRampToValueAtTime(volume * note.level, t + attack);
    gain.gain.setTargetAtTime(0, t + attack, ring / 6);
    osc.connect(gain); gain.connect(tone);
    voices.set(osc, gain);
    osc.onended = () => drop(osc);
    osc.start(t); osc.stop(t + ring);
  }

  let bar = 0, barStart = ctx.currentTime + 0.15, notes = makeBar(seed, 0).notes, next = 0;
  function tick() {
    // While paused or hidden nothing is queued. The music picks up at a fresh bar afterwards.
    if (ctx.state !== 'running' || document.hidden) return;
    const now = ctx.currentTime;
    for (;;) {
      const t = barStart + (next < notes.length ? notes[next].beat : BEATS) * beat;
      if (t < now) { // we fell behind: skip what was missed instead of playing it all at once
        notes = makeBar(seed, ++bar).notes; next = 0; barStart = now + 0.15;
      } else if (t > now + AHEAD) return;
      else if (next < notes.length) sound(notes[next++], t);
      else { notes = makeBar(seed, ++bar).notes; next = 0; barStart = t; }
    }
  }
  const timer = setInterval(tick, EVERY);
  tick();

  return {
    ctx,
    stop() {
      clearInterval(timer);
      out.gain.setValueAtTime(1, ctx.currentTime);
      out.gain.linearRampToValueAtTime(0, ctx.currentTime + FADE);
      setTimeout(() => {
        for (const osc of [...voices.keys()]) { try { osc.stop(); } catch { /* already over */ } drop(osc); }
        for (const node of graph) node.disconnect();
      }, FADE * 1000 + 100);
    },
  };
}

/** Call from a tap or key press: iPhones allow no sound before one. Safe to call again while playing. */
export function startLullaby(ctx: AudioContext): void {
  try {
    if (ctx.state === 'closed') return;
    if (ctx.state !== 'running') void ctx.resume().catch(() => {});
    if (player?.ctx === ctx) return;
    stopLullaby();
    player = makePlayer(ctx);
  } catch { /* no sound available */ }
}

/** Fades out in about 0.6 seconds. Safe to call at any time. */
export function stopLullaby(): void {
  const old = player;
  player = null;
  try { old?.stop(); } catch { /* no sound available */ }
}

/** True from start to stop, including while the page is hidden or the sound is paused. */
export const lullabyPlaying = (): boolean => player !== null;
