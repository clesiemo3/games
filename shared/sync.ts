// Optional sign-in, so progress follows a player between devices. The game always plays from its own save on this device:
// nothing here is waited for, and if the service is missing or broken the game carries on as if this file were not there.
import { plain, same, withFeats, type Merge } from './merges.ts';

const LIVE = true; // true shows the sign-in button to everyone
/** Where the service is, or '' to stay out of sight. If LIVE is off, opening a game once with ?try-saves shows it in that browser only. */
export function find(at: { hostname: string; search: string } | undefined, live = LIVE, key = 'try-saves') {
  if (at?.hostname === 'localhost') return 'http://localhost:8790';
  if (at?.hostname !== 'clesiemo3.com') return '';
  let trying = at.search.includes(key);
  try { if (trying) localStorage.setItem(key, '1'); else trying = !!localStorage.getItem(key); } catch { /* fine */ }
  return live || trying ? 'https://saves.clesiemo3.com' : '';
}
const SERVICE = find(globalThis.location);

type Any = Record<string, any>;
export type Setup = {
  game: string; // its folder name, which the service must know
  read: () => string; // saves whatever is unsaved, then gives the whole save as text
  apply: (text: string | null) => void; // replaces the save, on this device and on screen. Null: start afresh
  own: string[]; // names in the save that stay with this device, such as sound
  merge?: Merge; // without this, the player chooses when both sides have changed
  started: (save: any) => boolean; // is there any progress worth asking about?
  about?: (save: any) => string; // a few words about a save, for the player who has to choose
  busy?: () => boolean; // true while the save must not be replaced, such as during a battle
};
type Remote = { rev: number; data: string | null; spare: string | null; ids: string[] };
type Known = { who: string; rev: number; base: string | null; sent: { id: string; rev: number; text: string }[] };
type Me = { token: string; who: string };

const box = {
  get<T>(k: string): T | null { try { return JSON.parse(localStorage.getItem(k) ?? 'null'); } catch { return null; } },
  set(k: string, v: unknown) { localStorage.setItem(k, JSON.stringify(v)); },
  drop(k: string) { try { localStorage.removeItem(k); } catch { /* fine */ } },
};
const ME = 'saves:me';
export const LOGIN = 'saves:login';
export const b64 = (bytes: Uint8Array) => btoa(String.fromCharCode(...bytes)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=/g, '');
export const random = (n: number) => b64(crypto.getRandomValues(new Uint8Array(n)));

class Refused extends Error { status: number; body: any; constructor(status: number, body: any) { super('refused'); this.status = status; this.body = body; } }
export async function call(service: string, method: string, path: string, token?: string, body?: unknown) {
  const text = body === undefined ? undefined : JSON.stringify(body);
  const r = await fetch(service + path, {
    method, body: text, signal: AbortSignal.timeout(10_000), keepalive: !!text && text.length < 60_000, // may finish after the page closes
    headers: { ...(text && { 'content-type': 'application/json' }), ...(token && { authorization: 'Bearer ' + token }) },
  });
  const answer = await r.json().catch(() => null);
  if (!r.ok) throw new Refused(r.status, answer);
  return answer;
}

