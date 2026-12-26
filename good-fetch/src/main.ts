// Screens, aiming and the loop. The rules are in sim.ts, the drawing in draw.ts.
import { CATS, DOG_WAYS, catOf } from './cats.ts';
import { COUNT, PER, START, daily, endless, gift, level } from './levels.ts';
import type { Built } from './levels.ts';
import { PICTURES } from './pictures.ts';
import * as S from './sim.ts';
import type { CatId, Game, Kind, Pt } from './sim.ts';
import { ICON, THINGS, YARN, catFace, catLying, dogFace, dogTrot, icicle, paw, yarn } from './art.ts';
import { postcard } from './scenes.ts';
import { Stage } from './draw.ts';
import { thumb } from './thumb.ts';
import { CHEERS, COLOURS, ENDING, EPILOGUE, FROM_ME, MISSED, NEWS, PLACES } from './words.ts';
import type { Who } from './words.ts';
import { after, has, keep, opened, read, save, saw, total, unlocked, wins, won } from './store.ts';
import { TUNES, bulb, finale, hush, music, play, song, wake } from './sound.ts';
import { forget } from './sprites.ts';
import { FEATS } from './feats.ts';
import { fetch as merge } from './merge.ts';
import { startFeats } from '../../shared/feats.ts';
import { startReports } from '../../shared/reports.ts';
import { startUpdates } from '../../shared/updates.ts';
import { startSaves } from '../../shared/saves.ts';

const app = document.querySelector<HTMLElement>('#app')!, sheet = document.querySelector<HTMLDialogElement>('#sheet')!;
const $ = <T extends HTMLElement = HTMLElement>(q: string) => document.querySelector<T>(q)!;
const stars = (n: number) => `<span class="stars" role="img" aria-label="${n} of 3 stars">${[1, 2, 3].map(i => (i <= n ? ICON.star : ICON.nostar)).join('')}</span>`;
const today = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
const EXTRAS = 10; // the daily picture and the endless string open after this level
const X = `<button class="x" data-do="close" aria-label="Close">${ICON.close}</button>`;

// ---- What is being played ----
type Mode = { kind: 'level'; n: number } | { kind: 'day'; day: string } | { kind: 'string' };
let g: Game | null = null, stage: Stage | null = null, lv: Built, mode: Mode = { kind: 'level', n: 1 }, angle = 0.25, trick = false, path: Pt[] | null = null, stale = true, longer = false, help = 0;
let acc = 0, then = 0, idle = 0, fast = false, done = 0, frames = 0, pets = 0, taught = 0;

// ---- First screen ----
const face = (who: Who) => (who === 'winston' ? dogFace(0) : who === 'umbreon' ? dogFace(1) : who === 'buster' ? dogFace(2) : catFace(who));
const whole = (id: CatId, mood: 'head' | 'shut' | 'blep' = 'head') => `<svg viewBox="-20 -4 142 122" aria-hidden="true">${catLying(id, mood)}<g transform="translate(24 80)">${paw(id)}</g><g transform="translate(78 80)">${paw(id)}</g></svg>`;
const trot = (who: number) => { const w = S.DOGS[who].width / 2; return `<svg viewBox="${-w - 16} -34 ${w * 2 + 66} 90" aria-hidden="true">${dogTrot(who, 1)}</svg>`; };
function home() {
  leave(); app.className = 'home'; document.body.dataset.place = '';
  const far = opened(), fresh = !wins(), next = won(far) ? 0 : far, day = save.days[today()], open = unlocked(EXTRAS + 1), end = has('end');
  app.innerHTML = `<a class="all" href="https://clesiemo3.com/games/"><span aria-hidden="true">‹</span> All games</a>
    <header class="hero"><div class="cast" aria-hidden="true"><i class="up">${whole(save.cat, 'head')}</i><b></b><i class="down">${trot(0)}</i><u>${yarnPic(YARN[save.cat])}</u></div><h1>Good Fetch</h1><p>Cats throw. Dogs fetch. Lights come on.</p></header>
    ${next ? `<button class="go big" data-do="play" data-id="${next}">${fresh ? 'Light the first picture' : `Level ${next}`}<small>${PICTURES[next - 1].name}</small></button>` : ''}
    <nav class="row"><button data-do="how">How to play</button><button data-do="cats">The cats</button><button class="round" data-do="progress" aria-label="Your progress and sign-in">${ICON.cloud}</button><button class="round" data-do="sound" aria-label="${save.sound ? 'Turn sound off' : 'Turn sound on'}">${save.sound ? ICON.sound : ICON.mute}</button></nav>
    <div class="extras"><button data-do="day" ${open ? '' : 'disabled'}><b>Today’s lights</b><small>${open ? (day === undefined ? 'One picture, the same for everybody' : day ? `Lit, with ${day} of 3 stars` : 'Still dark. Try again?') : `Opens after level ${EXTRAS}`}</small></button>
      <button data-do="string" ${open ? '' : 'disabled'}><b>A string of lights</b><small>${open ? (save.run ? `Carry on at picture ${save.run.n + 1}` : save.best ? `Endless. Your best: ${save.best}` : 'Endless. Balls carry over') : `Opens after level ${EXTRAS}`}</small></button></div>
    <p class="tally">${ICON.star}<b>${total()}</b> of ${COUNT * 3}</p>
    ${PLACES.map((p, i) => { const shut = far <= i * PER; return `<section class="place${shut ? ' shut' : ''}"><div class="card">${postcard(i)}</div><h2>${p.name}</h2><p>${shut ? `Opens after level ${i * PER}` : p.when}</p>${has(`place-${i}`) ? `<button class="tale" data-do="tale" data-id="${i}">Story</button>` : ''}<div class="levels">${Array.from({ length: PER }, (_, k) => { const n = i * PER + k + 1, lit = won(n), ok = n <= far; return `<button data-do="play" data-id="${n}" class="${lit ? 'lit' : ''}${n === next ? ' next' : ''}" ${ok ? '' : 'disabled'} aria-label="Level ${n}${lit ? `, ${PICTURES[n - 1].name}, ${save.stars[n]} of 3 stars` : ok ? '' : ', locked'}">${ok ? thumb(n, lit) : ''}<b>${n}</b><i>${lit ? '★'.repeat(save.stars[n]) : ''}</i></button>`; }).join('')}</div></section>`; }).join('')}
    ${end ? '<button class="wide" data-do="end">The end of the story</button>' : ''}<footer>Your progress is kept on this device. No ads, ever.</footer>`;
  saves.changed(); if (location.hash) history.replaceState(null, '', location.pathname + location.search);
}
const yarnPic = (c: string) => `<svg viewBox="-11 -11 22 22" aria-hidden="true">${yarn(c)}</svg>`;

