// Screens, taps and movement. The rules are in logic.ts, the drawing in art.ts.
import { AGAIN, EDGE, HINT, ICON, S, UNDO, WHO, DOGS, bowl, catArt, couchArt, dogArt, face, fish, front, hits, lap, long, newArt, pose, shift, track } from './art.ts';
import { COUCHES } from './couches.ts';
import { FEATS } from './feats.ts';
import { able, begin, body, dogBody, leave, look, lying, solve, stuck, unpack, type Cat, type Here, type Level, type Spot, type Way } from './logic.ts';
import { daily, endless, type Hard } from './make.ts';
import { couch as merge } from './merge.ts';
import { hush, play, wake } from './sound.ts';
import { COUNT, HARDS, after, has, keep, next, opened, read, save, saw, stars, wins } from './store.ts';
import { DINNER, EMPTY, ENDING, NEWS, PER, ROOMS, type New } from './words.ts';
import { startFeats } from '../../shared/feats.ts';
import { startReports } from '../../shared/reports.ts';
import { startUpdates } from '../../shared/updates.ts';
import { startSaves } from '../../shared/saves.ts';

const app = document.querySelector<HTMLElement>('#app')!, sheet = document.querySelector<HTMLDialogElement>('#sheet')!;
const $ = <T extends Element = HTMLElement>(q: string) => document.querySelector<T>(q)!;
const today = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
const X = `<button class="x" data-do="close" aria-label="Close">${ICON.close}</button>`, NAMES: Record<Hard, string> = { easy: 'Easy', medium: 'Medium', hard: 'Hard' }, calm = matchMedia('(prefers-reduced-motion: reduce)');
const EXTRAS = 5; // the daily couch and the endless ones open after this many

// ---- First screen ----
function home() {
  stop(); app.className = 'home'; const n = next(), won = wins(), open = won >= EXTRAS, day = save.days[today()];
  app.innerHTML = `<a class="all" href="https://clesiemo3.com/games/"><span aria-hidden="true">‹</span> All games</a>
    <header class="hero"><svg viewBox="0 0 320 130" aria-hidden="true">${front(ROOMS[0], [4, 1, 2, 0, 3])}</svg><h1>Off the Couch</h1><p>There is no room for you. Yet.</p></header>
    ${n ? `<button class="go big" data-do="play" data-id="${n}">${won ? `Couch ${n}` : 'Clear the first couch'}<small>${ROOMS[Math.floor((n - 1) / PER)].name}</small></button>` : '<button class="go big" data-do="ending">Sit down<small>Every couch is empty</small></button>'}
    <nav class="row"><button data-do="how">How to play</button><button data-do="progress">Your progress</button><button class="round" data-do="sound" aria-label="${save.sound ? 'Turn sound off' : 'Turn sound on'}">${save.sound ? ICON.sound : ICON.mute}</button></nav>
    <button class="extra" data-do="day" ${open ? '' : 'disabled'}><b>Today’s couch</b><small>${!open ? `Opens after ${EXTRAS} couches` : day ? `Emptied${day === 2 ? ', with a star' : ''}. A new one tomorrow` : 'The same couch for everybody'}</small></button>
    <div class="extra ends"><b>Endless</b><small>${open ? 'One couch after another' : `Opens after ${EXTRAS} couches`}</small><div class="row">${HARDS.map(h => `<button data-do="endless" data-id="${h}" ${open ? '' : 'disabled'}>${NAMES[h]}<small>${save.far[h] ? `Couch ${save.far[h] + 1}` : 'Start'}</small></button>`).join('')}</div></div>
    <p class="tally">${ICON.star}<b>${stars()}</b> of ${COUNT} <small>A star is a couch emptied without Undo or a hint.</small></p>
    ${ROOMS.map((r, i) => `<section class="place${opened() <= i * PER ? ' shut' : ''}"><svg viewBox="0 12 320 112" aria-hidden="true">${front(r, [[1, 0, 2], [3, 4], [2, 0, 4, 1], [0, 3], [1, 4, 2], [3, 2, 1, 0]][i], i)}</svg><h2>${r.name}</h2><p>${r.line}</p><div class="levels">${Array.from({ length: PER }, (_, k) => { const q = i * PER + k + 1, got = save.got[q], ok = q <= opened(); return `<button data-do="play" data-id="${q}" class="${got ? 'got' : ''}${q === n ? ' next' : ''}" ${ok ? '' : 'disabled'} aria-label="Couch ${q}${got === 2 ? ', emptied with a star' : got ? ', emptied' : ok ? '' : ', locked'}"><b>${q}</b><i>${got === 2 ? '★' : got ? '✓' : ''}</i></button>`; }).join('')}</div></section>`).join('')}
    <footer>Your progress is kept on this device. No ads, ever.</footer>`;
  saves.changed(); if (location.hash) history.replaceState(null, '', location.pathname + location.search); scrollTo(0, 0);
}

