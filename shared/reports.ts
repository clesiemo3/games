// "Report a problem": a form for the game's settings, and a short record of what happened, so a bug can be looked into.
// Nothing is sent until the player presses Send, and they can read all of it first. If anything here fails, the game carries on.
// In a game: `const reports = startReports({ ... })`, `reports.note('level 3')` as things happen, `reports.panel(element)` in its settings.
import { call, find, random } from './sync.ts';
import { cost, newest, update } from './updates.ts';

const LIVE = true; // true shows the button to everyone. If off, opening a game once with ?try-reports shows it in that browser only
const SERVICE = find(globalThis.location, LIVE, 'try-reports');
const LAPTOP = globalThis.location?.hostname === 'localhost';
export const MOST = 120, LONGEST = 300; // notes kept, and letters in one. The service refuses more

type Box = Pick<Storage, 'getItem' | 'setItem'>;
type Session = { id: string; live: boolean; log: string[] };
/** The record, kept as the game goes along because a phone that runs out of memory closes the page without a word. `live` is true
 *  while the game is on screen, so a session that is still live when the next one starts did not end as it should. */
export function recorder(game: string, box: Box, now = () => performance.now()) {
  const KEY = 'reports:' + game, start = now(), me: Session = { id: random(6), live: true, log: [] };
  let before: Session | null = null, timer: ReturnType<typeof setTimeout> | undefined;
  try {
    const old = JSON.parse(box.getItem(KEY) ?? 'null');
    if (Array.isArray(old?.log)) before = { id: String(old.id), live: old.live === true, log: old.log.filter((x: unknown) => typeof x === 'string').slice(-MOST) };
  } catch { /* damaged or switched off */ }
  function write() { clearTimeout(timer); timer = undefined; try { box.setItem(KEY, JSON.stringify(me)); } catch { /* full or switched off */ } }
  write();
  return {
    me, before,
    note(what: string, atOnce = false) {
      // A sign-in code must never end up in a report.
      me.log.push(`${((now() - start) / 1000).toFixed(1)} ${what.replace(/signin=\w*/g, 'signin')}`.slice(0, LONGEST));
      if (me.log.length > MOST) me.log.shift();
      if (atOnce) write(); else timer ??= setTimeout(write, 1000);
    },
    live(on: boolean) { me.live = on; write(); },
  };
}

export type Report = { game: string; version: string; newest: string | null; text: string; crashed: boolean; page: string; device: string; save: string | null; log: string[]; last: string[] };
export type Setup = {
  game: string; // its folder name, which the service must know
  version?: string; // import.meta.env.VITE_BUILD, set by scripts/build.sh
  read: () => string; // the whole save as text
  apply: (text: string) => void; // replaces the save. Only used on a laptop, to open a player's report
};

