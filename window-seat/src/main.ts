// Screens and dragging. The rules are in logic.ts, the window itself in board.ts.
import { SIZE, anywhere, fits, newDay, put, refuses, replay, togo, type Game, type Piece } from './logic.ts';
import { COUNT, DAY_MARKS, PER, SPECS, WALLS, build, daily, marks, skyOf } from './windows.ts';
import { ICON, PLANT_ART, arrow, bookArt, bowl, box, curtain, longCat, outside, picture, skyDefs, square, sun, walls } from './art.ts';
import { FULL, HOURS, MANY, NEWS, NOBODY, ONE, ROOMS, clock, goalHow, goalLong, goalText, inside, type News } from './words.ts';
import { RULES, after, dropped, has, isOpen, keep, read, save, saw, total, upNext, wins } from './store.ts';
import { SECOND, STEPS } from './learn.ts';
import { Board, VIEW } from './board.ts';
import { hush, play, wake } from './sound.ts';
import { FEATS } from './feats.ts';
import { seat as merge } from './merge.ts';
import { startFeats } from '../../shared/feats.ts';
import { startReports } from '../../shared/reports.ts';
import { startUpdates } from '../../shared/updates.ts';
import { startSaves } from '../../shared/saves.ts';

const app = document.querySelector<HTMLElement>('#app')!, sheet = document.querySelector<HTMLDialogElement>('#sheet')!;
const $ = <T extends HTMLElement = HTMLElement>(q: string) => document.querySelector<T>(q)!, any = <T>(l: T[]) => l[Math.floor(Math.random() * l.length)];
const stars = (n: number) => `<span class="stars" role="img" aria-label="${n} of 3 stars">${[1, 2, 3].map(i => (i <= n ? ICON.star : ICON.nostar)).join('')}</span>`;
const today = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
const X = `<button class="x" data-do="close" aria-label="Close">${ICON.close}</button>`;

// ---- What is being played ----
type Mode = { kind: 'window'; n: number } | { kind: 'daily'; date: string } | { kind: 'day'; seed: number } | { kind: 'learn'; step: number; then: Mode | null };
let mode: Mode = { kind: 'window', n: 1 }, g: Game | null = null, board: Board | null = null, moves = '', undone = false, pets = 0, best = 0, drop: (() => void) | null = null, later = 0, going = false;
const fresh = (m: Mode) => (m.kind === 'window' ? build(m.n) : m.kind === 'daily' ? daily(m.date) : m.kind === 'learn' ? STEPS[m.step].board() : newDay(m.seed)), idOf = (m: Mode) => (m.kind === 'window' ? String(m.n) : m.kind === 'daily' ? m.date : '');
const title = () => (mode.kind === 'window' ? `${mode.n}. ${SPECS[mode.n - 1].name}` : mode.kind === 'daily' ? 'Today’s window' : mode.kind === 'learn' ? `Lesson, ${mode.step + 1} of ${STEPS.length}` : `Hour ${g!.hour}, ${clock(g!.hour)}`);
function remember() { if (mode.kind === 'learn') return; if (mode.kind === 'day') save.run = g && !g.over && moves ? { seed: mode.seed, moves, v: RULES } : null; else save.at = g && !g.over && !g.won && moves ? { id: idOf(mode), moves, v: RULES } : null; keep(); }