// ---- Windows ----
let shutTo: (() => void) | null = null;
/** The heading gets the focus: a browser would pick the first button, and scroll down to it. */
function open(html: string, kind = '', then: (() => void) | null = null) { sheet.className = kind; sheet.innerHTML = html; shutTo = then; const h = sheet.querySelector('h2'); if (h) { h.tabIndex = -1; h.autofocus = true; } if (!sheet.open) sheet.showModal(); h?.focus({ preventScroll: true }); sheet.scrollTop = 0; }
function shut() { const f = shutTo; shutTo = null; if (sheet.open) sheet.close(); f?.(); }
const card = (k: New) => `<div class="new"><i>${newArt(k, ROOMS[Object.keys(NEWS).indexOf(k)])}</i><div><b>${NEWS[k][0]}</b><p>${NEWS[k][1]}</p></div></div>`;
function how() { const met = (Object.keys(NEWS) as New[]).filter(k => k === 'walk' || has(k)); open(`${X}<h2>How to play</h2>${met.map(card).join('')}<p>If every cushion is taken and no three match, or nobody can leave, take back a step or two. <b>Undo</b> is always free. So is a <b>hint</b>, which shows a cat that is safe to move. Only the star minds.</p><div class="row end"><button class="go" data-do="close">Got it</button></div>`); }
/** Signing in leaves the page, so this is only on the first screen. */
function progress() {
  open(`${X}<h2>Your progress</h2><p>${wins()} of ${COUNT} couches, ${stars()} stars, ${HARDS.reduce((n, h) => n + save.far[h], 0)} endless couches, ${save.dinners} dinners served.</p><div id="feats"></div><div id="saves"><p>Your progress is saved on this device only.</p></div><div id="report"></div><div id="version"></div>`);
  feats.panel($('#feats')); saves.panel($('#saves')); trouble();
}
function trouble(back?: () => void) { reports.panel($('#report'), shut, back); updates.panel($('#version')); }
function menu() { if (g) { open(`<h2>${title()}</h2><p class="lead">${room().name}</p><div class="stack"><button class="go" data-do="close">Keep playing</button><button data-do="how2">How to play</button><button data-do="sound2">${save.sound ? 'Sound is on' : 'Sound is off'}</button><button data-do="again">Start over</button><button data-do="back">All couches</button></div><div id="report"></div><div id="version"></div>`); trouble(menu); } }
const ending = () => open(`${X}<h2>Every couch is yours</h2><div class="lap">${lap()}</div><p>${ENDING}</p><div class="row end"><button class="go" data-do="close">Goodnight</button></div>`);

