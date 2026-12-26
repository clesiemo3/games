// Everything saved on this device. It is only sent anywhere if the player signs in (`saves` in main.ts) or includes it in a problem report (`reports`).
import { cleanFeats } from '../../shared/feats.ts';
import { LAMP } from './story.ts';
import { chapterOf, repair, type State } from './rules.ts';
export type Save = { v: 1; state: State | null; hist: State[]; say: string[]; tips: string[]; sound: boolean; feats: string[] };
export const KEY = 'thimble-and-tome-1', SPARE = KEY + '-spare', UNDO = 12;
const strings = (x: unknown) => (Array.isArray(x) ? x.filter((t): t is string => typeof t === 'string' && /^[\w-]{1,30}$/.test(t)) : []); // a save can come from somebody else's report

/** Turns saved text back into a game. Damaged parts are mended or dropped; null if nothing can be used. */
export function open(text: string | null): Save | null {
  try {
    const raw = JSON.parse(text ?? 'null');
    if (!raw || typeof raw !== 'object') return null;
    const state = repair(raw.state);
    const hist = state && Array.isArray(raw.hist) ? raw.hist.slice(-UNDO).map(repair) : [];
    const say = strings(raw.say), intro = `intro${LAMP}`;
    if (state && chapterOf(state) === LAMP && !('old' in raw.state) && !say.includes(intro)) say.push(intro); // finished when the story was shorter: the new part introduces itself
    return { v: 1, state, hist: hist.every(Boolean) ? (hist as State[]) : [], say, tips: strings(raw.tips), sound: raw.sound !== false, feats: cleanFeats(raw.feats) };
  } catch { return null; }
}
function first(): Save {
  let kept: Save | null = null;
  try {
    const main = localStorage.getItem(KEY);
    kept = open(main);
    if (!kept?.state) { const spare = open(localStorage.getItem(SPARE)); if (spare?.state) kept = spare; }
  } catch { /* storage switched off: play on without saving */ }
  return kept ?? { v: 1, state: null, hist: [], say: [], tips: [], sound: true, feats: [] };
}
export const save: Save = first();
let writes = 0;
export const after = { keep() {} }; // called after every save
/** Called after every move. Now and then a second copy is kept, in case the first is ever damaged. */
export function keep() {
  try {
    const text = JSON.stringify(save);
    localStorage.setItem(KEY, text);
    if (writes++ % 25 === 0 && save.state) localStorage.setItem(SPARE, text);
  } catch { /* private browsing or full: play on without saving */ }
  after.keep();
}
export function forget() { try { localStorage.removeItem(SPARE); } catch { /* fine */ } }