export type Ask = (title: string, text: string, answers: string[]) => Promise<number>; // -1: closed without answering
export function connect(setup: Setup, ask: Ask, service = SERVICE) {
  const { game, own } = setup, KNOWN = 'saves:' + game;
  let status: 'fine' | 'waiting' | 'refused' = 'fine', timer: ReturnType<typeof setTimeout> | undefined, pullNext = true, pulled = 0, paused = false, tell = () => {};
  const me = () => box.get<Me>(ME);
  const shared = (save: Any) => Object.fromEntries(Object.entries(save).filter(([k]) => !own.includes(k)));
  const open = (text: string | null): Any | null => { try { const v = JSON.parse(text ?? 'null'); return v && typeof v === 'object' ? v : null; } catch { return null; } };

  const withOwn = (save: Any, mine: Any) => JSON.stringify({ ...save, ...Object.fromEntries(own.filter(k => k in mine).map(k => [k, mine[k]])) });

  /** Joins the copies, or returns null if the player did not choose. `spare` is the copy that was not chosen. */
  async function join(base: Any | null, mine: Any, theirs: Any | null): Promise<{ save: Any; spare?: string } | null> {
    if (!theirs) return { save: mine };
    if (!base && same(mine, theirs)) return { save: mine }; // the same progress twice, not twice the progress
    if (setup.merge) return { save: setup.merge(base, mine, theirs) };
    if (same(mine, theirs) || same(theirs, base)) return { save: mine };
    if (same(mine, base) || !setup.started(mine)) return { save: theirs };
    if (!setup.started(theirs)) return { save: mine };
    const about = (s: Any) => setup.about?.(s) ?? '', n = await ask('Which game do you want to carry on?', 'You have played on more than one device. The other game is kept, and you can bring it back from the save settings.',
      [`This device${about(mine) && `: ${about(mine)}`}`, `Your account${about(theirs) && `: ${about(theirs)}`}`]);
    return n < 0 ? null : n ? { save: theirs, spare: plain(mine) } : { save: mine, spare: plain(theirs) };
  }

  /** Brings this device and the account level. True when they are. */
  async function level(pull: boolean): Promise<boolean> {
    let remote: Remote | null = null, spare: string | undefined, late = false;
    for (let tries = 0; tries < 5; tries++) {
      const who = me();
      if (!who) return true;
      let known = box.get<Known>(KNOWN);
      const stranger = known?.who !== who.who;
      if (!remote && (pull || stranger)) {
        late = !!setup.busy?.(); // still send, but look at the other side later
        if (late && stranger) return false;
        if (!late) remote = await call(service, 'GET', '/saves/' + game, who.token) as Remote, pulled = Date.now();
        known = box.get<Known>(KNOWN);
      }
      if (remote && setup.busy?.()) return false;
      if (!known || stranger) {
        let base: string | null = null;
        if (known && setup.started(open(setup.read()) ?? {})) { // somebody else was signed in here before
          const n = await ask('Whose progress is this?', 'This device has progress from another sign-in.', ['Add it to this account', 'Leave it out']);
          if (n < 0) return false;
          if (n) { base = remote!.data; setup.apply(base && withOwn(open(base)!, open(setup.read()) ?? {})); }
        }
        known = { who: who.who, rev: 0, base, sent: [] };
      }
      if (remote) {
        // An answer may have been lost on the way: if our copy did arrive, that is what both sides agreed on.
        const landed = [...known.sent].reverse().find(s => remote!.ids.includes(s.id));
        if (landed) known.base = landed.text;
        known.sent = landed ? [] : known.sent.filter(s => s.rev === remote!.rev);
        known.rev = remote.rev;
      }
      const theirs = remote ? remote.data : known.base, before = setup.read(), mine = open(before) ?? {};
      const joined = await join(open(known.base), shared(mine), open(theirs));
      if (!joined) { paused = true; return false; }
      if (!setup.merge && setup.read() !== before) continue; // played on while choosing
      if (theirs) joined.save = withFeats(joined.save, shared(mine), open(theirs) ?? {});
      spare = joined.spare ?? spare;
      const save = shared(joined.save), text = plain(save);
      if (text !== plain(shared(mine))) {
        if (setup.busy?.()) return false;
        setup.apply(withOwn(save, mine));
      }
      known.base = theirs; // at once, or the next look would count the same gains twice
      const level = !spare && theirs !== null && same(open(theirs), save), sent = { id: random(9), rev: known.rev, text };
      if (!level) known.sent = [...known.sent.slice(-2), sent];
      box.set(KNOWN, known);
      if (level) return !late;
      try {
        const { rev } = await call(service, 'PUT', '/saves/' + game, who.token, { rev: known.rev, id: sent.id, data: text, spare });
        box.set(KNOWN, { who: who.who, rev, base: text, sent: [] });
        return !late;
      } catch (e) {
        if (!(e instanceof Refused) || e.status !== 409) throw e;
        remote = e.body as Remote; // another device was first: join with its copy and try again
      }
    }
    return false;
  }

  async function run(pull = false) {
    if (!service || !me() || paused) return;
    clearTimeout(timer); timer = undefined;
    const go = async () => {
      let again = 0;
      try {
        const done = await level(pull || pullNext);
        pullNext = !done; status = 'fine';
      } catch (e) {
        pullNext = true; status = 'waiting'; again = 60_000;
        if (e instanceof Refused && e.status === 401) { box.drop(ME); status = 'fine'; again = 0; }
        else if (e instanceof Refused && [400, 404, 413].includes(e.status)) { status = 'refused'; again = 0; }
        else if (!(e instanceof Refused) && !(e instanceof TypeError) && !(e instanceof DOMException)) console.warn('Saves:', e);
      }
      if (again && !timer) timer = setTimeout(() => void run(), again);
      tell();
    };
    // One tab at a time, since tabs share the save.
    try { await (navigator.locks ? navigator.locks.request(KNOWN, go) : go()); } catch { /* never the game's problem */ }
  }

  return {
    on: !!service, service, me, run,
    status: () => status, onStatus: (f: () => void) => { tell = f; },
    stale: () => Date.now() - pulled > 60_000,
    /** Call after every save. Sends it a little later, so quick play is one message and not a hundred. */
    changed() { if (service && !timer && me()) timer = setTimeout(() => void run(), 15_000); },
    async signIn(code: string) {
      const login = box.get<{ verifier: string }>(LOGIN);
      if (!login) return false;
      const got = await call(service, 'POST', '/token', undefined, { code: code.trim().toUpperCase(), verifier: login.verifier }) as Me;
      box.set(ME, got); box.drop(LOGIN); paused = false; pullNext = true;
      await run(true);
      return true;
    },
    async signOut() {
      const who = me();
      await run();
      box.drop(ME); tell();
      if (who) await call(service, 'POST', '/signout', who.token).catch(() => { /* the token runs out by itself */ });
    },
    async erase() {
      const who = me();
      if (who) await call(service, 'DELETE', '/me', who.token);
      box.drop(ME);
      try { for (const k of Object.keys(localStorage)) if (k.startsWith('saves:')) box.drop(k); } catch { /* fine */ }
      tell();
    },
    /** Swaps to the copy that was not chosen, and keeps this one in its place. */
    async spare(swap = false) {
      const who = me();
      if (!who || setup.merge) return false;
      const remote = await call(service, 'GET', '/saves/' + game, who.token) as Remote;
      if (!swap || !remote.spare) return !!remote.spare;
      const now = plain(shared(open(setup.read()) ?? {})), { rev } = await call(service, 'PUT', '/saves/' + game, who.token, { rev: remote.rev, id: random(9), data: remote.spare, spare: now });
      setup.apply(withOwn(open(remote.spare)!, open(setup.read()) ?? {})); box.set(KNOWN, { who: who.who, rev, base: remote.spare, sent: [] });
      return true;
    },
  };
}