// ---- Home ----
function home() {
  leave(); app.className = 'home';
  const next = upNext(), day = save.days[today()], first = !wins() && !save.best, sky = next ? Math.min(9, 1 + Math.floor((next - 1) / PER)) : 9;
  app.innerHTML = `<a class="all" href="https://clesiemo3.com/games/"><span aria-hidden="true">‹</span> All games</a>
    <header class="hero"><svg class="view" viewBox="-14 -26 508 286" aria-hidden="true"><defs>${skyDefs(sky, 'home')}<clipPath id="hc"><rect width="480" height="246" rx="8"/></clipPath></defs><rect x="-14" y="-14" width="508" height="274" rx="16" fill="#8a5a3c"/><rect x="-8" y="-8" width="496" height="262" rx="10" fill="#b98056"/><g clip-path="url(#hc)"><g transform="translate(0 -230)">${outside(sky, 'home')}</g></g><path d="M240 0V246" stroke="#b98056" stroke-width="9"/>
      <g transform="translate(6 126)"><g class="nap a">${longCat(3, [[0, 1], [1, 1], [2, 1], [2, 0]], '', 'shut')}</g></g><g transform="translate(66 66)"><g class="nap b">${longCat(2, [[0, 1], [0, 0], [1, 0]].map(([x, y]) => [x, y]), '', 'shut')}</g></g><g transform="translate(192 186)"><g class="nap c">${longCat(0, [[0, 0], [1, 0], [2, 0], [3, 0]], '', first ? 'head' : 'shut')}</g></g><g transform="translate(312 126)"><g class="nap a">${longCat(1, [[1, 0], [0, 0]], '', 'shut')}</g></g><g transform="translate(424 186)">${PLANT_ART}</g></svg><h1>Window Seat</h1><p>One sunny window. A great many cats.</p></header>
    ${next ? `<button class="go big" data-do="window" data-id="${next}">${first ? 'Open the first window' : save.at?.id === String(next) ? `Carry on: window ${next}` : `Window ${next}`}<small>${SPECS[next - 1].name}</small></button>` : ''}
    <div class="extras"><button data-do="day"><b>The long day</b><small>${save.run ? 'Carry on where you were' : save.best ? `Endless. Your best: hour ${save.best}` : 'Endless, a little harder every hour'}</small></button>
      <button data-do="daily"><b>Today’s window</b><small>${day ? `Done, with ${day} of 3 stars` : save.at?.id === today() ? 'Carry on where you were' : 'The same for everybody'}</small></button></div>
    ${dropped.note ? '<p class="note">The windows have changed a little since you were here, so the one you left half-way starts afresh. Your stars and your best are all still here.</p>' : ''}
    <nav class="row"><button data-do="how">How to play</button><button data-do="progress">Your progress</button><button class="round" data-do="sound" aria-label="${save.sound ? 'Turn sound off' : 'Turn sound on'}">${save.sound ? ICON.sound : ICON.mute}</button></nav>
    <p class="tally">${ICON.star}<b>${total()}</b> of ${COUNT * 3}</p>
    ${ROOMS.map((room, i) => `<section class="room"><h2>${room}</h2><div class="levels">${Array.from({ length: PER }, (_, k) => { const n = i * PER + k + 1, got = save.stars[n] ?? 0, ok = isOpen(n); return `<button data-do="window" data-id="${n}" class="${got ? 'done' : ''}${n === next ? ' next' : ''}" ${ok ? '' : 'disabled'} aria-label="Window ${n}, ${ok ? SPECS[n - 1].name : 'not open yet'}${got ? `, ${got} of 3 stars` : ''}"><b>${n}</b><i>${got ? '★'.repeat(got) : ok ? '' : ICON.lock}</i></button>`; }).join('')}</div></section>`).join('')}
    <footer>Three windows are open at a time, so you can leave one for later.<br>Your progress is kept on this device. No ads, ever.</footer>`;
  if (dropped.note) { dropped.note = false; keep(); } else saves.changed(); if (location.hash) history.replaceState(null, '', location.pathname + location.search);
}

// ---- Windows on top ----
let shutTo: (() => void) | null = null;
/** The heading gets the focus: a browser would pick the first button, and scroll down to it. */
function open(html: string, kind = '', then: (() => void) | null = null) { drop?.(); sheet.className = kind; sheet.innerHTML = html; shutTo = then; const h = sheet.querySelector('h2'); if (h) { h.tabIndex = -1; h.autofocus = true; } if (!sheet.open) sheet.showModal(); low(); h?.focus({ preventScroll: true }); sheet.scrollTop = 0; }
/** Achievements show on the line below the window, clear of the goal; at the top when a window with buttons is open. */
function low() { const r = document.documentElement.style, at = !sheet.open && g ? document.querySelector('#say') : null; if (at) r.setProperty('--feat-top', `${Math.round(at.getBoundingClientRect().top - 12)}px`); else r.removeProperty('--feat-top'); }
function shut() { const f = shutTo; shutTo = null; if (sheet.open) sheet.close(); low(); f?.(); }
const cloth = `<svg viewBox="-8 -24 76 76" aria-hidden="true"><rect x="0" y="-14" width="60" height="66" fill="#bfe0f5"/>${curtain(0)}</svg>`;
const frame = (list: number[], extra = '') => `<svg viewBox="-14 -14 508 508" aria-hidden="true"><rect x="-14" y="-14" width="508" height="508" rx="16" fill="#b98056"/><rect width="480" height="480" fill="#bfe0f5"/>${extra}${walls(list)}</svg>`, lineAt = (x: number, y: number, w: number, h: number) => `<rect x="${x * 60 + 5}" y="${y * 60 + 5}" width="${w * 60 - 10}" height="${h * 60 - 10}" rx="14" fill="#ffe14d" stroke="#8a4b00" stroke-width="7"/>`;
const small: Record<News, () => string> = { light: () => square(sun()), odd: () => picture([[0, 0], [1, 0], [2, 0], [2, 1], [2, 2]], 0), plants: () => square(PLANT_ART), books: () => square(bookArt(2)), curtain: () => cloth, static: () => picture([[0, 0]], 4, 'static'), deep: () => picture([[0, 0], [1, 0]], 1, 'deep', 'shut'),
  walls: () => frame(WALLS.pillar, lineAt(0, 3, 8, 1)), shape: () => frame(WALLS.arch, lineAt(2, 0, 4, 1)), wake: () => `<svg viewBox="0 0 120 60" aria-hidden="true">${longCat(2, [[0, 0], [1, 0]], '', 'shut')}<g transform="translate(60 0)">${bowl}</g></svg>`, walk: () => `<svg viewBox="-3 -3 66 66" aria-hidden="true">${sun()}${arrow([1, 1])}</svg>`, list: () => `<svg viewBox="0 0 300 120" aria-hidden="true"><g transform="translate(0 30)">${longCat(3, [[0, 0]])}</g><g transform="translate(80 0)">${longCat(1, [[0, 0], [0, 1]])}</g><g transform="translate(170 0)">${longCat(5, [[0, 0], [1, 0], [1, 1]])}</g></svg>` };