// ---- Playing ----
type Mode = { kind: 'level'; n: number } | { kind: 'day'; day: string } | { kind: 'endless'; hard: Hard; n: number };
type Walker = { el: Element; done: () => void; stop: () => void; cells: Set<string>; end: number };
type Play = { l: Level; mode: Mode; here: Here; past: Here[]; undone: boolean; helped: boolean; full: number; threes: number; poked: [number, number]; walkers: Walker[]; shown: Here; hint: number; over: boolean; plan: number[] | null };
let g: Play | null = null, mode: Mode = { kind: 'level', n: 1 }, idle = 0, timers: number[] = [];
const later = (f: () => void, ms: number) => { const mine = g; timers.push(window.setTimeout(() => { if (g === mine) f(); }, ms)); };
const room = () => (mode.kind === 'level' ? ROOMS[Math.floor((mode.n - 1) / PER)] : mode.kind === 'day' ? ROOMS[Number(mode.day.slice(-2)) % ROOMS.length] : ROOMS[(mode.n + HARDS.indexOf(mode.hard) * 2) % ROOMS.length]);
const title = () => (mode.kind === 'level' ? `Couch ${mode.n}` : mode.kind === 'day' ? 'Today’s couch' : `Endless ${mode.n}, ${NAMES[mode.hard].toLowerCase()}`);
const say = (t: string) => { const e = document.querySelector('#say'); if (e) e.textContent = t; };
function stop() { if (sheet.open) sheet.close(); shutTo = null; timers.forEach(clearTimeout); timers = []; clearInterval(idle); g?.walkers.forEach(w => w.stop()); g = null; }
function start(m: Mode) {
  stop(); mode = m; const l = m.kind === 'level' ? unpack(COUCHES[m.n - 1]) : m.kind === 'day' ? daily(m.day) : endless(m.hard, m.n), here = begin(l);
  g = { l, mode: m, here, past: [], undone: false, helped: false, full: 0, threes: 0, poked: [-1, 0], walkers: [], shown: here, hint: -1, over: false, plan: l.order };
  const r = room(), W = l.w * S + EDGE * 2, H = l.h * S + EDGE * 2; reports.note(`${title()}, ${l.cats.length} cats`);
  app.className = 'game'; app.style.setProperty('--floor', r.floor); app.style.setProperty('--plank', r.plank); app.style.setProperty('--rim', r.rim);
  app.innerHTML = `<header id="top"><button class="round" data-do="menu" aria-label="Menu">${ICON.menu}</button><p><b>${title()}</b><span>${r.name}</span></p><span class="chip" aria-label="Cats left">${face(1)}<b id="left"></b></span></header>
    <div id="stage"><svg id="board" viewBox="${-EDGE} ${-EDGE} ${W} ${H}">${couchArt(l, r)}<g id="cats"></g></svg></div>
    <div id="seats"></div><div id="talk"><div id="say" aria-live="polite"></div><div id="feast" aria-hidden="true"></div></div>
    <footer id="pad"><button id="undo" data-do="undo">${UNDO}<span>Undo</span></button><button id="hint" data-do="hint">${HINT}<span>Hint</span></button><button data-do="again" aria-label="Start over" class="round">${AGAIN}</button></footer>`;
  $('#board').addEventListener('pointerdown', e => { const q = (e.target as Element).closest('[data-c],[data-d]'); if (!q) return; e.preventDefault(); wake(); if (q.hasAttribute('data-d')) dogTap(+q.getAttribute('data-d')!); else tap(+q.getAttribute('data-c')!); });
  paint(); seats(g.here); idle = window.setInterval(life, 1400); if (location.hash !== '#play') history.pushState(null, '', '#play');
  const first = m.kind === 'level' && m.n === 1 && !save.got[1]; if (first) { saw('walk'); g.hint = l.order[0]; g.plan = l.order; paint(); say('Tap a cat. It walks the way its arrow points.'); } else say(l.cats.length > 14 ? 'A full house.' : 'Three alike on the cushions go to dinner.');
  const news: New[] = []; if (l.gaps && !l.turn) news.push('gaps'); if (l.turn) news.push('turn'); if (l.cats.some(c => c.nap)) news.push('nap'); if (l.dogs.length) news.push('dog'); if (l.cats.some(c => c.kit)) news.push('kit');
  const fresh = news.filter(k => !has(k)); if (fresh.length) { fresh.forEach(saw); keep(); open(`<h2>Something new</h2>${fresh.map(card).join('')}<div class="row end"><button class="go" data-do="close">Got it</button></div>`); }
}
const sig = (c: Cat) => `${c.way}${c.nap ? 1 : 0}`;
/** Draws whoever lies on the couch now. Only what changed is drawn again. */
function paint() {
  if (!g) return; const at = $('#cats'), { l, here } = g, want = new Map<string, () => string>();
  for (const c of here.cats) want.set(`c${c.id} ${sig(c)}`, () => hits(body(c)) + catArt(c)); for (const d of lying(l, here)) want.set(`d${l.dogs.indexOf(d)} ${d.n - here.gone}`, () => hits(dogBody(d)) + dogArt(d, d.n - here.gone));
  const moving = new Set(g.walkers.map(w => w.el));
  for (const e of [...at.children]) { const id = (e as SVGElement).dataset.k!; if (moving.has(e) || want.delete(id)) continue; const [who] = id.split(' '), stays = [...want.keys()].some(k => k.startsWith(who + ' ')); if (!stays && who[0] === 'd') { e.setAttribute('class', 'off'); setTimeout(() => e.remove(), 600); } else e.remove(); }
  for (const [id, art] of want) { const e = document.createElementNS('http://www.w3.org/2000/svg', 'g'), n = id.slice(1).split(' ')[0]; e.dataset.k = id; e.setAttribute(id[0] === 'c' ? 'data-c' : 'data-d', n); e.setAttribute('class', id[0] === 'c' ? 'cat' : 'dog'); e.innerHTML = art(); at.append(e); }
  at.querySelectorAll('.cat').forEach(e => e.classList.toggle('hint', e.getAttribute('data-c') === String(g!.hint)));
  $('#left').textContent = String(here.cats.length); $<HTMLButtonElement>('#undo').disabled = !g.past.length || g.over; $<HTMLButtonElement>('#hint').disabled = g.over;
}
/** The cushions, as they are once everybody who left has arrived. */
function seats(here: Here, fresh = -1) { if (!g) return; const n = g.l.cushions, tight = here.seats.length >= n - 1; $('#seats').innerHTML = Array.from({ length: n }, (_, i) => `<div class="seat${i === fresh ? ' pop' : ''}${tight && i >= here.seats.length ? ' last' : ''}">${here.seats[i] === undefined ? '' : face(here.seats[i])}</div>`).join(''); $('#seats').setAttribute('aria-label', `${here.seats.length} of ${n} cushions taken`); }
const cat = (id: number) => $('#cats').querySelector(`[data-c="${id}"]`);
const again = (e: Element | null | undefined, name: string, ms = 400) => { if (!e) return; e.classList.remove(name); void (e as HTMLElement).getBoundingClientRect(); e.classList.add(name); setTimeout(() => e.classList.remove(name), ms); };
/** Runs f from 0 to 1. */
function glide(ms: number, f: (t: number) => void, done: () => void) { let id = 0, from = 0, off = false; const step = (now: number) => { if (off) return; from ||= now; const t = Math.min(1, (now - from) / ms); f(t); if (t < 1) id = requestAnimationFrame(step); else { off = true; done(); } }; id = requestAnimationFrame(step); return () => { off = true; cancelAnimationFrame(id); }; }
let quick: [number, number] = [-1, 0];
function dogTap(i: number) { if (!g || g.over) return; const d = g.l.dogs[i], n = d.n - g.here.gone, w = DOGS[d.who]; again($('#cats').querySelector(`[data-d="${i}"]`), 'jig'); play('snore'); say(`${w.name} gets up when ${n} more ${n === 1 ? 'cat has' : 'cats have'} left.`); }
function tap(id: number) {
  if (!g || g.over || sheet.open) return; const c = g.here.cats.find(o => o.id === id), { l } = g; if (!c) return;
  if (quick[0] === id && performance.now() - quick[1] < 350) return; quick = [id, performance.now()]; reports.note(`cat ${id}`);
  const why = stuck(l, g.here), w = WHO[c.kind]; if (why === 'full') { play('full'); again($('#seats'), 'jig'); say('Every cushion is taken. Undo a step or two.'); return; }
  if (c.nap) { g.poked = [id, g.poked[0] === id ? g.poked[1] + 1 : 1]; if (g.poked[1] >= 5) earn('poke'); again(cat(id), 'jig'); play('snore'); say(`${w.name} is fast asleep. ${w.pet === 'he' ? 'He' : 'She'} wakes when somebody touching ${w.pet === 'he' ? 'him' : 'her'} leaves.`); return; }
  const see = look(l, g.here, c), el = cat(id)!;
  if (!see.clear) {
    const p = track(c, see.cells), L = long(c), far = (see.wall ? see.cells.length : see.free) * S + 9, ms = Math.min(620, 200 + far * 0.9), bump = see.hit; if (see.wall) { const [x, y] = p.at(-1)!, [u, v] = p.at(-2)!, n = Math.hypot(x - u, y - v) || 1; p[p.length - 1] = [x + (x - u) / n * 9, y + (y - v) / n * 9]; }
    glide(ms, t => shift(el, pose(p, far * Math.sin(t * Math.PI), L + far * Math.sin(t * Math.PI))), () => {}); later(() => { play('bump'); if (bump) again(bump && 'kind' in bump ? cat(bump.id) : $('#cats').querySelector(`[data-d="${l.dogs.indexOf(bump)}"]`), 'jig'); }, ms / 2);
    say(!bump ? (l.turn ? 'The arrows go the other way there.' : c.kit ? 'A wall. Wait until this one turns.' : 'There is a wall. No way out there.') : 'kind' in bump ? `${WHO[bump.kind].name} is in the way.` : `${DOGS[bump.who].name} is in the way.`); return;
  }
  // Off it goes. The rules move on at once, the drawing follows.
  const after = leave(l, g.here, c), taps = after.three ? g.threes + 1 : 0; g.past.push(g.here); g.here = after; g.threes = taps; g.full = Math.max(g.full, after.seats.length); g.hint = -1; g.plan = g.plan?.[0] === id ? g.plan.slice(1) : null; g.poked = [-1, 0];
  const p = track(c, see.cells, see.side), L = long(c), total = (see.cells.length + c.len + 0.6) * S, ms = 170 + total * 1.05, cells = new Set([...body(c), ...see.cells].map(String)), now = performance.now(), wait = Math.max(0, ...g.walkers.filter(o => [...cells].some(q => o.cells.has(q))).map(o => o.end - now - 120)), mine = g;
  el.removeAttribute('data-c'); el.setAttribute('class', 'walk'); $('#cats').append(el); let end = () => {};
  const walker: Walker = { el, cells, end: now + wait + ms, stop: () => end(), done: () => { el.remove(); mine.walkers = mine.walkers.filter(o => o !== walker); } }; g.walkers.push(walker);
  const go = () => { play('walk'); end = glide(calm.matches ? 1 : ms, t => { const s = total * (t * (0.55 + 0.45 * t)); shift(el, pose(p, s, L + s)); (el as SVGElement).style.opacity = String(Math.min(1, (1 - t) * 5)); }, () => { walker.done(); land(after, c); }); };
  if (wait) { const id = window.setTimeout(go, wait); end = () => clearTimeout(id); } else go();
  const dog = l.dogs.find(d => d.n === after.gone); paint(); if (dog) { play('up'); say(`${DOGS[dog.who].name} gets up and goes to see about dinner.`); } else { const up = after.cats.find(o => !o.nap && mine.past.at(-1)!.cats.find(q => q.id === o.id)?.nap); say(up ? `${WHO[up.kind].name} is awake.` : ' '); }
  if (taps === 2) earn('two'); const why2 = stuck(l, after);
  if (!after.cats.length) { g.over = true; paint(); won(c); } else if (why2) later(() => { play('full'); say(why2 === 'full' ? 'Every cushion is taken. Undo a step or two.' : 'Nobody can leave now. Undo a step or two.'); again($('#undo'), 'call', 1600); }, wait + ms + 250);
}
/** A cat reaches the cushions. Quick taps may arrive out of turn, so the row shows the newest state that has fully arrived. */
function land(here: Here & { three: boolean }, c: Cat) {
  if (!g || g.here.gone < here.gone) return; if (here.gone > g.shown.gone) { g.shown = here; seats(here, here.three ? -1 : here.seats.length - 1); }
  if (!here.three) { play('sit', here.seats.length); return; }
  save.dinners++; const big = g.threes >= 2; play(big ? 'two' : 'dinner'); try { navigator.vibrate?.(18); } catch { /* fine */ }
  const f = document.createElement('div'); f.className = 'feast'; f.innerHTML = `${[0, 1, 2].map(i => `<i style="--i:${i}">${face(c.kind)}</i>`).join('')}<u>${bowl}</u><b>${big ? 'Again! Dinner!' : DINNER[Math.floor(Math.random() * DINNER.length)]}</b>${Array.from({ length: big ? 18 : 10 }, (_, i) => `<s style="--x:${Math.round((Math.random() - 0.5) * 300)}px;--y:${-Math.round(50 + Math.random() * 130)}px;--r:${Math.round(Math.random() * 500)}deg">${fish(['#ffd257', '#ff9f80', '#9fdcc8'][i % 3])}</s>`).join('')}`;
  $('#feast').replaceChildren(f); $('#say').classList.add('quiet'); setTimeout(() => { f.remove(); if (!document.querySelector('.feast')) document.querySelector('#say')?.classList.remove('quiet'); }, 1500);
}
function undo() {
  if (!g || g.over || !g.past.length) return; g.walkers.forEach(w => { w.stop(); w.el.remove(); }); g.walkers = []; timers.forEach(clearTimeout); timers = [];
  g.here = g.past.pop()!; g.shown = g.here; g.undone = true; g.hint = -1; g.threes = 0; g.full = 9; g.plan = null; $('#feast').replaceChildren(); $('#say').classList.remove('quiet'); play('undo'); paint(); seats(g.here); say(' ');
}
/** Shows a cat that is safe to move: the first of a way out that a real search found. If there is none, how far to go back. */
function hint() {
  if (!g || g.over) return; const { l } = g; let way: number[] | null | undefined = g.plan ?? solve(l, g.here); g.helped = true;
  if (way?.length) { g.plan = way; g.hint = way[0]; const c = g.here.cats.find(o => o.id === way![0])!; paint(); play('hint'); say(`${WHO[c.kind].name} is safe to move.`); return; }
  let back = 0; for (let i = g.past.length - 1; i >= 0 && !way?.length; i--) { back++; way = i ? solve(l, g.past[i], 20000) : l.order; }
  play('hint'); again($('#undo'), 'call', 1600); say(back ? `No way on from here. Undo ${back === 1 ? 'one step' : `${back} steps`}, and there is.` : 'Look for three alike.');
}
function won(last: Cat) {
  if (!g) return; const clean = !g.undone && !g.helped, n = clean ? 2 : 1, m = g.mode, count = g.l.cats.length, before = m.kind === 'level' ? save.got[m.n] : 0;
  if (m.kind === 'level') save.got[m.n] = Math.max(save.got[m.n] ?? 0, n); else if (m.kind === 'day') save.days[m.day] = Math.max(save.days[m.day] ?? 0, n); else if (m.n === save.far[m.hard] + 1) save.far[m.hard]++;
  if (count >= 12) { save.row = clean ? save.row + 1 : 0; save.best = Math.max(save.best, save.row); if (g.full <= 3) earn('light'); }
  if (last.kit) earn('last-word'); if (g.l.cats.find(c => c.id === last.id)?.nap) earn('lie-in');
  keep(); reports.note(`emptied${clean ? ', star' : ''}`); const to = next(), end = m.kind === 'level' && wins() === COUNT && !has('end'); if (end) { saw('end'); keep(); }
  const on = m.kind === 'level' ? (m.n < COUNT && !save.got[m.n + 1] ? m.n + 1 : to) : 0, wait = Math.max(...g.walkers.map(w => w.end)) - performance.now() + 1450;
  later(() => {
    play('won'); if (clean) setTimeout(() => play('star'), 700); const roomDone = m.kind === 'level' && !before && Array.from({ length: PER }, (_, i) => Math.floor((m.n - 1) / PER) * PER + i + 1).every(q => save.got[q]);
    open(`<div class="mine"><svg viewBox="0 12 320 112" aria-hidden="true">${front(room(), [], ROOMS.indexOf(room()))}</svg>${clean ? `<i>${ICON.star}</i>` : ''}</div><h2>${EMPTY[Math.floor(Math.random() * EMPTY.length)]}</h2><p class="lead">${roomDone ? `That was all of ${room().name.toLowerCase()}. ` : ''}${clean ? 'Not one step back: a star!' : m.kind === 'endless' ? 'On to the next one.' : 'Empty it without Undo or a hint for a star.'}</p>
      <div class="row end"><button data-do="again">Again</button>${end ? '<button class="go" data-do="ending">And then…</button>' : m.kind === 'endless' ? `<button class="go" data-do="endless" data-id="${m.hard}">Next couch</button>` : on ? `<button class="go" data-do="play" data-id="${on}">Couch ${on}</button>` : '<button class="go" data-do="back">All couches</button>'}</div>${on || m.kind === 'endless' ? '<button class="link" data-do="back">All couches</button>' : ''}`, 'won', () => home());
  }, Math.max(1450, wait));
}
/** Small signs of life: somebody blinks, flicks a tail or stretches. A few at a time, so a phone stays cool. */
function life() {
  if (!g || sheet.open || document.hidden || calm.matches) return; const all = g.here.cats; if (!all.length) return; const c = all[Math.floor(Math.random() * all.length)], e = cat(c.id); if (!e) return;
  const what = Math.random(); if (!c.nap && what < 0.5) { const h = e.querySelector('.head svg'); if (!h) return; const was = h.innerHTML, box = document.createElement('div'); box.innerHTML = face(c.kind, true); h.innerHTML = box.firstElementChild!.innerHTML; setTimeout(() => { h.innerHTML = was; }, what < 0.12 ? 900 : 170); } else again(e, what < 0.8 || c.nap ? 'flick' : 'yawn', 900);
}