const css = `.report,.report-bar{font:17px/1.4 system-ui,sans-serif;color:#1f1f1f;background:#fff;text-align:left;box-sizing:border-box}
.report{margin:auto;height:fit-content;max-height:calc(100dvh - 24px);overflow:auto;border:0;border-radius:20px;padding:22px;width:min(92vw,420px)}.report::backdrop{background:#000a}
.report h2{margin:0 0 10px;font-size:1.25em}.report h2:focus{outline:none}.report p{margin:0 0 10px;font-size:.9em}
.report textarea{display:block;width:100%;box-sizing:border-box;min-height:110px;padding:10px;font:inherit;color:inherit;background:#fff;border:1px solid #747775;border-radius:12px;resize:vertical;user-select:text;-webkit-user-select:text}
.report label{display:flex;gap:12px;align-items:center;min-height:44px;padding:8px 0;font-size:.95em}.report input{width:22px;height:22px;flex:none;margin:0}
.report summary{padding:11px 0;font-size:.9em;cursor:pointer}.report pre{margin:0 0 10px;max-height:200px;overflow:auto;padding:10px;background:#f1f1f1;border-radius:10px;font-size:12px;white-space:pre-wrap;overflow-wrap:anywhere}
.report button,.report-bar button,.report-open{font:inherit;color:inherit;min-height:44px;padding:8px 14px;border:1px solid currentColor;border-radius:12px;background:none;box-shadow:none;cursor:pointer;touch-action:manipulation}
.report button{display:block;width:100%;margin:8px 0 0}.report button.go{background:#1f1f1f;color:#fff}.report button:disabled{opacity:.4}.report button[hidden]{display:none}.report [role=status] button{margin-bottom:14px}
.report .copy{display:flex;align-items:center;justify-content:center;gap:16px;margin:4px 0 14px}.report .copy button{width:auto;min-width:92px;margin:0}
.report b.code{font-size:1.7em;letter-spacing:.12em;user-select:all;-webkit-user-select:all}
.report-bar{padding:calc(env(safe-area-inset-top) + 10px) 16px 10px}.report-bar p{margin:0 0 8px}.report-bar button{margin:0 8px 0 0}.report-bar.over{position:fixed;inset:auto 0 0;z-index:99}.report-open{margin-top:12px}`;

const el = <K extends keyof HTMLElementTagNameMap>(tag: K, text = '', name = '') => { const e = document.createElement(tag); e.textContent = text; e.className = name; return e; };
/** Games listen for taps and keys everywhere. None of that belongs in here. */
const apart = (e: HTMLElement) => { for (const t of ['click', 'keydown', 'keyup', 'contextmenu', 'selectstart', 'dblclick', 'pointerdown', 'touchmove']) e.addEventListener(t, x => x.stopPropagation()); };

// Back closes our window and nothing else: the game must not hear it, and gets its place in the history again.
// Listens from the moment this file loads, because whoever listens first hears it first, and games start listening later.
let here: [unknown, string] = [null, ''];
function up(d: HTMLDialogElement) { apart(d); document.body.append(d); here = [history.state, location.href]; d.showModal(); }
globalThis.window?.addEventListener('popstate', e => {
  const d = document.querySelector<HTMLDialogElement>('dialog.report'); if (!d) return;
  e.stopImmediatePropagation(); try { history.pushState(here[0], '', here[1]); } catch { /* fine */ } d.close();
}, true);