/** Something new: one thing, one line, once. */
function news(list: News[]) { const what = list.find(k => !has(k)); if (!what) return; saw(what); keep(); open(`<div class="pic">${small[what]()}</div><h2>${NEWS[what][0]}</h2><p class="lead">${NEWS[what][1]}</p><div class="stack"><button class="go" data-do="close">All right</button></div>`, 'new', () => news(list)); }
function how() {
  const line = (art: string, t: string) => `<li><i>${art}</i><p>${t}</p></li>`, met = (['light', 'odd', 'plants', 'books', 'curtain', 'static', 'deep', 'walls', 'shape', 'wake', 'walk', 'list'] as News[]).filter(k => k === 'light' || has(k));
  open(`${X}<h2>How to play</h2>${g ? '' : '<div class="stack"><button class="go" data-do="learn">Show me, step by step</button></div>'}<ul class="how">${line(picture([[0, 0], [1, 0], [2, 0]], 1), 'Drag cats from the tray into the window. They do not turn round for anybody.')}${line(picture([[0, 0], [1, 0]], 2, '', 'blep'), 'Fill a whole row or column, all 8 squares, and every cat touching it gets up and leaves. Square blocks do not count.')}${met.map(k => line(small[k](), `<b>${NEWS[k][0]}.</b> ${NEWS[k][1]}`)).join('')}</ul><p>A cat in the tray turns pale when there is no place for it. When that goes for all of them, the window is full.</p><p>In the long day, warming all the sun brings the next hour. In a numbered window, fewer cats means more stars.</p>`);
}
function progress() {
  open(`${X}<h2>Your progress</h2><p>${wins()} of ${COUNT} windows, ${total()} stars. ${save.left} cats have got up. ${save.best ? `Longest day: hour ${save.best}, with ${save.bestCats} cats placed.` : ''}</p><div id="feats"></div><div id="saves"><p>Your progress is saved on this device only.</p></div><div id="report"></div><div id="version"></div>`);
  feats.panel($('#feats')); saves.panel($('#saves')); trouble(progress);
}
function trouble(back?: () => void) { reports.panel($('#report'), shut, back); updates.panel($('#version')); }
function menu() {
  if (!g) return; open(`${X}<h2>${title()}</h2><p class="lead">${g.goal ? goalHow(g.goal.what, g.goal.n) : 'Lay cats in the sun and fill each sunny row or column. Then the next hour comes.'}</p><div class="stack"><button class="go" data-do="close">Keep playing</button><button data-do="sound2">${save.sound ? 'Sound is on' : 'Sound is off'}</button><button data-do="how">How to play</button><button data-do="again">${mode.kind === 'day' ? 'Start a new day' : 'Start over'}</button><button data-do="back">Leave<small>Your place is kept</small></button></div><div id="report"></div><div id="version"></div>`); trouble(menu);
}