// ---- Windows ----
let shutTo: (() => void) | null = null;
/** The heading gets the focus: a browser would pick the first button, and scroll down to it. */
function open(html: string, kind = '', then: (() => void) | null = null) { sheet.className = kind; sheet.innerHTML = html; shutTo = then; const h = sheet.querySelector('h2'); if (h) { h.tabIndex = -1; h.autofocus = true; } if (!sheet.open) sheet.showModal(); h?.focus({ preventScroll: true }); sheet.scrollTop = 0; fast = false; }
function shut() { const f = shutTo; shutTo = null; if (sheet.open) sheet.close(); f?.(); }
const lines = (list: [Who, string][]) => `<div class="talk">${list.map(([who, text], i) => `<p class="${i && list[i - 1][0] === who ? 'same' : ''} ${['winston', 'umbreon', 'buster'].includes(who) ? 'dog' : ''}"><i>${face(who)}</i><span><b>${who[0].toUpperCase() + who.slice(1)}</b>${text}</span></p>`).join('')}</div>`;
function tale(i: number, then: (() => void) | null = null) { const p = PLACES[i]; open(`${X}<h2>${p.name}</h2><p class="lead">${p.when}</p>${lines(p.say)}<div class="row end"><button class="go" data-do="close">${then ? 'To work' : 'Close'}</button></div>`, 'story', then); }
function ending() { open(`${X}<h2>Every light is on</h2>${lines(ENDING)}<p>${EPILOGUE}</p><p class="note">${FROM_ME}</p><div class="row end"><button class="go" data-do="close">Goodnight</button></div>`, 'story'); }
const picker = (label: string) => { const have = CATS.filter(c => unlocked(c.from)); return have.length < 2 ? '' : `<div class="pick"><span>${label}</span><div>${CATS.map(c => { const ok = unlocked(c.from); return `<button data-do="cat" data-id="${c.id}" class="${save.cat === c.id ? 'on' : ''}" ${ok ? '' : 'disabled'} aria-pressed="${save.cat === c.id}" aria-label="${ok ? `${c.name}: ${c.trick}` : `Opens at level ${c.from}`}">${ok ? catFace(c.id) : `<em>${c.from}</em>`}</button>`; }).join('')}</div><p id="about"><b>${catOf(save.cat).name}, ${catOf(save.cat).trick.toLowerCase()}.</b> ${catOf(save.cat).short}</p></div>`; };
function cats() {
  open(`${X}<h2>Who throws, who fetches</h2><p>Each cat has a trick throw. You get two in every picture.</p>${CATS.map(c => { const ok = unlocked(c.from); return `<div class="new${ok ? '' : ' dim'}"><i>${ok ? catFace(c.id) : ICON.lock}</i><div><b>${ok ? `${c.name}: ${c.trick}` : `Joins at level ${c.from}`}</b>${ok ? `<p>${c.short}</p><p class="aside">${c.about}</p>` : ''}</div></div>`; }).join('')}
    ${DOG_WAYS.map((d, i) => { const ok = unlocked(d.first); return `<div class="new dog${ok ? '' : ' dim'}"><i>${ok ? dogFace(i) : ICON.lock}</i><div><b>${ok ? d.name : `Joins at level ${d.first}`}</b>${ok ? `<p>${d.way}</p>` : ''}</div></div>`; }).join('')}`);
}
const small = (k: string) => (k === 'bar' ? '<svg viewBox="0 0 56 56"><path d="M8 36L48 20" stroke="#2b2a33" stroke-width="13" stroke-linecap="round"/><path d="M8 36L48 20" stroke="#fff6ec" stroke-width="9" stroke-linecap="round"/><path d="M8 36L48 20" stroke="#d8433f" stroke-width="9" stroke-dasharray="7 7"/></svg>' : k === 'ice' ? `<svg viewBox="-28 -4 56 56">${icicle(46)}</svg>` : k === 'wind' ? '<svg viewBox="0 0 56 56" fill="none" stroke="#7fa3d8" stroke-width="5" stroke-linecap="round"><path d="M6 18H40Q50 18 50 11M6 29H48M6 40H34Q44 40 44 48"/></svg>'
  : k === 'ride' || k === 'order' || k === 'fuse' ? `<svg viewBox="0 0 56 56">${k === 'fuse' ? '<path d="M4 28H52" stroke="#e0a92e" stroke-width="5" stroke-dasharray="7 4"/>' : k === 'ride' ? '<ellipse cx="28" cy="28" rx="20" ry="15" fill="none" stroke="#77809f" stroke-width="3"/>' : ''}${[0, 1, 2].map(i => { const [x, y] = k === 'ride' ? [[10, 23], [28, 43], [45, 21]][i] : [10 + i * 18, 28]; return `<circle cx="${x}" cy="${y}" r="8" fill="${k === 'order' ? '#2b2a33' : '#ffd23f'}" stroke="#d09a1c" stroke-width="2.500"/>${k === 'order' ? `<text x="${x}" y="${y + 4.500}" text-anchor="middle" font-size="12" font-weight="900" fill="#ffe6a8">${i + 1}</text>` : ''}`; }).join('')}</svg>` : `<svg viewBox="-28 -28 56 60">${THINGS[(k === 'warm' ? 'chimney' : k) as keyof typeof THINGS]}</svg>`);