export function startReports(setup: Setup) {
  if (!SERVICE) return { open: false, note(_what: string) {}, panel(_at: HTMLElement, _shut?: () => void, _back?: () => void) {} };
  const { game } = setup;
  let store: Box = { getItem: () => null, setItem() {} };
  try { store = localStorage; } catch { /* switched off */ }
  const rec = recorder(game, store);
  let text = ''; // what was typed, in case the window is closed by accident
  const TYPED = 'reports:typed:' + game; // and while the game updates
  try { text = sessionStorage.getItem(TYPED) ?? ''; sessionStorage.removeItem(TYPED); } catch { /* switched off */ }
  let latest: string | null = null; // the version that was out when the form was opened. Null: could not tell
  const old = () => !!setup.version && !!latest && latest !== setup.version;
  const style = el('style', css); document.head.append(style);

  addEventListener('error', e => rec.note(`ERROR ${e.message} ${String(e.error?.stack ?? '').split('\n').slice(0, 3).join(' | ')}`, true));
  addEventListener('unhandledrejection', e => rec.note(`ERROR promise: ${e.reason?.message ?? e.reason} ${String(e.reason?.stack ?? '').split('\n').slice(0, 3).join(' | ')}`, true));
  addEventListener('pagehide', () => rec.live(false));
  addEventListener('pageshow', () => rec.live(!document.hidden));
  document.addEventListener('visibilitychange', () => rec.live(!document.hidden));
  rec.live(!document.hidden);

  function build(all: boolean, crashed: boolean): Report {
    let save: string | null = null;
    if (all) try { save = setup.read(); } catch (e) { rec.note(`ERROR reading the save: ${e}`); }
    const page = /^#signin/.test(location.hash) ? '' : location.hash.slice(0, 200), alone = matchMedia('(display-mode: standalone)').matches || (navigator as { standalone?: boolean }).standalone;
    return {
      game, version: setup.version ?? 'laptop', newest: latest, text: text.trim(), crashed, page: all ? page : '',
      device: `${innerWidth}x${innerHeight} at ${devicePixelRatio}x${alone ? ', home screen icon' : ''}, ${navigator.userAgent}`.slice(0, 500),
      save, log: all ? rec.me.log : [], last: all ? rec.before?.log ?? [] : [],
    };
  }

  function form(crashed = false, back = () => {}) {
    const d = el('dialog', '', 'report'), h = el('h2', 'Report a problem'), ask = el('p', 'What went wrong, and what were you doing just before?'), box = el('textarea');
    const label = el('label'), tick = el('input'), more = el('details'), pre = el('pre'), small = el('p', 'Please leave out names and contact details. Reports are deleted after 90 days.');
    const problem = el('p'), go = el('button', 'Send', 'go'), share = el('button', 'Share the report instead'), close = el('button', 'Cancel');
    h.tabIndex = -1; h.autofocus = true; // else the keyboard opens at once and hides half the form
    ask.id = 'report-ask'; box.setAttribute('aria-labelledby', ask.id); box.maxLength = 2000; box.value = text;
    tick.type = 'checkbox'; tick.checked = true; label.append(tick, 'Include my game progress and recent activity');
    more.append(el('summary', 'See what’s sent'), pre); problem.setAttribute('role', 'alert'); share.hidden = true;
    const report = () => build(tick.checked, crashed);
    const newer = el('div'), offer = (words: string) => {
      const b = el('button', 'Update now');
      b.onclick = () => { b.disabled = true; b.textContent = 'Updating…'; try { sessionStorage.setItem(TYPED, text); } catch { /* fine */ } void update(); };
      newer.replaceChildren(el('p', words + cost()), b);
    };
    newer.setAttribute('role', 'status');
    const checked = setup.version ? newest().then(v => { latest = v; if (old()) offer('A newer version of the game is out, and it may fix this. You can send your report first.'); refresh(); }) : null;
    const refresh = () => {
      text = box.value; go.disabled = !text.trim() && !crashed;
      if (more.open) { const r = report(); pre.textContent = JSON.stringify({ ...r, save: r.save && JSON.parse(r.save) }, null, 1); }
    };
    box.oninput = tick.onchange = more.ontoggle = refresh; refresh();
    go.onclick = async () => {
      if (go.disabled) return;
      go.disabled = true; go.textContent = 'Sending…'; problem.textContent = '';
      try {
        await checked;
        const { code } = await call(SERVICE, 'POST', '/reports', undefined, report()) as { code: string };
        text = '';
        const done = el('button', 'Done', 'go'); done.onclick = () => d.close();
        const word = el('b', code, 'code'), copy = el('button', 'Copy'), row = el('div', '', 'copy'); copy.setAttribute('aria-label', 'Copy code'); row.append(word, copy);
        copy.onclick = async () => {
          let ok = true;
          try { await navigator.clipboard.writeText(code); } catch { getSelection()?.selectAllChildren(word); ok = document.execCommand('copy'); } // if both fail, the code is at least selected
          copy.textContent = ok ? 'Copied' : 'Selected'; copy.setAttribute('aria-label', ok ? 'Code copied' : 'Code selected');
        };
        d.replaceChildren(el('h2', 'Thank you'), el('p', 'Your report was sent. If you know who made this game, tell them this code:'), row, ...(old() ? [newer] : []), done);
        if (old()) offer('A newer version of the game is out, and it may fix this.');
        done.focus();
      } catch { problem.textContent = 'The report could not be sent. Try again, or share it with whoever told you about this game.'; share.hidden = false; go.textContent = 'Try again'; go.disabled = false; }
    };
    share.onclick = async () => {
      const file = new File([JSON.stringify(report(), null, 1)], `${game}-report.txt`, { type: 'text/plain' });
      if (navigator.canShare?.({ files: [file] })) try { return await navigator.share({ files: [file] }); } catch (e) { if ((e as Error).name === 'AbortError') return; }
      const a = el('a'); a.href = URL.createObjectURL(file); a.download = file.name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 10_000);
    };
    close.onclick = () => d.close(); d.onclose = () => { d.remove(); back(); };
    d.append(h, newer, ask, box, label, more, small, problem, go, share, close); up(d); d.scrollTop = 0;
  }

  /** A small window. A strip on the page would be missed: a page comes back scrolled to where it was. */
  function ask(words: string, answers: [string, () => void][]) {
    const d = el('dialog', '', 'report'), h = el('h2', words); h.tabIndex = -1; h.autofocus = true; d.append(h);
    for (const [name, act] of answers) { const x = el('button', name); x.onclick = () => { d.close(); act(); }; d.append(x); }
    d.onclose = () => d.remove(); up(d);
  }
  /** A strip above the game, which moves down to make room if it can. */
  function bar(words: string, answers: [string, () => void][]) {
    const full = getComputedStyle(document.body).overflowY === 'hidden'; // the game fills the screen and cannot move down
    const b = el('div', '', full ? 'report-bar over' : 'report-bar'); b.setAttribute('role', 'status'); b.append(el('p', words));
    for (const [name, act] of answers) { const x = el('button', name); x.onclick = () => { b.remove(); act(); }; b.append(x); }
    apart(b); document.body.prepend(b); scrollTo(0, 0);
  }
  void (async () => {
    // Another tab with the same game also looks unfinished, but it still holds its lock.
    const lock = (id: string) => 'reports:' + id;
    const held: (string | undefined)[] = await navigator.locks?.query().then(l => (l.held ?? []).map(x => x.name)).catch(() => []) ?? [];
    void navigator.locks?.request(lock(rec.me.id), () => new Promise(() => {})).catch(() => {});
    if (rec.before?.live && !held.includes(lock(rec.before.id))) ask('The game closed by itself last time. Sorry about that!', [['Report it', () => form(true)], ['No, thanks', () => {}]]);
    if (LAPTOP) await visit();
  })();

  /** On a laptop only: `npm run reports -- CODE open` in save-sync hands over a player's report, and this shows their game. */
  async function visit() {
    const MINE = 'reports:mine:' + game;
    if (location.search.includes('open-report')) try {
      const r = await (await fetch('http://localhost:8792/')).json() as Report;
      if (r.game !== game) return;
      if (r.save) { if (!localStorage.getItem(MINE)) localStorage.setItem(MINE, setup.read()); setup.apply(r.save); }
      history.replaceState(null, '', location.pathname); location.hash = r.page;
    } catch (e) { return console.warn('No report to open:', e); }
    if (localStorage.getItem(MINE)) bar('This is the game from a player’s report.', [['Put my own back', () => { setup.apply(localStorage.getItem(MINE)!); localStorage.removeItem(MINE); }]]);
  }

  return {
    /** True while the form is on screen. A game with a clock must stand still. */
    get open() { return !!document.querySelector('dialog.report'); },
    note: (what: string) => rec.note(what),
    /** Puts the button at `at`. `shut` closes the window it is in, and `back` runs once the form is gone, such as to open the pause window again. */
    panel(at: HTMLElement, shut = () => at.closest('dialog')?.close(), back?: () => void) { const b = el('button', 'Report a problem', 'report-open'); b.type = 'button'; at.style.textAlign = 'start'; b.onclick = e => { e.stopPropagation(); shut(); form(false, back); }; at.replaceChildren(b); },
  };
}