// ---- Playing ----
function leave() { clearTimeout(later); drop?.(); shutTo = null; if (sheet.open) sheet.close(); board?.close(); board = null; g = null; low(); }
function start(m: Mode, from = '') {
  leave(); if (m.kind !== 'learn' && m.kind !== 'daily' && !has('lesson') && offer(m, from)) return; mode = m; g = fresh(m); moves = replay(g, from); undone = false; pets = 0; best = save.best; reports.note(`start ${m.kind} ${m.kind === 'day' ? m.seed : m.kind === 'learn' ? m.step + 1 : idOf(m)}, ${moves.length / 3} moves`);
  if (g.over || g.won) { g = fresh(m); moves = ''; } // an ended game is not worth coming back to
  if (m.kind === 'learn') return lesson();
  app.className = 'game'; app.innerHTML = `<header id="top"><button class="round" data-do="menu" aria-label="Menu">${ICON.menu}</button><p><b id="name"></b><span id="goal"></span></p><span id="count"></span>${m.kind === 'day' ? '' : `<button class="round" data-do="undo" aria-label="Take the last cat back" id="undo">${ICON.undo}</button>`}</header><div id="view"></div><p id="say" aria-live="polite"></p>${g.list ? '<div id="next"></div>' : ''}<div id="tray">${[0, 1, 2].map(i => `<div class="slot" data-s="${i}"></div>`).join('')}</div>`; app.classList.toggle('listed', !!g.list);
  board = new Board($('#view'), g, m.kind === 'window' ? skyOf(m.n) : 3); board.svg.addEventListener('pointerdown', pet); app.querySelectorAll<HTMLElement>('.slot').forEach((s, i) => { s.onpointerdown = e => lift(e, s, i); }); if (location.hash !== '#play') history.pushState(null, '', '#play');
  low();
  hud(); const list = lessons(); say(m.kind === 'window' && m.n === 1 && !moves ? 'Drag a cat up into the window.' : m.kind === 'day' ? HOURS[Math.min(HOURS.length, g.hour) - 1] : goalHow(g.goal!.what, g.goal!.n) + (g.list ? ` There are ${coming()} cats.` : '')); if (m.kind === 'window' && m.n === 1 && !moves && !wins()) hand(); news(list); remember();
}
// ---- The lesson: see learn.ts ----
/** Before the very first game the lesson simply starts. Somebody who has played already is asked, once. */
function offer(m: Mode, from: string): boolean {
  if (!wins() && !save.best && !save.left) { start({ kind: 'learn', step: 0, then: m }); return true; }
  saw('lesson'); keep(); open(`<div class="pic">${small.light()}</div><h2>A short lesson?</h2><p class="lead">Four small windows: rows, columns, and what to do about the sun.</p><div class="stack"><button class="go" data-do="teach">Show me</button><button data-do="close">No, just play</button></div>`, 'new', () => start(m, from)); asked = m; return true;
}
let asked: Mode | null = null, phase = 0;
const lessonNow = () => { const s = STEPS[(mode as { step: number }).step]; return phase ? { ...s, ...SECOND } : s; };
function lesson() {
  const n = (mode as { step: number }).step; phase = 0;
  app.className = 'game learn'; app.innerHTML = `<header id="top"><p><b id="name">${title()}</b><span id="goal"></span></p><button data-do="skip">Skip</button></header><div id="view"></div><p id="say" aria-live="polite"></p><div id="tray">${[0, 1, 2].map(i => `<div class="slot" data-s="${i}"></div>`).join('')}</div>`;
  board = new Board($('#view'), g!); board.svg.addEventListener('pointerdown', pet); app.querySelectorAll<HTMLElement>('.slot').forEach((s, i) => { s.onpointerdown = e => lift(e, s, i); }); if (location.hash !== '#play') history.pushState(null, '', '#play');
  low(); teach(); reports.note(`lesson ${n + 1}`);
}
function teach(again = false) { const s = lessonNow(); $('#goal').textContent = s.title; say(again ? s.again : s.say); cages(); board!.teach(s.line, s.aim); hand(s.aim); }
/** A cat put down in the lesson. Anywhere else than meant, it goes back to the tray, and the way is shown again. */
function learn(slot: number, x: number, y: number) {
  if (!g || !board || mode.kind !== 'learn') return; const p = g.tray[slot]!, s = STEPS[mode.step]; if (!s.good(g, p, x, y)) { play('back'); return teach(true); }
  const before = new Map(g.cats), rest = g.tray.map((t, i) => (i === slot ? null : t)), did = put(g, slot, x, y); if (!did) return; before.set(did.id, { ...p, x, y, naps: 1 }); g.tray = rest; g.over = false; board.teach([], []); board.show(g); board.poke(did.id, 'plop', 350); play('down');
  if (did.lines.length) { board.react(did, before, ''); play('lines', 1); play('up', did.gone.length); if (did.warmed.length) play('warm'); }
  if (s.board().sun.length && !phase) { phase = 1; g.tray = [null, SECOND.cat, null]; return teach(); }
  const last = mode.step === STEPS.length - 1, then = mode.then; $('#goal').textContent = did.warmed.length ? 'The sun is warm' : did.lines.length ? 'Up they get' : 'Good'; say(s.done);
  if (last) { document.querySelector('[data-do=skip]')?.remove(); saw('lesson'); saw('light'); keep(); play('won'); }
  $('#tray').innerHTML = `<button class="go big" data-do="next">${!last ? 'Next' : !then ? 'Done' : then.kind === 'day' ? 'Start the long day' : then.kind === 'window' ? `Open window ${then.n}` : 'Play'}</button>`;
}
/** What the player should have seen explained before this window or hour. */
const lessons = (): News[] => [...(g!.goal && g!.goal.what !== 'light' ? [] : ['light' as News]), ...(g!.goal?.what === 'wake' ? ['wake' as News] : []), ...later41(), ...inside(g!.rules)];
/** What only windows after 40 have. */
const later41 = (): News[] => { if (mode.kind !== 'window') return []; const m = SPECS[mode.n - 1]; return [...(m.shape ? ['shape' as News] : m.more.walls ? ['walls' as News] : []), ...(m.more.walk ? ['walk' as News] : []), ...(m.more.list ? ['list' as News] : [])]; };
/** Cats still to be put down, when there is a list. */
const coming = () => (g!.list?.length ?? 0) + g!.tray.filter(Boolean).length;
const say = (t: string) => { $('#say').textContent = t; };
/** A finger that shows the way: from the tray to the middle of these squares, or just up into the window. */
function hand(to: number[] = []) { document.querySelector('#hand')?.remove(); const h = document.createElement('div'); h.id = 'hand'; h.setAttribute('aria-hidden', 'true'); h.innerHTML = '<svg viewBox="0 0 40 48"><path d="M14 44Q4 32 4 26Q6 22 12 28V7Q12 2 16 2Q20 2 20 7V20Q34 20 35 28Q36 38 30 45Z" fill="#fffaf0" stroke="#2b2a33" stroke-width="3" stroke-linejoin="round"/></svg>'; $('#tray').append(h);
  if (to.length && board) { const r = board.svg.getBoundingClientRect(), t = $('#tray').getBoundingClientRect(), k = r.width / VIEW.w, mid = (f: (i: number) => number) => to.reduce((a, i) => a + f(i), 0) / to.length * 60 + 30, x0 = t.width / 2 - 14, y0 = t.height * 0.45; h.style.left = `${x0}px`; h.style.top = `${y0}px`; h.style.setProperty('--x', `${Math.round(r.left + (mid(i => i % SIZE) - VIEW.x) * k - t.left - x0 - 14)}px`); h.style.setProperty('--y', `${Math.round(r.top + (mid(i => Math.floor(i / SIZE)) - VIEW.y) * k - t.top - y0)}px`); }
}
function hud() {
  if (!g) return; const what = g.goal?.what ?? 'light', long = !!goalLong[what] && (what === 'light' ? save.warmed < 5 : !has(`did-${what}`)); $('#name').textContent = (long && mode.kind === 'window' ? `Window ${mode.n}, ${togo(g)} to go` : title() + (long ? `, ${togo(g)} to go` : '')); $('#goal').textContent = long ? goalLong[what] : goalText(what, g.goal?.n ?? 0, togo(g));
  $('#count').innerHTML = mode.kind === 'day' ? (best ? `<small>best</small>${best}` : '') : g.list ? `<small>left</small>${coming()}` : `<small>cats</small>${g.puts}`; const u = document.querySelector<HTMLButtonElement>('#undo'); if (u) u.disabled = !moves || undone; cages();
}
function cages() {
  const q = document.querySelector('#next'); if (q) { const l = g!.list!, six = l.slice(0, 6); q.innerHTML = l.length ? `<b>Next</b>${six.map((p, i) => { const [w, h] = box(p.cells), k = Math.min(.2, 38 / h, 40 / w); return `<i${i === 3 ? ' class="gap"' : ''}><svg viewBox="0 0 ${w} ${h}" width="${w * k}" height="${h * k}" aria-hidden="true">${longCat(p.kind, p.cells, p.way)}</svg></i>`; }).join('')}${l.length > 6 ? `<b>+${l.length - 6}</b>` : ''}` : '<b>These are the last ones</b>'; }
  app.querySelectorAll<HTMLElement>('.slot').forEach((s, i) => { const p = g!.tray[i], no = !!p && !g!.won && !anywhere(g!, p); s.classList.toggle('no', no); s.innerHTML = p ? cage(p) + (no ? '<b>no room</b>' : '') : ''; s.setAttribute('aria-label', p ? `A cat of ${p.cells.length}${no ? ', fits nowhere now' : ''}` : 'Empty'); });
}
const cage = (p: Piece) => { const [w, h] = box(p.cells), k = Math.min(0.52, Math.min(innerWidth, 560) * 0.27 / w, Math.max(84, Math.min(innerHeight * 0.19, 168) - 20) / h); return `<svg viewBox="0 0 ${w} ${h}" width="${w * k}" height="${h * k}" aria-hidden="true">${longCat(p.kind, p.cells, p.way)}</svg>`; };