/** What this level has that the player has not met: places, cats, dogs, things. */
function news(b: Built, then: () => void) {
  const cards: string[] = [], put = (key: string, html: string) => { if (!has(key)) { cards.push(html); saw(key); } }, card = (pic: string, over: string, name: string, text: string, kind = '') => `<div class="new ${kind}"><i>${pic}</i><div><small>${over}</small><b>${name}</b><p>${text}</p></div></div>`;
  for (const c of CATS) if (unlocked(c.from) && (c.from > 1 || opened() > 1)) put(`cat-${c.id}`, card(catFace(c.id), c.from > 1 ? 'A new thrower' : 'Her trick', `${c.name}: ${c.trick}`, c.short));
  if (b.id !== '1') put(`dog-${b.dog}`, card(dogFace(b.dog), 'At the bottom', DOG_WAYS[b.dog].name, DOG_WAYS[b.dog].way, 'dog'));
  const kinds = new Set<string>(b.things.map(t => t.k as Kind)); if (b.tracks.length) kinds.add('ride'); if (b.seeds.some(s => s.order)) kinds.add('order'); if (b.seeds.some(s => s.fuse >= 0)) kinds.add('fuse');
  for (const k of kinds) put(`new-${k}`, card(small(k), 'New here', NEWS[k][0], NEWS[k][1], 'thing'));
  if (!cards.length) return then(); keep();
  open(`<h2>${b.name}</h2>${cards.join('')}${picker('Who throws?')}<div class="row end"><button class="go" data-do="close">Play</button></div>`, '', then);
}
function how() {
  open(`${X}<h2>How to play</h2><ul class="how"><li><i>${yarnPic(YARN.midna)}</i><p><b>Drag anywhere</b> to turn the aim, so your finger is never in the way. Tap a spot to point straight at it. The arrows make small changes. Then <b>Throw</b>.</p></li>
    <li><i>${ICON.bulb}</i><p>Light every bulb with a <b>gold ring</b>. Bulbs you light step back into the picture after the throw, and leave the way free.</p></li><li><i>${dogFace(0)}</i><p>If the ball lands in the basket, the dog brings it back: <b>a free ball</b>. So do ${S.GARLAND} bulbs in one throw.</p></li>
    <li><i>${catFace(save.cat)}</i><p>Two <b>trick throws</b> in each picture. Each cat has its own.</p></li><li><i>${ICON.star}</i><p>More balls left over means more stars.</p></li></ul><p>Every bulb plays the next note of an old song. A long throw plays more of it.</p><div class="row end"><button class="go" data-do="close">Got it</button></div>`);
}
/** Signing in leaves the page, so this is only on the first screen. */
function progress() {
  open(`${X}<h2>Your progress</h2><p>${wins()} of ${COUNT} pictures, ${total()} stars, ${save.lit} bulbs lit, ${save.fetched} balls fetched.</p><div id="feats"></div><div id="saves"><p>Your progress is saved on this device only.</p></div><div id="report"></div><div id="version"></div>`);
  feats.panel($('#feats')); saves.panel($('#saves')); trouble();
}
/** "Report a problem" and the version, in the window that is open. */
function trouble(back?: () => void) { reports.panel($('#report'), shut, back); updates.panel($('#version')); }
function menu() {
  if (!g) return; const n = lv.place;
  open(`<h2>${lv.name}</h2><p class="lead">${title()}</p><div class="stack"><button class="go" data-do="close">Keep playing</button><button data-do="sound2">${save.sound ? 'Sound is on' : 'Sound is off'}</button><button data-do="music">${save.music ? 'Music is on' : 'Music is off'}<small>${TUNES[n].name} (${TUNES[n].from})</small></button><button data-do="again">${mode.kind === 'string' ? 'Start this picture over' : 'Start over'}</button><button data-do="back">Leave</button></div><div id="report"></div><div id="version"></div>`); trouble(menu);
}
const title = () => (mode.kind === 'level' ? `Level ${mode.n}` : mode.kind === 'day' ? 'Today’s lights' : `Picture ${(save.run?.n ?? 0) + 1}`);

