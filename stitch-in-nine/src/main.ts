// Screens and buttons. The puzzle on screen is board.ts, stitches and samplers are draw.ts, rules are logic.ts.
import { BOOK, COUNT, IDS, get, level, numberOf, sheetOf, tough, type Puzzle } from './book.ts';
import { Board } from './board.ts';
import { daily, isDay } from './daily.ts';
import { THREADS, canvasOf, framed, letters, piece, plan, stitch } from './draw.ts';
import { nudge, runsOf } from './logic.ts';
import { OPENS, after, cellsIn, has, inSheet, isOpen, keep, next, read, save, saw, total } from './store.ts';
import { hush, play, wake } from './sound.ts';
import { CHEERS, DONE, LAST, LESSON } from './words.ts';
import { FEATS } from './feats.ts';
import { stitch as merge } from './merge.ts';
import { startFeats } from '../../shared/feats.ts';
import { startReports } from '../../shared/reports.ts';
import { startUpdates } from '../../shared/updates.ts';
import { startSaves } from '../../shared/saves.ts';

const app = document.querySelector<HTMLElement>('#app')!, sheet = document.querySelector<HTMLDialogElement>('#sheet')!;
const $ = <T extends HTMLElement = HTMLElement>(q: string) => document.querySelector<T>(q)!;
const dpr = () => Math.min(3, devicePixelRatio || 1);
const icon = (d: string) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
const ICON = { back: icon('<path d="M15 5l-7 7 7 7"/>'), menu: icon('<path d="M4 7h16M4 12h16M4 17h16"/>'), close: icon('<path d="M6 6l12 12M18 6L6 18"/>'), cross: icon('<path stroke-width="4.500" d="M6 6l12 12M18 6L6 18"/>'), dot: icon('<circle cx="12" cy="12" r="2.500" fill="currentColor"/><rect x="4" y="4" width="16" height="16" rx="3" stroke-width="2"/>'), undo: icon('<path d="M8 5L4 9l4 4M4 9h10a5 5 0 010 10h-4"/>'), check: icon('<path d="M5 13l4 4L19 7"/>'), look: icon('<path d="M2 12s4-6 10-6 10 6 10 6-4 6-10 6S2 12 2 12z"/><circle cx="12" cy="12" r="2.500"/>'), zoom: icon('<circle cx="11" cy="11" r="6"/><path d="M16 16l5 5M8.500 11h5M11 8.500v5"/>'), less: icon('<circle cx="11" cy="11" r="6"/><path d="M16 16l5 5M8.500 11h5"/>') };
const X = `<button class="x" data-do="close" aria-label="Close">${ICON.close}</button>`;
const dayOf = (back = 0) => { const d = new Date(); d.setDate(d.getDate() - back); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
const dayName = (day: string) => new Date(day + 'T12:00:00').toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long' });
const isDone = (id: string) => (id.startsWith('day-') ? !!save.days[id.slice(4)] : !!save.done[id]), partOf = (id: string) => (save.parts[id] ? cellsIn(save.parts[id]) : null);
const find = (id: string): Puzzle | null => (id.startsWith('day-') ? (isDay(id.slice(4)) ? daily(id.slice(4)) : null) : get(id));

// ---- Where we are. The Back button of the phone walks the same way as ours. ----
type View = { at: 'home' } | { at: 'sampler'; id: string } | { at: 'play'; id: string };
let view: View = { at: 'home' }, deep = 0;
function go(v: View, how: 'push' | 'swap' = 'push') { if (how === 'push') { deep++; history.pushState(v, ''); } else history.replaceState(v, ''); show(v); }
function back() { if (deep > 0) history.back(); else show({ at: 'home' }); }
addEventListener('popstate', e => { deep = Math.max(0, deep - 1); shutTo = null; if (sheet.open) sheet.close(); show(e.state?.at ? e.state : { at: 'home' }); });
function show(v: View) {
  board?.stop(); board = null; pic = null; view = v; app.className = v.at; saves.changed();
  if (v.at === 'home') home(); else if (v.at === 'sampler') sampler(v.id); else if (!start(v.id)) { view = { at: 'home' }; app.className = 'home'; home(); }
  if (v.at !== 'play') scrollTo(0, 0);
}

// ---- First screen: the wall ----
function banner() {
  const lines = ['A stitch', 'in nine'].map(letters), W = Math.max(...lines.map(l => l.w)) + 10, H = 20, across = Math.min(360, innerWidth - 28), u = across / W, { c, g } = canvasOf(across, H * u, dpr(), 'cloth');
  g.fillStyle = '#f1e6cf'; g.fillRect(0, 0, across, H * u); g.fillStyle = '#d9caaa'; for (let y = 1; y < H; y++) for (let x = 1; x < W; x++) g.fillRect(x * u - 0.7, y * u - 0.7, 1.4, 1.4);
  const put = (x: number, y: number, col: string) => stitch(g, col, x * u, y * u, u, dpr());
  lines.forEach((l, n) => l.at.forEach(([x, y]) => put(x + Math.floor((W - l.w) / 2), y + 4 + n * 7, n ? '#2f7a77' : '#b9393f')));
  for (let x = 1; x < W - 1; x++) for (const y of [1, H - 2]) if (x % 4 !== 3) put(x, y, x % 4 === 1 ? '#e0a52f' : '#33437c'); for (let y = 2; y < H - 2; y++) for (const x of [1, W - 2]) if (y % 4 !== 3) put(x, y, y % 4 === 1 ? '#e0a52f' : '#33437c');
  return c;
}
function home() {
  const open = Object.keys(save.parts).includes(save.last) && !isDone(save.last) ? save.last : next(), all = total(), today = dayOf();
  app.innerHTML = `<a class="all" href="https://clesiemo3.com/games/"><span aria-hidden="true">‹</span> All games</a><header><h1 aria-label="A Stitch in Nine"></h1><p>Follow the numbers, and a picture turns up in the cloth.</p></header>
    ${open ? `<button class="go big" data-do="play" data-id="${open}">${save.parts[open] ? 'Carry on' : all ? 'Next picture' : 'Start here'}<small>${open.startsWith('day-') ? 'A daily square' : `Picture ${numberOf(open)}, ${sheetOf(open)!.name}`}</small></button>` : `<button class="go big" data-do="last">The wall is full<small>All ${COUNT} pictures</small></button>`}
    ${all ? `<div class="row"><button class="grow" data-do="play" data-id="day-${today}">Today’s square<small>${save.days[today] ? 'Finished' : save.parts['day-' + today] ? 'Started' : dayName(today)}</small></button><button data-do="days">Last days</button></div>` : ''}
    <h2>The wall<span>${all} of ${COUNT}</span></h2><div class="wall">${BOOK.map((s, n) => { const o = isOpen(n); return `<button data-do="sampler" data-id="${s.id}" ${o ? '' : 'disabled'}><i class="pin"></i><i class="hang" data-s="${n}"></i><b>${s.name}</b><small>${o ? `${inSheet(n)} of ${s.ids.length}` : `After ${OPENS} of “${BOOK[n - 1].name}”`}</small></button>`; }).join('')}</div>
    <div class="row foot"><button data-do="progress">Your progress</button><button data-do="settings">Settings</button><button data-do="how">How to</button></div>`;
  $('h1').append(banner());
  // The small samplers are drawn one at a time, so that the page is there at once.
  const todo = [...document.querySelectorAll<HTMLElement>('.hang')]; const one = () => { const e = todo.shift(); if (!e?.isConnected) return; const n = Number(e.dataset.s); if (isOpen(n)) e.append(piece(BOOK[n], e.clientWidth, dpr(), isDone, partOf)); else e.classList.add('rolled'); requestAnimationFrame(one); }; one();
}

// ---- One sampler, hanging ----
function sampler(id: string) {
  const s = BOOK.find(b => b.id === id); if (!s) return home(); const n = s.ids.filter(isDone).length, p = plan(s), across = Math.min(innerWidth - 46, 520, (innerHeight * 1.5) * p.w / p.h), u = across / p.w;
  app.innerHTML = `<div class="top"><button class="round" data-do="back" aria-label="Back">${ICON.back}</button><p><b>${s.name}</b><span>${n === s.ids.length ? DONE[id] : s.line}</span></p></div><div class="dowel" style="width:${across + 22}px"></div><div class="whole" style="width:${across}px"></div>
    <p class="note">${n === s.ids.length ? 'Tap a picture to see it up close.' : `${n} of ${s.ids.length} stitched. Tap any patch, in any order. More needles, more thinking.`}</p>`;
  const w = $('.whole'); w.append(piece(s, across, dpr(), isDone, partOf));
  for (const b of p.boxes) {
    const e = document.createElement('button'), d = isDone(b.id), q = get(b.id)!; e.dataset.do = d ? 'view' : 'play'; e.dataset.id = b.id; e.className = d ? 'done' : save.parts[b.id] ? 'part' : ''; e.style.cssText = `left:${(b.x - 0.4) * u}px;top:${(b.y - 0.9) * u}px;width:${(b.w + 0.8) * u}px;height:${(b.h + 1.8) * u}px`;
    if (d) e.setAttribute('aria-label', q.name); else e.innerHTML = `<b>${numberOf(b.id)}</b><small>${q.w} × ${q.h}</small><i aria-label="Difficulty ${level(b.id)} of 5">${'<u></u>'.repeat(level(b.id))}</i>${tough(b.id) ? '<em>Tough</em>' : ''}`;
    w.append(e);
  }
}
let pets = 0;
function look(id: string) {
  const p = find(id); if (!p) return; const day = id.startsWith('day-'); pets = 0;
  open(`${X}<p class="kicker">${day ? dayName(id.slice(4)) : `Picture ${numberOf(id)}`}</p><h2>${p.name}</h2><div id="pic"></div><p class="lead">${(day ? save.days[id.slice(4)] : save.done[id]) === 2 ? 'Finished without Check or Show me.' : ''}</p><div class="row end"><button data-do="over" data-id="${id}">Stitch it again</button><button class="go" data-do="close">Lovely</button></div>`);
  const c = framed(p, Math.min(290, innerWidth - 104, innerHeight - 350), dpr()); $('#pic').append(c);
  c.onclick = () => { c.classList.remove('nod'); void c.offsetWidth; c.classList.add('nod'); play('click'); if (sheetOf(id)?.id === 'cats' && ++pets === 5) { play('purr'); if (id === 'midna') earn('petted'); } };
}

// ---- Stitching ----
let board: Board | null = null, pic: Puzzle | null = null, used = { h: false, u: false, m: false }, lesson = -1, again = false, asked = -1;
const code = () => (used.h ? 'h' : '') + (used.u ? 'u' : '') + (used.m ? 'm' : '') + board!.g.join('');
const say = (t: string) => { const e = document.querySelector('#say'); if (e) e.innerHTML = t && `<p>${t}</p>`; };
const title = (id: string) => (id.startsWith('day-') ? dayName(id.slice(4)) : `Picture ${numberOf(id)}`);
function start(id: string): boolean {
  const p = find(id); if (!p) return false; pic = p; const s = sheetOf(id), part = save.parts[id] ?? '', head = part.replace(/[012]/g, ''); used = { h: head.includes('h'), u: head.includes('u'), m: head.includes('m') }; again = false; asked = -1; reports.note(`picture ${id}`);
  app.innerHTML = `<div class="top"><button class="round" data-do="back" aria-label="Back">${ICON.back}</button><p><b>${title(id)}</b><span>${s?.name ?? 'Daily square'}, ${p.w} × ${p.h}</span></p><button class="round" data-do="menu" aria-label="Menu">${ICON.menu}</button></div><div id="say" aria-live="polite"></div><div id="stage"><canvas aria-label="The picture. Arrow keys move, Space stitches, X marks empty."></canvas></div>
    <div id="tools"><div class="row two"><button data-do="t1" id="t1">${ICON.cross}Stitch</button><button data-do="t2" id="t2">${ICON.dot}Mark empty</button></div><div class="row four"><button data-do="undo" id="undo">${ICON.undo}Undo</button><button data-do="check">${ICON.check}Check</button><button data-do="show">${ICON.look}Show me</button><button data-do="zoom" id="zoom">${ICON.zoom}<span>Closer</span></button></div></div>`;
  board = new Board($<HTMLCanvasElement>('#stage canvas'), p, s ? THREADS[s.id] : '#33437c', partOf(id), { change, feel: (w, n) => { play(w, n); if (w === 'hold') navigator.vibrate?.(8); }, view: tools });
  board.auto = save.auto; board.above = save.above; if (save.auto && lesson < 0 && !part) board.fill();
  lesson = id === 'heart' && !isDone('heart') && !part ? 0 : -1; if (lesson >= 0) teach(); else say(part ? 'Just as you left it.' : tough(id) ? 'A really tough one. Take your time: Show me is there if you want it.' : p.w > 9 && !has('zoom') ? 'Tap or drag along a line. Two fingers bring the cloth closer.' : has('drag') ? '' : 'Tap a square, or drag along a line.');
  if (board.side < 20 && !has('whole')) board.zoom(23 / board.side); // small squares open closer, until the player asks for the whole cloth
  tools(); return true;
}
function tools() {
  if (!board || board.won >= 0) return; $('#t1').classList.toggle('on', board.tool === 1); $('#t2').classList.toggle('on', board.tool === 2); $('#t1').setAttribute('aria-pressed', `${board.tool === 1}`); $('#t2').setAttribute('aria-pressed', `${board.tool === 2}`);
  $<HTMLButtonElement>('#undo').disabled = !board.past.length || lesson >= 0; const z = $<HTMLButtonElement>('#zoom'); z.disabled = board.closest < 1.15; const near = board.z > 1.02; if (z.dataset.near !== `${near}`) { z.dataset.near = `${near}`; z.innerHTML = `${near ? ICON.less : ICON.zoom}<span>${near ? 'Whole' : 'Closer'}</span>`; }
  $('#tools').classList.toggle('lesson', lesson >= 0);
}
function teach() {
  if (!board) return; const l = LESSON[lesson]; if (!l) { lesson = -1; board.only = null; board.pulse = []; board.hint = -1; return; }
  board.tool = l.tool; board.only = new Set(l.cells); board.pulse = l.cells; board.hint = l.line; say(`${l.say} <button class="link" data-do="skip">I know this</button>`); tools(); board.redraw();
}
function change(s: { cells: number[]; from: number; to: number }, lines: number[]) {
  if (!board || !pic) return; const id = pic.id; if (s.from) used.u = true; if (board.g.includes(2)) used.m = true; if (s.to === 1) save.stitches += s.cells.length; if (s.to === 1 && s.cells.length >= 13) earn('long-thread');
  if (lines.length) play('line'); asked = -1; save.last = id; reports.note(`${s.cells[0]}+${s.cells.length}=${s.to}`);
  if (board.solved) return finish();
  save.parts[id] = code(); keep();
  if (lesson >= 0) { const l = LESSON[lesson]; if (l.cells.every(i => board!.g[i] === l.tool)) { lesson++; teach(); } else { board.hint = l.line; } return; }
  say(''); if (!has('drag') && total() > 1) { saw('drag'); keep(); } tools();
}
function finish() {
  if (!board || !pic) return; const p = pic, id = p.id, day = id.startsWith('day-'), s = sheetOf(id), before = total(), full = s ? s.ids.every(isDone) : true; lesson = -1; board.only = null;
  const how = used.h ? 1 : 2, map = day ? save.days : save.done, key = day ? id.slice(4) : id; again = !!map[key]; map[key] = Math.max(map[key] ?? 0, how); delete save.parts[id];
  if (!used.u && p.w >= 12) earn('no-unpick'); if (!used.m && !board.g.includes(2) && p.w >= 10 && p.h >= 10) earn('bare');
  board.finish(); play('done'); keep(); reports.note(`finished ${id}`);
  const whole = !!s && !full && s.ids.every(isDone), all = before < COUNT && total() === COUNT, n = next();
  const opened = s ? BOOK.findIndex((b, i) => i > 0 && BOOK[i - 1] === s && inSheet(i) === 0 && inSheet(i - 1) === OPENS && !again && !!b) : -1;
  say(''); $('#tools').className = 'over'; $('#tools').innerHTML = `<p class="kicker">${whole ? 'That was the last one on this sampler.' : CHEERS[(numberOf(id) + p.w) % CHEERS.length]}</p><h2>${p.name}</h2>${opened > 0 ? `<p class="lead">A new sampler is open: ${BOOK[opened].name}.</p>` : ''}<div class="row">${whole ? `<button class="go" data-do="hang" data-id="${s!.id}">Hang it up</button>` : `<button data-do="${s ? 'tosampler' : 'back'}" data-id="${s?.id ?? ''}">${s ? 'See the sampler' : 'Done'}</button>${n ? `<button class="go" data-do="next" data-id="${s?.ids.find(i => !isDone(i)) ?? n}">Next picture</button>` : ''}`}</div>`;
  board.fit(); if (whole) setTimeout(() => play('piece'), 1500); if (all) saw('full');
}
function hang(id: string) { toSampler(id); if (total() === COUNT && !has('ending-' + COUNT)) { saw('ending-' + COUNT); keep(); last(); } }
/** From a picture to its sampler, without leaving the picture behind the Back button. */
function toSampler(id: string) { go({ at: 'sampler', id }, 'swap'); }
function check() {
  if (!board || !pic) return; const bad = board.g.flatMap((v, i) => ((v === 1 && !pic!.on[i]) || (v === 2 && pic!.on[i]) ? [i] : [])); used.h = true; mark(); board.bad = bad; board.redraw();
  say(bad.length ? `${bad.length === 1 ? 'One square' : bad.length + ' squares'} to look at again. No harm done.` : 'All good so far.'); play('look');
}
const mark = () => { if (board && pic && board.g.some(Boolean)) { save.parts[pic.id] = code(); keep(); } };
/** Points at a line that can be worked out now. Asked twice, it shows which squares. Stitching them is left to the player. */
function hint() {
  if (!board || !pic) return; const p = pic, bad = board.g.flatMap((v, i) => ((v === 1 && !p.on[i]) || (v === 2 && p.on[i]) ? [i] : [])); used.h = true; mark(); play('look');
  if (bad.length) { board.bad = bad; board.redraw(); return say(`First look at ${bad.length === 1 ? 'this square' : 'these squares'} again.`); }
  const n = nudge(p, board.g.map(v => (v === 1 ? 1 : v === 2 ? 0 : -1))); if (!n) return; const row = n.line < p.h, which = row ? `Row ${n.line + 1}` : `Column ${n.line - p.h + 1}`, need = runsOf(p, n.line);
  board.hint = n.line; const count = n.cells.length === 1 ? 'one square' : `${n.cells.length} squares`;
  if (asked === n.line) { board.pulse = n.cells; const b = board; setTimeout(() => { if (b === board && lesson < 0) { b.pulse = []; b.redraw(); } }, 6000); say(`${which}: ${n.cells.length === 1 ? 'this one is' : 'these are'} certain. Stitch or mark empty?`); }
  else say(`${which} says ${need.length ? need.join(' ') : '0'}. You can be sure of ${count} there.`);
  asked = n.line; board.redraw();
}

// ---- Windows ----
let shutTo: (() => void) | null = null;
function open(html: string, then: (() => void) | null = null) { shutTo = then; sheet.innerHTML = html; if (!sheet.open) sheet.showModal(); sheet.scrollTop = 0; const h = sheet.querySelector('h2'); if (h) { h.tabIndex = -1; h.focus({ preventScroll: true }); } }
function shut() { const t = shutTo; shutTo = null; if (sheet.open) sheet.close(); t?.(); }
const toggle = (key: 'sound' | 'auto' | 'above', name: string, about: string) => `<button class="switch" data-do="set" data-id="${key}" aria-pressed="${save[key]}"><span>${name}<small>${about}</small></span><i></i></button>`;
const switches = () => toggle('auto', 'Fill in the empty squares', 'A line with all its stitches marks the rest by itself.') + toggle('above', 'Needle above my finger', 'Slide to aim and lift to stitch. Wait a moment, then slide, to stitch a whole line.') + toggle('sound', 'Sound', 'Soft stitching.');
function settings() { open(`${X}<h2>Settings</h2><div id="switches">${switches()}</div><div class="row end"><button class="go" data-do="close">Done</button></div>`); }
function menu() {
  if (!pic || !board) return; const s = sheetOf(pic.id);
  open(`${X}<h2>${title(pic.id)}</h2><p>${s ? s.name : 'Daily square'}, ${pic.w} × ${pic.h}</p><div id="switches">${switches()}</div><div class="stack"><button class="go" data-do="close">Keep stitching</button><button data-do="how">How to play</button><button data-do="over" data-id="${pic.id}">Start this picture over</button></div><div id="report"></div><div id="version"></div>`); trouble(menu);
}
function how() {
  open(`${X}<h2>How to play</h2><ul class="how"><li><b>4 2</b><p>The numbers beside a row and above a column say how many stitches sit side by side, in that order. Between two groups there is at least one empty square.</p></li><li><b>${ICON.cross}</b><p><b>Tap or drag</b> to stitch along one row or column. Slide back to make it shorter. Tap a stitch again to take it out.</p></li><li><b>${ICON.dot}</b><p><b>Mark empty</b> is a note for yourself: nothing goes here. On a computer the right mouse button does the same.</p></li><li><b>${ICON.zoom}</b><p>Two fingers bring the cloth closer and move it. So does dragging on the numbers.</p></li><li><b>${ICON.look}</b><p><b>Show me</b> points at a line you can work out. <b>Check</b> shows what to look at again. Both are free, as often as you like.</p></li></ul><p>You never have to guess. Every picture can be worked out one line at a time.</p><div class="row end"><button class="go" data-do="close">Got it</button></div>`);
}
/** Signing in leaves the page, so this is only on the first screen. */
function progress() {
  const eye = IDS.filter(id => save.done[id] === 2).length;
  open(`${X}<h2>Your progress</h2><p>${total()} of ${COUNT} pictures, ${eye} of them without Check or Show me. ${Object.keys(save.days).length} daily squares. ${save.stitches} stitches.</p><div id="feats"></div><div id="saves"><p>Your progress is saved on this device only.</p></div><div id="report"></div><div id="version"></div>`);
  feats.panel($('#feats')); saves.panel($('#saves')); trouble();
}
/** "Report a problem" and the version, in the window that is open. */
function trouble(then?: () => void) { reports.panel($('#report'), shut, then); updates.panel($('#version')); }
function days() {
  open(`${X}<h2>Daily squares</h2><p>A quilt pattern for each day, the same for everybody. Sunday’s is the big one. Missing one is fine.</p><div class="days">${Array.from({ length: 7 }, (_, i) => dayOf(i)).map(d => `<button data-do="${save.days[d] ? 'view' : 'play'}" data-id="day-${d}"><i data-day="${d}"></i><span>${dayName(d)}<small>${save.days[d] ? daily(d).name : save.parts['day-' + d] ? 'Started' : `${daily(d).w} × ${daily(d).h}`}</small></span></button>`).join('')}</div>`);
  for (const e of sheet.querySelectorAll<HTMLElement>('[data-day]')) if (save.days[e.dataset.day!]) e.append(framed(daily(e.dataset.day!), 48, dpr()));
}
function last() { open(`<h2>${LAST[0]}</h2><p>${LAST[1]}</p><p>${LAST[2]}</p><div class="row end"><button class="go" data-do="close">Step back and look</button></div>`, () => go({ at: 'home' })); }

// ---- Buttons ----
function act(what: string, id: string) {
  if (what !== 'close') reports.note(`${what} ${id}`); if (!['check', 'show', 't1', 't2', 'undo'].includes(what)) play('click');
  switch (what) {
    case 'close': shut(); break; case 'back': back(); break; case 'how': how(); break; case 'menu': menu(); break; case 'settings': settings(); break; case 'progress': progress(); break; case 'days': days(); break; case 'last': last(); break;
    case 'sampler': go({ at: 'sampler', id }); break; case 'tosampler': toSampler(id); break; case 'hang': hang(id); break; case 'view': look(id); break;
    case 'play': shutTo = null; if (sheet.open) sheet.close(); go({ at: 'play', id }); break; case 'next': go({ at: 'play', id }, 'swap'); break;
    case 'over': shutTo = null; sheet.close(); delete save.parts[id]; keep(); go({ at: 'play', id }, view.at === 'play' ? 'swap' : 'push'); break;
    case 'set': { const k = id as 'sound' | 'auto' | 'above'; save[k] = !save[k]; if (k === 'sound' && save.sound) wake(); keep(); $('#switches').innerHTML = switches(); if (board) { board.auto = save.auto; board.above = save.above; if (k === 'auto' && save.auto && lesson < 0) { board.past.push([...board.g]); board.fill(); tools(); } } break; }
    case 't1': case 't2': if (board && (lesson < 0 || LESSON[lesson].tool === (what === 't1' ? 1 : 2))) { board.tool = what === 't1' ? 1 : 2; board.redraw(); play('hold'); tools(); } break;
    case 'undo': if (board?.undo()) { used.u = true; play('unpick'); say(''); asked = -1; mark(); tools(); } break;
    case 'check': check(); break; case 'show': hint(); break; case 'zoom': if (board) { if (board.z > 1.02) saw('whole'); board.zoom(board.z > 1.02 ? 1 : board.closest); if (!has('zoom')) saw('zoom'); say(board.z > 1.02 ? 'Two fingers, or the numbers, move the cloth.' : ''); tools(); } break;
    case 'skip': lesson = LESSON.length; teach(); say('All yours.'); tools(); break;
  }
}
document.addEventListener('click', e => { const b = (e.target as Element).closest?.<HTMLButtonElement>('[data-do]'); if (!b) { if (e.target === sheet) shut(); return; } if (b.disabled) return; wake(); act(b.dataset.do!, b.dataset.id ?? ''); });
document.addEventListener('pointerdown', wake);
sheet.addEventListener('cancel', e => { e.preventDefault(); shut(); });
document.addEventListener('visibilitychange', () => { if (document.hidden) hush(); });
addEventListener('keydown', e => {
  if (!board || sheet.open || reports.open || board.won >= 0) return; const way: Record<string, [number, number]> = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] };
  if (way[e.key]) { e.preventDefault(); board.step(...way[e.key]); } else if (e.key === ' ' && !(e.target as Element).closest?.('button')) { e.preventDefault(); wake(); board.press(board.tool); } else if (e.key === 'x') board.press(2); else if ((e.key === 'z' || e.key === 'Backspace') && lesson < 0) act('undo', '');
});
let sizing = 0; addEventListener('resize', () => { clearTimeout(sizing); sizing = window.setTimeout(() => { if (board) { board.fit(); tools(); } else if (!sheet.open) show(view); }, 150); });
for (const k of ['contextmenu', 'dblclick', 'gesturestart']) document.addEventListener(k, e => { if (board) e.preventDefault(); });
document.addEventListener('touchmove', e => { if (board && !sheet.open && !(e.target as Element).closest?.('dialog')) e.preventDefault(); }, { passive: false });