function lift(e: PointerEvent, s: HTMLElement, slot: number) {
  const p = g?.tray[slot]; if (!g || !board || !p || g.over || g.won || drop || sheet.open || e.button) return; e.preventDefault(); wake(); document.querySelector('#hand')?.remove();
  const b = board, r = b.svg.getBoundingClientRect(), k = r.width / VIEW.w, left = r.left - VIEW.x * k, top = r.top - VIEW.y * k, [w, h] = box(p.cells), held = document.createElement('div'), touch = e.pointerType !== 'mouse', at0 = { x: e.clientX, y: e.clientY }; let spot: { x: number; y: number } | null = null, was = '?', why = '', far = false;
  try { s.setPointerCapture(e.pointerId); } catch { /* a test's made-up finger */ }
  held.id = 'held'; held.innerHTML = `<svg viewBox="0 0 ${w} ${h}" width="${w * k}" height="${h * k}">${longCat(p.kind, p.cells, p.way)}</svg>`; document.body.append(held); s.classList.add('out'); play('lift');
  const move = (q: PointerEvent) => {
    if (q.pointerId !== e.pointerId) return; if (Math.hypot(q.clientX - at0.x, q.clientY - at0.y) > 12) far = true;
    // On a touch screen the cat floats above the finger, so that it can be seen.
    const x = q.clientX - w * k / 2, y = q.clientY - (touch ? h * k + 46 : h * k / 2), fx = (x - left) / (60 * k), fy = (y - top) / (60 * k); held.style.transform = `translate(${x}px,${y}px)`;
    // The nearest place that suits, at most two thirds of a square away.
    let near = 0.68; spot = null; for (let gx = Math.floor(fx); gx <= Math.floor(fx) + 1; gx++) for (let gy = Math.floor(fy); gy <= Math.floor(fy) + 1; gy++) { const d = Math.hypot(gx - fx, gy - fy) - (gx === Math.round(fx) && gy === Math.round(fy) ? 0.25 : 0); if (d < near && fits(g!, p, gx, gy)) { near = d; spot = { x: gx, y: gy }; } }
    why = spot ? '' : refuses(g!, p, Math.round(fx), Math.round(fy)); const now = spot ? `${(spot as { x: number }).x},${(spot as { y: number }).y}` : ''; if (now !== was) { was = now; b.aim(p, spot); if (now) play('step'); }
  };
  const end = (keepIt: boolean) => {
    s.onpointermove = s.onpointerup = s.onpointercancel = s.onlostpointercapture = null; drop = null; held.remove(); s.classList.remove('out'); b.aim(null, null); if (keepIt && spot) return lay(slot, spot.x, spot.y);
    if (keepIt && mode.kind === 'learn') { play('back'); return teach(true); }
    if (mode.kind === 'learn') return teach(); if (keepIt) { if (!far) say(anywhere(g!, p) ? 'Hold a cat and drag it up into the window.' : p.way === 'static' ? 'No place for her now: she keeps away from other cats.' : 'This one fits nowhere now. Try another.'); else if (why === 'static') { say('Too close. Triscuit is full of static.'); play('zap'); return; } else if (why === 'wall') say('That is wood. No seat there.'); else if (why === 'full') say('That place is taken.'); play('back'); }
  };
  drop = () => end(false); move(e); s.onpointermove = move; s.onpointerup = q => { if (q.pointerId === e.pointerId) { move(q); end(true); } }; s.onpointercancel = s.onlostpointercapture = q => { if (q.pointerId === e.pointerId) end(false); };
}
function lay(slot: number, x: number, y: number) {
  if (mode.kind === 'learn') return learn(slot, x, y);
  if (!g || !board) return; const p = g.tray[slot]!, places = p.way === 'static' ? spots(p) : 0, before = new Map(g.cats), hour = g.hour, piles = new Map(g.grid.map((v, i) => [i, v])), did = put(g, slot, x, y); if (!did) return;
  before.set(did.id, { ...p, x, y, naps: 1 }); moves += `${slot}${x}${y}`; undone = false; save.left += did.gone.length; save.warmed = Math.min(99, save.warmed + did.warmed.length); reports.note(`cat ${slot}${x}${y}${did.gone.length ? `, ${did.gone.length} up` : ''}`);
  const n = did.lines.length, cross = did.lines.some(l => l[1] - l[0] === 1) && did.lines.some(l => l[1] - l[0] === SIZE);
  board.show(g); board.poke(did.id, 'plop', 350); play('down'); if (n) { board.react(did, before, MANY[Math.min(5, n)]); play('lines', n); play('up', did.gone.length); if (did.warmed.length) play('warm'); if (did.tidied.length) play('tidy'); }
  if (cross) earn('cross'); if (n >= 3) earn('three'); if (did.gone.length >= 9) earn('crowd'); if (did.warmed.length >= 3) earn('warm-three'); if (places === 1) earn('just-there'); if (did.tidied.some(i => piles.get(i) === -2 && g!.grid[i] === 0)) earn('reader'); if (g.puts >= 8 && n && !g.cats.size) earn('empty');
  if (mode.kind === 'day') { if (g.hour > save.best || (g.hour === save.best && g.puts > save.bestCats)) { save.best = g.hour; save.bestCats = g.puts; } if (g.hour >= 5 && hour < 5 && g.puts <= 60) earn('early'); }
  if (did.hours) { play('hour'); const at = g.hour; say(HOURS[Math.min(HOURS.length, at) - 1]); banner(`Hour ${at}`, clock(at)); later = window.setTimeout(() => news(lessons()), 1500); }
  else if (n > 1) say(did.gone.length > 1 ? `${did.gone.length} cats get up.` : 'Very neat.'); else if (did.stirred.length && !did.gone.length) say('Toby turns over. Once more.'); else if (n) say(any(ONE)); else if (mode.kind === 'window' && mode.n === 1 && g.puts < 5) say('Now fill a whole row or column.'); else say(' ');
  hud(); remember(); if (g.won) win(); else if (g.over) lost();
}
const spots = (p: Piece) => { let n = 0; for (let i = 0; i < SIZE * SIZE; i++) if (fits(g!, p, i % SIZE, Math.floor(i / SIZE))) n++; return n; };
function banner(a: string, b: string) { const d = document.createElement('div'); d.id = 'banner'; d.innerHTML = `<b>${a}</b>${b}`; $('#view').append(d); setTimeout(() => d.remove(), 2100); }
function win() {
  if (g!.goal) saw(`did-${g!.goal.what}`); play('won'); const [three, two] = mode.kind === 'window' ? marks(mode.n) : DAY_MARKS, got = g!.puts <= three ? 3 : g!.puts <= two ? 2 : 1, puts = g!.puts, m = mode;
  if (m.kind === 'window') save.stars[m.n] = Math.max(got, save.stars[m.n] ?? 0); else if (m.kind === 'daily') save.days[m.date] = Math.max(got, save.days[m.date] ?? 0); keep();
  const next = m.kind === 'window' ? (m.n < COUNT && isOpen(m.n + 1) ? m.n + 1 : upNext()) : 0, all = m.kind === 'window' && wins() === COUNT;
  later = window.setTimeout(() => open(`<h2>${all ? 'Every window, every cat' : any(['Everybody had a turn', 'A good window', 'Nicely seated', 'Warm all through'])}</h2>${stars(got)}<p class="lead">${puts} cats. ${got === 3 ? 'It cannot be done much neater.' : `Three stars: at most ${three} cats.`}${all ? '<br>That is the whole house. The long day has no end, if you like the light.' : ''}</p><div class="stack">${next ? `<button class="go" data-do="window" data-id="${next}">Window ${next}<small>${SPECS[next - 1].name}</small></button>` : ''}<div class="row"><button data-do="again">Again</button><button data-do="back">Leave</button></div></div>`, 'won', home), 1500);
}
function lost() {
  play('full'); const day = mode.kind === 'day', none = !!g!.list && !g!.tray.some(Boolean), h = g!.hour, puts = g!.puts, up = g!.left, more = h > best;
  later = window.setTimeout(() => open(`<h2>${day ? `A day until ${clock(h)}` : none ? 'The list is done' : 'Full house'}</h2><p class="lead">${none ? `${any(NOBODY)} ${goalText(g!.goal!.what, g!.goal!.n, togo(g!))}.` : any(FULL)}</p>${day ? `<p class="lead"><b>Hour ${h}</b>, ${puts} cats placed, ${up} got up.<br>${more ? 'Your longest day so far.' : `Your best is hour ${save.best}.`}</p>` : ''}<div class="stack">${day || undone ? '' : '<button class="go" data-do="undo">Take the last cat back</button>'}<button class="${day || undone ? 'go' : ''}" data-do="again">${day ? 'A new day' : 'Start over'}</button><button data-do="back">Leave</button></div>`, 'lost', home), 1300);
}
function undo() { if (!moves || undone || mode.kind === 'day') return; clearTimeout(later); const back = moves.slice(0, -3), up = g!.left; g = fresh(mode); moves = replay(g, back); undone = true; save.left = Math.max(0, save.left - (up - g.left)); board!.show(g); say('Back in the tray.'); play('back'); hud(); remember(); }
function pet(e: PointerEvent) { if (!g || !board || sheet.open) return; const r = board.svg.getBoundingClientRect(), k = r.width / VIEW.w, x = Math.floor(((e.clientX - r.left) / k + VIEW.x) / 60), y = Math.floor(((e.clientY - r.top) / k + VIEW.y) / 60), id = x >= 0 && y >= 0 && x < SIZE && y < SIZE ? g.grid[y * SIZE + x] : 0; if (id <= 0) return; wake(); play('purr'); board.mood(id, 'blep', 900); board.poke(id, 'turn', 700); if (++pets >= 5) earn('purr'); }