// ---- Buttons ----
function act(what: string, id: string) {
  if (what !== 'close') reports.note(`${what} ${id}`); if (!['undo', 'hint'].includes(what)) play('click');
  switch (what) {
    case 'close': shut(); break; case 'how': how(); break; case 'how2': how(); shutTo = menu; break; case 'progress': progress(); break; case 'ending': if (g) home(); ending(); break; case 'menu': menu(); break;
    case 'play': if (+id >= 1 && +id <= opened()) start({ kind: 'level', n: +id }); break; case 'day': start({ kind: 'day', day: today() }); break; case 'endless': save.hard = id as Hard; keep(); start({ kind: 'endless', hard: id as Hard, n: save.far[id as Hard] + 1 }); break;
    case 'undo': undo(); break; case 'hint': hint(); break; case 'again': start(mode); break; case 'back': shutTo = null; if (sheet.open) sheet.close(); if (location.hash === '#play') history.back(); else home(); break;
    case 'sound': case 'sound2': save.sound = !save.sound; keep(); if (save.sound) { wake(); setTimeout(() => play('click'), 60); } if (what === 'sound') { const y = scrollY; home(); scrollTo(0, y); } else menu(); break;
  }
}
document.addEventListener('click', e => { const b = (e.target as Element).closest?.<HTMLButtonElement>('[data-do]'); if (!b) { if (e.target === sheet && !g?.over) shut(); return; } if (b.disabled) return; wake(); act(b.dataset.do!, b.dataset.id ?? ''); });
sheet.addEventListener('cancel', e => { e.preventDefault(); shut(); });
addEventListener('popstate', () => { shutTo = null; if (location.hash !== '#play') home(); });
document.addEventListener('visibilitychange', () => { if (document.hidden) hush(); });
for (const k of ['contextmenu', 'dblclick', 'gesturestart']) document.addEventListener(k, e => { if (g) e.preventDefault(); });
document.addEventListener('touchmove', e => { if (g && !sheet.open) e.preventDefault(); }, { passive: false });