const updates = startUpdates(import.meta.env.VITE_BUILD);
const reports = startReports({ game: 'stitch-in-nine', version: import.meta.env.VITE_BUILD, read: () => JSON.stringify(save), apply: text => { Object.assign(save, read(text)); keep(); show({ at: 'home' }); } });
const feats = startFeats(FEATS, () => save, keep);
function earn(id: string) { setTimeout(() => feats.earn(id), 60); }
// Optional sign-in. Before the address is tidied, because coming back from Google uses it too.
const saves = startSaves({
  game: 'stitch-in-nine', merge, own: ['sound', 'auto', 'above', 'last'], started: s => Object.keys(s.done ?? {}).length > 0, read: () => JSON.stringify(save), busy: () => !!board || (sheet.open && !document.querySelector('#saves')),
  apply: text => { const here = sheet.open; Object.assign(save, read(text)); keep(); if (view.at === 'home') { show(view); if (here) progress(); } },
});
after.keep = () => { saves.changed(); setTimeout(() => feats.check(), 60); }; // later, so that the message lies above a window opening now
history.replaceState({ at: 'home' }, '', location.pathname + location.search);
show(view); feats.check();

if (import.meta.env.DEV) (window as unknown as { qa: unknown }).qa = {
  save, board: () => board, go, home: () => show({ at: 'home' }), play: (id: string) => go({ at: 'play', id }), sampler: (id: string) => go({ at: 'sampler', id }), look, how, menu, progress, settings, days, last, earn,
  /** Fills the picture on screen, leaving out the last `leave` stitches. */
  fill: (leave = 0) => { if (!board || !pic) return; lesson = -1; board.only = null; board.pulse = []; const on = pic.on.flatMap((v, i) => (v ? [i] : [])), a = on.slice(0, on.length - leave); if (a.length) board.put(a, 0, 1); },
  unlock: (n = COUNT) => { IDS.slice(0, n).forEach((id, i) => { save.done[id] = 1 + i % 2; }); keep(); show({ at: 'home' }); }, reset: () => { localStorage.clear(); location.reload(); },
};