// ---- Buttons ----
/** The moves of a game left half-way, if this is that game. */
const kept = (m: Mode) => (m.kind === 'day' ? (save.run?.seed === m.seed ? save.run.moves : '') : save.at && save.at.id === idOf(m) ? save.at.moves : '');
function act(what: string, id: string) {
  reports.note(`${what} ${id}`); wake(); play('click');
  switch (what) {
    case 'window': if (isOpen(+id) && +id >= 1 && +id <= COUNT) start({ kind: 'window', n: +id }, save.at?.id === id ? save.at.moves : ''); break;
    case 'daily': { const date = today(); start({ kind: 'daily', date }, save.at?.id === date ? save.at.moves : ''); break; }
    case 'day': if (save.run) start({ kind: 'day', seed: save.run.seed }, save.run.moves); else start({ kind: 'day', seed: Math.floor(Math.random() * 1e9) }); break;
    case 'again': start(mode.kind === 'day' ? { kind: 'day', seed: Math.floor(Math.random() * 1e9) } : mode); break;
    case 'back': shutTo = null; if (sheet.open) sheet.close(); if (location.hash !== '#play') home(); else if (!going) { going = true; history.back(); } break; // two quick taps must not go back twice, out of the game
    case 'learn': start({ kind: 'learn', step: 0, then: null }); break; case 'teach': start({ kind: 'learn', step: 0, then: asked }); break;
    case 'next': if (mode.kind === 'learn') { const { step, then } = mode; if (step + 1 < STEPS.length) start({ kind: 'learn', step: step + 1, then }); else if (then) start(then, kept(then)); else act('back', ''); } break;
    case 'skip': if (mode.kind === 'learn') { const { then } = mode; saw('lesson'); keep(); if (then) start(then, kept(then)); else act('back', ''); } break;
    case 'undo': shutTo = null; if (sheet.open) sheet.close(); low(); undo(); break;
    case 'menu': menu(); break; case 'how': how(); break; case 'progress': progress(); break; case 'close': shut(); break;
    case 'sound': case 'sound2': save.sound = !save.sound; keep(); if (what === 'sound') home(); else menu(); wake(); play('click'); break;
  }
}
document.addEventListener('click', e => { const b = (e.target as Element).closest?.<HTMLElement>('[data-do]'); if (b && !(b as HTMLButtonElement).disabled) act(b.dataset.do!, b.dataset.id ?? ''); });
sheet.addEventListener('cancel', e => { e.preventDefault(); if (!g?.over && !g?.won) shut(); });
addEventListener('popstate', () => { going = false; if (g && location.hash !== '#play') home(); });
addEventListener('blur', () => drop?.()); document.addEventListener('visibilitychange', () => { if (document.hidden) { drop?.(); hush(); } });
document.addEventListener('touchmove', e => { if (g && !sheet.open) e.preventDefault(); }, { passive: false });
document.addEventListener('contextmenu', e => { if (g) e.preventDefault(); });