const updates = startUpdates(import.meta.env.VITE_BUILD, () => (g && !g.over && g.past.length ? ' Updating starts this couch over.' : ''));
const reports = startReports({ game: 'off-the-couch', version: import.meta.env.VITE_BUILD, read: () => JSON.stringify(save), apply: text => { Object.assign(save, read(text)); keep(); home(); } });
const feats = startFeats(FEATS, () => save, keep);
function earn(id: string) { setTimeout(() => feats.earn(id), 60); }
// Optional sign-in. Before the address is tidied, because coming back from Google uses it too.
const saves = startSaves({
  game: 'off-the-couch', merge, own: ['sound', 'hard'], started: s => Object.keys(s.got ?? {}).length > 0, read: () => JSON.stringify(save), busy: () => !!g || (sheet.open && !document.querySelector('#saves')),
  apply: text => { const here = sheet.open; Object.assign(save, read(text)); keep(); if (app.className === 'home') { home(); if (here) progress(); } },
});
after.keep = () => { saves.changed(); setTimeout(() => feats.check(), 60); }; // later, so that the message lies above a window opening now
if (location.hash) history.replaceState(null, '', location.pathname + location.search);
home(); feats.check();

if (import.meta.env.DEV) (window as unknown as { qa: unknown }).qa = {
  save, g: () => g, tap, undo, hint, home, ending, how, progress, menu, able: () => g && able(g.l, g.here).map(c => c.id), start,
  go: (n: number) => { for (const k of Object.keys(NEWS)) saw(k); start({ kind: 'level', n }); }, unlock: (n = 90) => { for (let i = 1; i <= n; i++) save.got[i] = 1 + i % 2; home(); },
  /** Plays k steps of the known way out. */ run: (k = 99) => { if (g) for (const id of [...(g.plan ?? [])].slice(0, k)) { quick = [-1, 0]; tap(id); } },
};
export type { Spot, Way };
