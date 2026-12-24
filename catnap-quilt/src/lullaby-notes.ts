// Decides which notes the lullaby plays. No audio here, so it can be tested on its own.
export interface Note { part: 'bass' | 'chord' | 'tune'; beat: number; beats: number; midi: number; level: number }
export interface Bar { notes: Note[]; tune: { beats: number; midi: number | null }[] } // null is a rest

export const BEATS = 3;
export const SCALE = [0, 2, 4, 5, 7, 9, 11]; // major, counted from F
export const RANGE = { bass: [41, 52], chord: [53, 72], tune: [67, 84] } as const;
// Chord roots as steps of the scale (0 is the home chord), one per bar.
export const CHORDS = [0, 2, 3, 0, 5, 1, 3, 4, 0, 5, 3, 2, 1, 3, 4, 0];
const LOW = 1, HIGH = 11; // tune range in scale steps above F4
// Beats in one bar. Negative numbers are rests.
const RHYTHMS = [[2, 1], [1, 1, 1], [1.5, 0.5, 1], [1, 2], [-1, 1, 1], [2, -1], [1, 0.5, 0.5, 1], [1, -1, 1]];

const pitch = (base: number, step: number) => base + 12 * Math.floor(step / 7) + SCALE[((step % 7) + 7) % 7];
const inChord = (step: number, root: number) => [0, 2, 4].includes((((step - root) % 7) + 7) % 7);

function randomFrom(seed: number, place: number) {
  let a = (Math.imul(seed ^ 0x51ed270b, 0x9e3779b1) ^ Math.imul(place + 1, 0x85ebca6b)) >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), a | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function motif(random: () => number) {
  const rhythm = RHYTHMS[Math.floor(random() * RHYTHMS.length)];
  let at = 0;
  const shape = rhythm.map((_, i) => (i ? (at += [-2, -1, -1, 1, 1, 2][Math.floor(random() * 6)]) : 0));
  return { rhythm, shape };
}

/** Nearest chord note to a scale step, kept inside the tune's range. */
function settle(step: number, root: number) {
  const near = Math.min(HIGH, Math.max(LOW, step));
  for (const move of [0, -1, 1, -2, 2]) {
    const s = near + move;
    if (s >= LOW && s <= HIGH && inChord(s, root)) return s;
  }
  return near;
}

export const tempo = (seed: number) => 68 + Math.floor(randomFrom(seed, -7)() * 6); // 68 to 73 bpm

/** Bar number `index` of the piece for this seed. The same input always gives the same notes. */
export function makeBar(seed: number, index: number): Bar {
  const random = randomFrom(seed, index), place = index % CHORDS.length, root = CHORDS[place];
  const last = place === CHORDS.length - 1;
  const notes: Note[] = [{ part: 'bass', beat: 0, beats: 3, midi: pitch(41, root), level: 0.9 + random() * 0.1 }];
  const fifth = root + 4 > 9 ? root - 3 : root + 4;
  const upper = random() < 0.5 ? [root + 2, fifth] : [fifth, root + 2];
  upper.forEach((step, i) => {
    if (i && random() < 0.3) return; // leave some air on the third beat
    notes.push({ part: 'chord', beat: i + 1, beats: 2, midi: pitch(53, step), level: 0.8 + random() * 0.2 });
  });

  const tune: Bar['tune'] = [];
  const bar = place % 4, phrase = Math.floor(place / 4);
  if (last) tune.push({ beats: 3, midi: pitch(65, 7) });
  else if (bar === 3) {
    // Phrases end on one held note, or on silence.
    if (random() < 0.55) tune.push({ beats: 2, midi: pitch(65, settle(5, root)) }, { beats: 1, midi: null });
    else tune.push({ beats: 3, midi: null });
  } else if (random() < 0.12) tune.push({ beats: 3, midi: null });
  else {
    // Two small ideas belong to each 16 bars: the first comes back, the second answers it.
    const idea = motif(randomFrom(seed, 100000 + Math.floor(index / CHORDS.length) * 2 + (bar === 1 ? 1 : 0)));
    const flip = bar === 2 && random() < 0.35 ? -1 : 1;
    const start = settle([5, 7, 8, 6][phrase] + Math.floor(random() * 4) - 1, root);
    idea.rhythm.forEach((length, i) => {
      if (length < 0) return void tune.push({ beats: -length, midi: null });
      let step = start + idea.shape[i] * flip;
      if (step < LOW) step = 2 * LOW - step;
      if (step > HIGH) step = 2 * HIGH - step;
      if (i === 0 || length >= 1.5) step = settle(step, root);
      tune.push({ beats: length, midi: pitch(65, step) });
    });
  }
  let beat = 0;
  for (const { beats, midi } of tune) {
    if (midi !== null) notes.push({ part: 'tune', beat, beats, midi, level: (beat ? 0.75 : 0.9) + random() * 0.1 });
    beat += beats;
  }
  notes.sort((a, b) => a.beat - b.beat);
  return { notes, tune };
}