const updates = startUpdates(import.meta.env.VITE_BUILD);
const reports = startReports({ game: 'window-seat', version: import.meta.env.VITE_BUILD, read: () => JSON.stringify(save), apply: text => { Object.assign(save, read(text)); keep(); home(); } });
const feats = startFeats(FEATS, () => save, keep);
function earn(id: string) { setTimeout(() => feats.earn(id), 60); }
// Optional sign-in. Before the address is tidied, because coming back from Google uses it too.
const saves = startSaves({
  game: 'window-seat', merge, own: ['sound'], started: s => Object.keys(s.stars ?? {}).length > 0 || s.best > 0, read: () => JSON.stringify(save), busy: () => !!g || (sheet.open && !document.querySelector('#saves')),
  apply: text => { const here = sheet.open; Object.assign(save, read(text)); keep(); if (app.className === 'home') { home(); if (here) progress(); } },
});
after.keep = () => { saves.changed(); setTimeout(() => feats.check(), 60); }; // later, so that the message lies above a window opening now
if (location.hash) history.replaceState(null, '', location.pathname + location.search);
home(); feats.check();

if (import.meta.env.DEV) (window as unknown as { qa: unknown }).qa = {
  learn: (step = 0) => start({ kind: 'learn', step, then: null }), save, home, how, menu, progress, lay, game: () => g, board: () => board, seen: () => { for (const k of ['lesson', ...Object.keys(NEWS)]) saw(k); },
  go: (n: number) => { for (const k of ['lesson', ...Object.keys(NEWS)]) saw(k); start({ kind: 'window', n }); }, day: (seed = 1, m = '') => { for (const k of ['lesson', ...Object.keys(NEWS)]) saw(k); start({ kind: 'day', seed }, m); }, daily: () => act('daily', ''),
  unlock: (n = COUNT) => { for (let i = 1; i <= n; i++) save.stars[i] = 1 + i % 3; home(); }, bot: async (n = 20, skill = 'careful') => { const { choose, rng } = await import('../test/bot.ts'), r = rng(5); while (g && n-- > 0 && !g.over && !g.won) { const [s, x, y] = choose(g, skill as 'careful', r); lay(s, x, y); } },
};