// ---- Playing ----
function leave() { sheet.open && sheet.close(); shutTo = null; stage?.close(); stage = null; g = null; path = null; forget(); }
function start(m: Mode, extra = 0, far = false) {
  mode = m; help = extra; longer = far;
  if (m.kind === 'string') { save.run ??= { seed: 1 + Math.floor(Math.random() * 1e6), n: 0, balls: START }; keep(); lv = { ...endless(save.run.seed, save.run.n), balls: save.run.balls }; } else lv = m.kind === 'day' ? daily(m.day) : level(m.n);
  const go = () => news(lv, begin); if (m.kind === 'level' && !has(`place-${lv.place}`)) { leave(); saw(`place-${lv.place}`); keep(); tale(lv.place, go); } else { shutTo = null; go(); }
}
function begin() {
  leave(); if (!unlocked(catOf(save.cat).from)) save.cat = 'midna'; g = S.newGame(lv, save.cat, help); trick = false; stale = true; acc = 0; idle = 0; done = 0; pets = 0; fast = false; taught = mode.kind === 'level' && mode.n === 1 && !won(1) ? 1 : 0;
  reports.note(`${title()}, ${lv.name}, ${save.cat}, ${g.balls} balls`); song(lv.place); app.className = 'game'; document.body.dataset.place = String(lv.place);
  app.innerHTML = `<header id="top"><button class="round" data-do="menu" aria-label="Menu">${ICON.menu}</button><p><b>${title()}</b><span>${lv.name}</span></p><span class="chip" id="left" aria-label="Bulbs to light">${ICON.bulb}<b></b></span><span class="chip" id="balls" aria-label="Balls left">${ICON.yarn}<b></b></span></header>
    <div id="stage"><canvas aria-label="The picture to light"></canvas><button class="round" id="swap" data-do="swap" aria-label="Change cat">${ICON.swap}</button><div id="hint" hidden></div></div>
    <footer id="pad"><button id="trick" data-do="trick"></button><button class="round" id="less" aria-label="Aim a little to the left">${ICON.less}</button><button class="go" id="throw">Throw</button><button class="round" id="more" aria-label="Aim a little to the right">${ICON.more}</button></footer>`;
  const canvas = $<HTMLCanvasElement>('#stage canvas'); stage = new Stage(canvas, lv); void stage.fit(g); listen(canvas); pad(); hud(); if (location.hash !== '#play') history.pushState(null, '', '#play');
}
function hud() {
  if (!g) return; const put = (q: string, v: string) => { const e = document.querySelector(q); if (e && e.textContent !== v) e.textContent = v; }, c = catOf(g.cat), flying = !!g.flight.length, bat = S.canBat(g);
  put('#left b', String(S.left(g))); put('#balls b', String(g.balls)); put('#throw', bat ? 'Bat it!' : flying ? 'Faster' : 'Throw'); $('#throw').classList.toggle('soft', flying && !bat);
  const t = $<HTMLButtonElement>('#trick'), sig = `${g.cat}${g.tricks}${trick}`; if (t.dataset.sig !== sig) { t.dataset.sig = sig; t.innerHTML = `${yarnPic(YARN[g.cat])}<span>${c.trick}<small>${g.tricks} left</small></span>`; t.classList.toggle('on', trick); t.setAttribute('aria-pressed', String(trick)); t.disabled = !g.tricks; }
  $('#swap').hidden = g.thrown > 0 || !unlocked(CATS[1].from); const hint = $('#hint'), text = taught === 1 ? 'Drag to turn the aim' : taught === 2 ? 'Now tap Throw' : ''; put('#hint', text); hint.hidden = !text;
}
const turn = (by: number) => { angle = Math.max(-S.STEEP, Math.min(S.STEEP, angle + by)); stale = true; idle = 0; };
function pointAt(x: number, y: number) { if (y < S.FROM.y + 12) return; let lo = -S.STEEP, hi = S.STEEP; const at = (a: number) => { const v = Math.cos(a) * S.SPEED, t = (-v + Math.sqrt(v * v + 2 * S.GRAVITY * (y - S.FROM.y))) / S.GRAVITY; return S.FROM.x + Math.sin(a) * S.SPEED * t; }; lo = -1.25; hi = 1.25; for (let i = 0; i < 24; i++) { const m = (lo + hi) / 2; if (at(m) < x) lo = m; else hi = m; } angle = lo; stale = true; idle = 0; }
function toss() { if (!g || !stage?.ready || g.flight.length || g.over || sheet.open) return; if (S.toss(g, angle, trick)) { trick = false; path = null; idle = 0; taught = 0; reports.note(`throw ${angle.toFixed(3)} at ${g.tick}${g.trick ? ' trick' : ''}`); hear(); hud(); } }
/** The canvas: drag to turn, tap to point. A mouse points as it moves, and throws with a click. */
function listen(canvas: HTMLCanvasElement) {
  let finger = -1, x = 0, y = 0, run = 0, late = 0;
  canvas.addEventListener('pointerdown', e => {
    if (!g || !stage || finger !== -1) return; e.preventDefault(); wake(); idle = 0; finger = e.pointerId; x = e.clientX; y = e.clientY; run = 0; late = performance.now(); try { canvas.setPointerCapture(e.pointerId); } catch { /* fine without */ }
    if (g.flight.length) { if (!S.bat(g)) fast = true; hear(); }
  });
  canvas.addEventListener('pointermove', e => {
    if (!g || !stage || g.flight.length || g.over) return; const [bx, by] = stage.toBoard(e.clientX, e.clientY);
    if (e.pointerType === 'mouse' && finger === -1) { pointAt(bx, by); return; } if (e.pointerId !== finger) return;
    const dx = e.clientX - x, dy = e.clientY - y; run += Math.hypot(dx, dy); x = e.clientX; y = e.clientY; if (run < 7) return; // slow movements turn it less, for fine aiming
    if (e.pointerType === 'mouse') pointAt(bx, by); else { const slow = Math.min(1, 0.35 + Math.abs(dx) / 9); turn(dx * 0.0062 * slow); } if (taught === 1 && run > 40) taught = 2;
  });
  const up = (e: PointerEvent, ok: boolean) => {
    if (e.pointerId !== finger) return; finger = -1; fast = false; if (!g || !stage || !ok || g.over || run >= 7 || performance.now() - late > 600) return; const [bx, by] = stage.toBoard(e.clientX, e.clientY);
    if (g.flight.length) return; if (Math.abs(bx - 200) < 52 && by < 62 && by > -8) { stage.hearts(); play(++pets % 3 ? 'purr' : 'meow'); if (pets >= 3) earn('purr'); return; }
    if (e.pointerType === 'mouse') toss(); else { pointAt(bx, by); play('aim'); if (taught === 1) taught = 2; }
  };
  canvas.addEventListener('pointerup', e => up(e, true)); canvas.addEventListener('pointercancel', e => up(e, false));
}
/** Throw, and the two arrows, which keep turning while held. */
function pad() {
  const t = $('#throw'); let was = false;
  t.addEventListener('pointerdown', () => { wake(); was = !!g?.flight.length; if (!was || !g) return; if (S.bat(g)) hear(); else fast = true; }); for (const k of ['pointerup', 'pointercancel', 'pointerleave']) t.addEventListener(k, () => { fast = false; });
  t.addEventListener('click', () => { if (!was) toss(); was = false; });
  for (const [id, dir] of [['#less', -1], ['#more', 1]] as const) { const b = $(id); let timer = 0; const stop = () => clearInterval(timer); b.addEventListener('pointerdown', () => { wake(); turn(dir * 0.005); play('aim'); stop(); let n = 0; timer = window.setInterval(() => { if (!b.isConnected) return stop(); if (++n > 8) turn(dir * Math.min(0.012, 0.002 + n * 0.0002)); }, 30); }); for (const k of ['pointerup', 'pointercancel', 'pointerleave']) b.addEventListener(k, stop); b.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') turn(dir * 0.005); }); }
}

// ---- The end of a picture ----
function result() {
  if (!g) return; const win = g.over === 'won', mine = Math.max(0, g.balls - help), n = !win ? 0 : mode.kind === 'string' ? 0 : mine >= lv.three ? 3 : mine >= lv.two ? 2 : 1, every = win && g.bulbs.every(b => b.lit), kept = `${g.balls} ${g.balls === 1 ? 'ball' : 'balls'} left`;
  save.lit += g.bulbs.filter(b => b.lit).length; if (win) { save.cats[g.cat] = (save.cats[g.cat] ?? 0) + 1; if (g.nosedNow) earn('nose'); if (g.balls === 0) earn('last-ball'); }
  reports.note(`${g.over}, ${g.balls} balls, ${n} stars`);
  const picture = `<div class="frame p${lv.place}">${small60(lv)}</div>`;
  if (mode.kind === 'string') {
    const run = save.run!; if (win) { const more = gift(run.n); save.run = { seed: run.seed, n: run.n + 1, balls: g.balls + more }; save.best = Math.max(save.best, run.n + 1); keep();
      open(`${picture}<h2>${lv.name}</h2><p class="lead">${kept}, and ${more} more for the next one.</p>${picker('Who throws next?')}<div class="row end"><button data-do="back">Stop here</button><button class="go" data-do="string">Picture ${run.n + 2}</button></div>`, 'won'); } else { save.run = null; keep(); play('out'); open(`<h2>${run.n ? `A string of ${run.n}` : 'A short string'}</h2><p class="lead">${run.n && run.n >= save.best ? 'Your longest yet.' : `Your best is ${save.best}.`} The street is brighter for it.</p>${picker('Who throws?')}<div class="row end"><button data-do="back">Home</button><button class="go" data-do="string">New string</button></div>`, 'lost'); }
    return;
  }
  const slot = mode.kind === 'level' ? mode.n : 0, miss = win ? 0 : (save.misses[slot] ?? 0) + 1;
  if (mode.kind === 'day') save.days[mode.day] = Math.max(save.days[mode.day] ?? 0, n); else if (win) { save.stars[slot] = Math.max(save.stars[slot] ?? 0, n); save.skip = save.skip.filter(s => s !== slot); delete save.misses[slot]; if (every && !save.full.includes(slot)) save.full = [...save.full, slot].sort((a, b) => a - b); if (n === 3 && slot >= 20 && !g.used) earn('plain'); } else save.misses[slot] = miss;
  keep(); const next = mode.kind === 'level' && mode.n < COUNT ? mode.n + 1 : 0;
  if (win) { const last = mode.kind === 'level' && mode.n === COUNT && !has('end'); if (last) { saw('end'); keep(); }
    open(`${picture}<h2>${lv.name}</h2>${stars(n)}<p class="lead">${kept}.${every ? ' And not one bulb left dark!' : n < 3 ? ` Keep ${lv.three} for three stars.` : ''}</p>${next ? picker('Who throws next?') : ''}<div class="row end"><button data-do="again">Again</button>${next ? `<button class="go" data-do="play" data-id="${next}">Next</button>` : `<button class="go" data-do="${last ? 'end' : 'back'}">${last ? 'And then…' : 'Home'}</button>`}</div>${next ? '<button class="link" data-do="back">All pictures</button>' : ''}`, 'won'); [1, 2, 3].slice(0, n).forEach(i => setTimeout(() => play('star'), i * 220)); }
  else { play('out'); const few = S.left(g); open(`<h2>${few <= 2 ? MISSED[0] : MISSED[1 + miss % (MISSED.length - 1)]}</h2><p class="lead">${few === 1 ? 'Only one bulb' : `${few} bulbs`} to go. Nothing is lost.</p>${miss >= 2 && mode.kind === 'level' ? `<p>A little help? It counts just the same.</p><div class="row"><button data-do="extra">Two more balls</button><button data-do="longer">A longer aiming line</button></div>` : ''}${picker('Who throws?')}<div class="row end"><button data-do="back">Home</button><button class="go" data-do="again">Try again</button></div>${miss >= 4 && next && !save.skip.includes(slot) ? '<button class="link" data-do="skip">Leave this one dark for now</button>' : ''}`, 'lost'); }
}
const small60 = (b: Built) => { const by: Record<string, string> = {}; for (const s of b.seeds) by[s.c] = (by[s.c] ?? '') + `M${Math.round(s.x)} ${Math.round(s.y)}h0`; const p = (o: number, w: number) => Object.entries(by).map(([c, d]) => `<path d="${d}" stroke="${COLOURS[c]}" stroke-opacity="${o}" stroke-width="${w}" stroke-linecap="round"/>`).join(''); return `<svg viewBox="10 104 380 372" aria-hidden="true">${p(0.16, 34)}${p(1, 14)}</svg>`; };

// ---- Buttons ----
function act(what: string, id: string) {
  reports.note(`${what} ${id}`); if (what !== 'close') play('click');
  switch (what) {
    case 'close': shut(); break; case 'how': how(); break; case 'cats': cats(); break; case 'progress': progress(); break; case 'tale': tale(Number(id)); break; case 'end': if (g) home(); ending(); break; case 'menu': menu(); break;
    case 'play': if (Number(id) <= opened()) start({ kind: 'level', n: Number(id) }); break; case 'day': start({ kind: 'day', day: today() }); break; case 'string': start({ kind: 'string' }); break;
    case 'again': start(mode, 0, longer); break; case 'extra': start(mode, 2); break; case 'longer': start(mode, 0, true); break; case 'skip': if (mode.kind === 'level') { save.skip = [...save.skip, mode.n].sort((a, b) => a - b); keep(); start({ kind: 'level', n: mode.n + 1 }); } break;
    case 'back': shutTo = null; if (sheet.open) sheet.close(); if (location.hash === '#play') history.back(); else home(); break;
    case 'sound': case 'sound2': save.sound = !save.sound; keep(); if (save.sound) { wake(); setTimeout(() => play('click'), 60); } if (what === 'sound') home(); else menu(); break; case 'music': save.music = !save.music; if (save.music) save.sound = true; keep(); song(lv.place); menu(); break;
    case 'trick': if (g && !g.flight.length && g.tricks) { trick = !trick; stale = true; idle = 0; if (trick) stage?.say(`${catOf(g.cat).trick}!`, 200, 112, 18); hud(); } break;
    case 'swap': open(`${X}<h2>Who throws?</h2>${picker('')}<div class="row end"><button class="go" data-do="close">Ready</button></div>`, '', () => { if (g && g.cat !== save.cat) begin(); }); break;
    case 'cat': if (CATS.some(c => c.id === id && unlocked(c.from))) { save.cat = id as CatId; keep(); const at = sheet.querySelector('.pick'), top = sheet.scrollTop; if (at) at.outerHTML = picker(at.querySelector('span')!.textContent ?? ''); sheet.scrollTop = top; } break;
  }
}
document.addEventListener('click', e => { const b = (e.target as Element).closest?.<HTMLButtonElement>('[data-do]'); if (!b) { if (e.target === sheet && !g?.over) shut(); return; } if (b.disabled) return; wake(); act(b.dataset.do!, b.dataset.id ?? ''); });
document.addEventListener('pointerdown', wake);
sheet.addEventListener('cancel', e => { e.preventDefault(); if (!g?.over) shut(); });
addEventListener('popstate', () => { shutTo = null; if (location.hash !== '#play') home(); });
document.addEventListener('visibilitychange', () => { if (document.hidden) { fast = false; hush(); } else then = performance.now(); });
addEventListener('keydown', e => { if (!g || sheet.open || reports.open) return; const step = e.shiftKey ? 0.004 : 0.02; if (e.key === 'ArrowLeft') turn(-step); else if (e.key === 'ArrowRight') turn(step); else if (e.key === ' ' && !(e.target as Element).closest?.('button')) { e.preventDefault(); wake(); if (g.flight.length) { if (!S.bat(g)) fast = true; } else if (!e.repeat) toss(); } else if (e.key === 'Escape') menu(); });
addEventListener('keyup', e => { if (e.key === ' ') fast = false; });
let sizing = 0; addEventListener('resize', () => { clearTimeout(sizing); sizing = window.setTimeout(() => { if (g) void stage?.fit(g); }, 150); });
for (const k of ['contextmenu', 'dblclick', 'gesturestart']) document.addEventListener(k, e => { if (g) e.preventDefault(); });
document.addEventListener('touchmove', e => { if (g && !sheet.open) e.preventDefault(); }, { passive: false });

// ---- The loop ----
function hear() {
  if (!g || !stage) return;
  for (const e of g.events) {
    stage.show(e);
    if (e.k === 'lit') bulb(e.n); else if (e.k === 'won') finale(); else if (e.k !== 'end' && e.k !== 'out' && e.k !== 'far' && e.k !== 'slip') play(e.k, Math.min(1, e.n / 400) || 0.3);
    if (e.k === 'fetch') { save.fetched++; stage.say(e.n > 1 ? 'Another one!' : g.inRow ? `${['Two', 'Three', 'Four', 'Five'][Math.min(3, g.inRow - 1)]} in a row!` : CHEERS[Math.floor(Math.random() * CHEERS.length)], e.x, S.RIM - 34, 20, '#ffe08a'); bump('#balls'); if (e.n === 2) earn('double'); }
    if (e.k === 'garland') bump('#balls'); if (e.k === 'end') { if (e.n >= 22) earn('garland'); if (g.inRow >= 3) earn('three-in-row'); trick = false; stale = true; idle = 0; }
  }
  g.events.length = 0;
}
const bump = (q: string) => { const e = $(q); e.classList.remove('bump'); void e.offsetWidth; e.classList.add('bump'); };
/** The last bulb, with the ball on its way to it. */
function closing(): boolean { if (!g || g.over || S.left(g) !== 1 || !g.flight.length) return false; const m = g.bulbs.find(b => b.mark && !b.lit)!; return g.flight.some(b => { const dx = m.x - b.x, dy = m.y - b.y, d = Math.hypot(dx, dy); return b.held <= 0 && d < 74 && (dx * b.vx + dy * b.vy) / d > 40; }); }
function tick(now: number) {
  requestAnimationFrame(tick); const dt = Math.min(0.05, (now - then) / 1000); then = now; if (!g || !stage || !stage.ready) return;
  const live = !sheet.open && !reports.open, close = live && closing(); music(live && !g.over); if (!live && frames++ % 6) return; // behind a window, a few pictures a second are enough
  if (live) {
    idle += dt; const long = g.calm > 2.2 && g.flight[0]?.age > 4 && g.flight.every(b => b.held <= 0), rate = g.over === 'won' && stage.won < 0.7 ? 0.25 : close ? 0.3 : fast ? 3.2 : long || (g.over === 'won' && g.flight.length) ? 2.4 : 1; acc += dt * rate;
    while (acc >= S.DT) { acc -= S.DT; S.step(g); if (g.events.length) hear(); }
    if (!g.flight.length && !g.over && (stale || (lv.things.length || lv.tracks.length) && frames % 4 === 0)) { stale = false; path = S.peek(g, angle, trick && g.cat === 'midna' ? 5 : longer ? 2 : 1, trick, trick && g.cat === 'midna' ? 5 : 3); }
    frames++; if (g.over && !g.flight.length) { done += dt; if (done > (g.over === 'won' ? 2.7 : 0.7) && done < 90) { done = 100; hud(); stage.frame(g, dt, { angle, path: null, trick, live, close, idle }); return result(); } }
  }
  stage.frame(g, live ? dt : 0, { angle, path, trick, live, close, idle }); if (live) hud();
}
const updates = startUpdates(import.meta.env.VITE_BUILD, () => (g && !g.over && g.thrown ? ' Updating starts this picture over.' : ''));
const reports = startReports({ game: 'good-fetch', version: import.meta.env.VITE_BUILD, read: () => JSON.stringify(save), apply: text => { Object.assign(save, read(text)); keep(); home(); } });
const feats = startFeats(FEATS, () => save, keep);
function earn(id: string) { setTimeout(() => feats.earn(id), 60); }
// Optional sign-in. Before the address is tidied, because coming back from Google uses it too.
const saves = startSaves({
  game: 'good-fetch', merge, own: ['sound', 'music', 'cat'], started: s => Object.keys(s.stars ?? {}).length > 0, read: () => JSON.stringify(save), busy: () => !!g || (sheet.open && !document.querySelector('#saves')),
  apply: text => { const here = sheet.open; Object.assign(save, read(text)); keep(); if (app.className === 'home') { home(); if (here) progress(); } },
});
after.keep = () => { saves.changed(); setTimeout(() => feats.check(), 60); }; // later, so that the message lies above a window opening now
if (location.hash) history.replaceState(null, '', location.pathname + location.search);
home(); feats.check(); requestAnimationFrame(tick);

if (import.meta.env.DEV) (window as unknown as { qa: unknown }).qa = {
  save, sim: S, game: () => g, stage: () => stage, home, ending, cats, progress, how, menu, tale,
  go: (n: number) => { for (const c of ['place-0', 'place-1', 'place-2', 'place-3', 'place-4', 'place-5', ...CATS.map(c => 'cat-' + c.id), 'dog-0', 'dog-1', 'dog-2', ...Object.keys(NEWS).map(k => 'new-' + k)]) saw(c); start({ kind: 'level', n }); },
  unlock: (n = 60) => { for (let i = 1; i <= n; i++) save.stars[i] = 1 + i % 3; home(); }, throw: (a = angle, t = false) => { angle = a; trick = t; toss(); }, aim: (a: number, t = false) => { angle = a; trick = t; stale = true; },
  light: (leave = 0) => { if (g) { const m = g.bulbs.filter(b => b.mark && !b.lit); for (const b of m.slice(0, m.length - leave)) b.lit = 2; if (stage) stage.dirty = true; } }, win: () => { if (g) { for (const b of g.bulbs) if (b.mark) b.lit = 2; g.over = 'won'; stage!.won = 0; stage!.dirty = true; } }, lose: () => { if (g) { g.balls = 0; g.over = 'out'; } },
};
