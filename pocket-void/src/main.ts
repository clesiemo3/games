// Screens, steering and the loop that joins the rules (game.ts) to the picture (view.ts).
import { Steer, thumb, trail } from './steer.ts';
import { Bot } from './bot.ts';
import { Run, STARS, type Happening } from './game.ts';
import { FEATS } from './feats.ts';
import { HOLES, deeds, earned, holeOf } from './holes.ts';
import { KINDS, STEPS } from './kinds.ts';
import type { Stage } from './layout.ts';
import { DT, type Body } from './physics.ts';
import { hush, play, wakeSound } from './sound.ts';
import { drawMap } from './smallmap.ts';
import { CHAPTERS, COUNT, LIST, daily, hasBombs, stage } from './stages.ts';
import { STICKS, after, keep, read, save, today, unlocked, wonStage } from './store.ts';
import { THEMES } from './themes.ts';
import { View } from './view.ts';
import { startFeats } from '../../shared/feats.ts';
import { startReports } from '../../shared/reports.ts';
import { startUpdates } from '../../shared/updates.ts';
import { startSaves } from '../../shared/saves.ts';
import { hole as joinHole } from '../../shared/merges.ts';

const $ = <T extends HTMLElement>(q: string) => document.querySelector<T>(q)!;
const app = $('#app'), sheet = $<HTMLDialogElement>('#sheet'), pad = $('#pad'), stick = $('#stick'), joy = $('#joy'), tag = $('#tag'), flash = $('#flash'), dusk = $('#dusk');

// ---- Little drawings
const svg = (inner: string, box = 24) => `<svg viewBox="0 0 ${box} ${box}" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${inner}</svg>`;
const STAR = 'M12 2.6l2.9 6 6.5.8-4.8 4.5 1.3 6.5L12 17.2l-5.9 3.2 1.3-6.5L2.6 9.4l6.5-.8z';
const star = (on: boolean, cls = '') => `<svg viewBox="0 0 24 24" class="${cls}" aria-hidden="true"><path d="${STAR}" fill="${on ? '#f7b92f' : '#e0d5c0'}" stroke="${on ? '#c98410' : '#cdbfa5'}" stroke-width="1.4" stroke-linejoin="round"/></svg>`;
const ICON = {
  pause: svg('<path d="M8 5v14M16 5v14" stroke-width="4"/>'), back: svg('<path d="M15 5l-7 7 7 7" stroke-width="3.4"/>'),
  on: svg('<path d="M4 9.5v5h3.5L12 18.5v-13L7.500 9.500z" fill="currentColor"/><path d="M15.500 9a4 4 0 010 6M18 6.500a8 8 0 010 11"/>'), off: svg('<path d="M4 9.5v5h3.500L12 18.500v-13L7.500 9.500z" fill="currentColor"/><path d="M16 9.500l5 5M21 9.500l-5 5"/>'),
  cloud: svg('<path d="M7 18.500h10.200a4.200 4.200 0 0 0 .6-8.350A6 6 0 0 0 6.300 9.700 4.450 4.450 0 0 0 7 18.500z" fill="currentColor"/>'),
  shut: svg('<path d="M6 6l12 12M18 6L6 18" stroke-width="3.4"/>'), lock: svg('<rect x="5" y="11" width="14" height="9.500" rx="2.500" fill="currentColor"/><path d="M8 11V8a4 4 0 018 0v3"/>'), tick: svg('<path d="M5 12.500l4.500 4.500L19 7.500" stroke="#3f8a4c" stroke-width="4"/>'),
  look: svg('<circle cx="10.500" cy="10.500" r="6"/><path d="M15 15l5 5"/>'),
  cup: svg('<path d="M5 9h11v5a5 5 0 01-5 5h-1a5 5 0 01-5-5zM16 10h1.500a2.500 2.500 0 010 5H16M8 3v2.500M12.500 3v2.500"/>'), clock: svg('<circle cx="12" cy="13" r="7.500"/><path d="M12 9v4l2.500 2M9.500 2.500h5"/>'),
};
const time = (s: number) => { s = Math.ceil(s); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; };
const count = (n: number, id: string) => `${n} ${n === 1 ? KINDS[id].name : KINDS[id].many}`;

// ---- State
type Screen = 'home' | 'stages' | 'holes' | 'play';
let screen: Screen = 'home', run: Run, bot: Bot | null = null, number = 0, day = '', paused = false, moving = false, view: View;
let eatenHere = 0, ending = 0, tagT = 0, tagAt: { x: number; y: number; z: number } | null = null, hud: { clock: HTMLElement; size: HTMLElement; ring: SVGCircleElement; cards: Map<string, HTMLElement> } | null = null, shown = '';
const keys = new Set<string>();

function dots() { stopDrag(); keys.clear(); }
/** Adds a step for the phone's Back button when leaving the title. */
function go(to: Screen) { if (screen === 'play') handOver(); if (screen === 'home' && to !== 'home') history.pushState({ pv: 1 }, ''); screen = to; dots(); }

// ---- Title, with a quiet game playing itself behind
function demo() {
  const open = LIST.filter(l => unlocked(save, l.n)).length, n = [2, 5, 9, 14, 17, 22, 28, 33].filter(k => k <= Math.max(2, open)).at(-1)!;
  run = new Run(stage(n), {}, true); bot = new Bot(run, 0.55); view.zoom = 1.12; view.lift = 0.9; view.load(run, holeNow().id);
}
const holeNow = () => { const h = holeOf(save.hole); return h.goal === 0 || earned(h, deeds(save)) ? h : HOLES[0]; };
const nextUp = () => LIST.find(l => !wonStage(save, l.n))?.n ?? 0;
function home(fresh = true) {
  go('home'); closeSheet(); hud = null; tag.hidden = true; paused = false; stick.hidden = true;
  if (fresh || !bot) demo();
  const n = nextUp(), done = save.daily.includes(today());
  app.innerHTML = `<section id="home"><div style="display:grid;justify-items:center"><h1>Pocket<br>V<span class="o"></span>id</h1><p class="tag">A small hole with a big appetite</p></div>
    <div class="menu"><button class="big go" data-do="play">${n ? (n === 1 ? 'Play' : `Play stage ${n}`) : 'Play again'}</button>
    <div class="pair"><button class="big" data-do="stages">Stages</button><button class="big" data-do="holes">Holes</button></div>
    <button class="big" data-do="daily">Stage of the day ${done ? ICON.tick.replace('<svg', '<svg width="24" height="24"') : ''}</button>
    <div class="small"><a class="round all" href="https://clesiemo3.com/games/"><span aria-hidden="true">‹</span> All games</a><button class="round" data-do="progress" aria-label="Your progress and sign-in">${ICON.cloud}</button>${soundButton()}</div></div></section>`;
  saves.changed();
}
function progress() { open(`<h2>Your progress</h2><div id="saves"><p>Your progress is saved on this device only.</p></div><div id="feats"></div><div id="report"></div><div id="version"></div><div class="menu"><button class="big go" data-do="close">Done</button></div>`); saves.panel($('#saves')); feats.panel($('#feats')); trouble(); }
/** "Report a problem" and the version, in the window that is open. */
function trouble(back?: () => void) { reports.panel($('#report'), closeSheet, back); updates.panel($('#version')); }
const soundButton = () => `<button class="round" data-do="sound" aria-label="Sound ${save.sound ? 'on' : 'off'}">${save.sound ? ICON.on : ICON.off}</button>`;
const modeSwitch = () => `<div class="switch" role="group" aria-label="Pace"><button data-do="timed" aria-pressed="${!save.relaxed}">Timed</button><button data-do="relaxed" aria-pressed="${save.relaxed}">Relaxed</button></div>
  <p class="note">${save.relaxed ? 'No clock and no stars. Take all day.' : 'Beat the clock. Time left over earns stars.'}</p>`;

function stages() {
  go('stages'); closeSheet(); hud = null;
  const d = deeds(save), next = nextUp();
  app.innerHTML = `<section class="page"><div class="head"><button class="round" data-do="home" aria-label="Back">${ICON.back}</button><h1>Stages</h1><span class="sum" aria-label="${d.stars} of ${COUNT * 3} stars">${star(true)}${d.stars}/${COUNT * 3}</span></div>${modeSwitch()}
    ${CHAPTERS.map(c => ({ ...THEMES[c.theme], ...c })).map(t => `<div class="theme" style="background:${t.name === 'The Long Way Round' ? '#f0c2a4' : t.sky};color:${t.theme === 'market' ? '#fff3e0' : '#2a2440'}"><h2>${t.name}</h2><p>${t.line}</p><div class="tiles">${LIST.slice(t.from - 1, t.to).map(l => {
      const open = unlocked(save, l.n), n = save.stars[l.n] ?? 0;
      return `<button class="tile${l.n === next ? ' next' : ''}" data-stage="${l.n}" ${open ? '' : 'disabled'} aria-label="Stage ${l.n}, ${l.name}${l.search ? ', a big map' : ''}${open ? n ? `, ${n} stars` : wonStage(save, l.n) ? ', won relaxed' : '' : ', locked'}">${open ? `${l.n}<span class="stars">${n || !save.calm.includes(String(l.n)) ? [1, 2, 3].map(i => star(i <= n)).join('') : ICON.cup.replace('<svg', '<svg style="color:#2f9c92"')}</span>` : ICON.lock}${l.search ? `<i class="look">${ICON.look}</i>` : ''}</button>`;
    }).join('')}</div></div>`).join('')}</section>`;
  app.querySelector('.next')?.scrollIntoView({ block: 'center' });
}
function holes() {
  go('holes'); closeSheet(); hud = null;
  const d = deeds(save), now = holeNow().id;
  app.innerHTML = `<section class="page"><div class="head"><button class="round" data-do="home" aria-label="Back">${ICON.back}</button><h1>Holes</h1><span class="sum">${HOLES.filter(h => earned(h, d)).length}/${HOLES.length}</span></div><div class="holes">${HOLES.map(h => {
    const ok = earned(h, d), got = Math.min(h.goal, h.done(d));
    return `<button class="hole${ok ? '' : ' shut'}${h.id === now ? ' on' : ''}" data-hole="${h.id}" aria-pressed="${h.id === now}" ${ok ? '' : 'aria-disabled="true"'}><img src="${view.picture(h.id, true, 200)}" alt=""><span><h2>${h.name}${h.id === now ? ICON.tick : ''}</h2><p>${h.twist}</p>${ok ? '' : `<p class="how">${h.how}: ${got}/${h.goal}</p><div class="meter"><i style="width:${got / h.goal * 100}%"></i></div>`}</span></button>`;
  }).join('')}</div></section>`;
}

// ---- Playing
const card = (id: string, n: number, done = false) => `<div class="need${done ? ' done' : ''}" data-id="${id}" aria-label="${done ? KINDS[id].many + ' done' : count(n, id)}"><img src="${view.picture(id)}" alt=""><b>${done ? ICON.tick : n}</b></div>`;
// One canvas for the small map and one for the pause window, for good: Safari is slow to free them, and refuses new ones when too many wait.
const chart = document.createElement('canvas'), bigChart = document.createElement('canvas'); chart.setAttribute('aria-label', 'Small map'); bigChart.id = 'chart'; bigChart.setAttribute('aria-label', 'Map of what you have seen');
function begin(s: Stage, n: number, date = '') {
  go('play'); closeSheet(); number = n; day = date; bot = null; paused = false; moving = false; eatenHere = 0; ending = 0; shown = ''; tag.hidden = true;
  reports.note(`${n ? `stage ${n}` : `day ${date}`}, hole ${holeNow().id}${save.relaxed ? ', relaxed' : ''}, ${touch ? `joystick ${save.stick}` : 'mouse'}`);
  run = new Run(s, holeNow().perk, save.relaxed); view.zoom = 1; view.lift = 0; view.load(run, holeNow().id);
  app.innerHTML = `<div id="hud"><div class="bar"><button class="round" data-do="pause" aria-label="Pause">${ICON.pause}</button><div id="clock" role="timer"></div>
    <div id="size"><svg viewBox="0 0 56 56"><circle cx="28" cy="28" r="25" fill="#2a2440" stroke="#5b5478" stroke-width="6"/><circle class="fill" cx="28" cy="28" r="25" fill="none" stroke="#f2b63c" stroke-width="6" stroke-linecap="round" pathLength="100" stroke-dasharray="0 100"/></svg><b></b></div></div>
    <div class="cards${Object.keys(s.need).length > 4 ? ' many' : ''}">${Object.entries(s.need).map(([id, k]) => card(id, k)).join('')}</div>${mine().length > 1 ? `<button id="wear" data-do="pick" aria-label="${holeNow().name}. Change hole"><img src="${view.picture(holeNow().id, true, 200)}" alt=""><span>${holeNow().name}<small>Change hole</small></span></button>` : ''}</div>${s.search ? '<div id="map"><p></p></div>' : ''}
    <div id="hint"><h2>${n ? `${n}. ` : ''}${s.name}</h2><p>${n !== 1 ? '' : touch ? (save.stick === 'free' ? 'Put your thumb anywhere and slide to steer. ' : 'Slide your thumb in the circle to steer. ') : 'Click where to go, or hold to keep moving. '}${s.tip}</p></div>${n === 1 && !save.taught && !touch ? '<div id="teach"><i></i></div>' : ''}`;
  app.classList.toggle('fingers', touch); joy.classList.toggle('teach', n === 1 && !save.taught);
  hud = { clock: $('#clock'), size: $('#size'), ring: document.querySelector('#size .fill')!, cards: new Map([...app.querySelectorAll<HTMLElement>('.need')].map(e => [e.dataset.id!, e])) };
  noted.clear(); bitesAt.length = 0; pullBites = -1; zone = ''; mapT = 0; if (s.search) { const e = chart, k = Math.min(84 / s.w, 112 / s.d); e.style.width = `${s.w * k}px`; e.style.height = `${s.d * k}px`; const w = Math.round(s.w * k * 2), h = Math.round(s.d * k * 2); if (e.width !== w || e.height !== h) { e.width = w; e.height = h; } $('#map').prepend(e); }
  drawHud();
}
// Big maps
const noted = new Set<Body>(); let zone = '', zoneT = 0, mapT = 0;
function chartHud(dt: number) {
  const s = run.stage, e = document.querySelector<HTMLCanvasElement>('#map canvas');
  dusk.hidden = !s.dim || screen !== 'play';
  if (!dusk.hidden) { const h = run.hole, at = view.onScreen(h.x, 0, h.z), side = Math.round(view.onScreen(h.x + run.sight[0], 0, h.z).x - at.x); dusk.style.setProperty('--r', `${side}px`); dusk.style.setProperty('--y', `${Math.round(at.y)}px`); }
  if (!e || !hud) return;
  if ((zoneT -= dt) < 0) document.querySelector('#map p')?.classList.remove('on');
  if ((mapT -= dt) > 0) return; mapT = 0.2;
  const th = THEMES[s.theme]; drawMap(e, run, th.sky, th.wallLook === 'snow' ? '#7f9cc0' : th.wall[1], noted);
  const here = s.zones?.find(z => Math.abs(run.hole.x - z.x) < z.w / 2 && Math.abs(run.hole.z - z.z) < z.d / 2)?.name ?? '';
  if (here !== zone) { zone = here; zoneT = 3; const p = document.querySelector('#map p')!; p.textContent = here; p.classList.add('on'); }
}
// Special achievements met during play are handed over at the end of the run, so the message never covers the clock.
const met = new Set<string>(), bitesAt: number[] = []; let pullBites = -1;
function handOver() { for (const id of met) feats.earn(id); met.clear(); }
const mine = () => { const d = deeds(save); return HOLES.filter(h => earned(h, d)); };
/** Changing holes before the first move. Choosing one sets the same stage up again, as its twist counts from the start. */
function pick() {
  if (screen !== 'play' || moving || run.over || sheet.open) return;
  dots(); const now = holeNow().id;
  open(`<div id="pick"><div class="head"><h2 tabindex="-1">Choose a hole</h2><button class="round" data-do="close" aria-label="Close">${ICON.shut}</button></div><div class="holes">${mine().map(h => `<button class="hole${h.id === now ? ' on' : ''}" data-hole="${h.id}" aria-pressed="${h.id === now}"><img src="${view.picture(h.id, true, 200)}" alt=""><span><h2>${h.name}${h.id === now ? ICON.tick : ''}</h2><p>${h.twist}</p></span></button>`).join('')}</div></div>`);
  sheet.querySelector('h2')!.focus({ preventScroll: true }); sheet.scrollTop = 0;
}
const picking = () => sheet.open && !!sheet.querySelector('#pick');
const again = () => (day ? begin(daily(day), 0, day) : begin(stage(number), number));
function drawHud() {
  if (!hud) return;
  const h = run.hole, clock = run.relaxed ? 'Relaxed' : time(run.time), now = `${clock}|${h.size}|${run.progress.toFixed(2)}`;
  if (now === shown) return; shown = now;
  hud.clock.textContent = clock; hud.clock.style.fontSize = run.relaxed ? '20px' : '';
  hud.clock.classList.toggle('low', !run.relaxed && run.time <= 10 && moving && !run.over);
  hud.size.querySelector('b')!.innerHTML = `<small>${h.size >= run.most ? 'max' : 'size'}</small>${h.size}`;
  hud.ring.style.strokeDasharray = `${run.progress > 0.01 ? run.progress * 100 : 0} 100`; hud.ring.style.opacity = run.progress > 0.01 ? '1' : '0';
}
const bump = (e: HTMLElement | undefined, cls: string, ms: number) => { if (!e) return; e.classList.remove(cls); void e.offsetWidth; e.classList.add(cls); setTimeout(() => e.classList.remove(cls), ms); };
function label(text: string, x: number, y: number, z: number, secs = 1.3) { tag.textContent = text; tag.hidden = false; tagT = secs; tagAt = { x, y, z }; }
const buzz = (ms: number | number[]) => { try { if (save.sound) navigator.vibrate?.(ms); } catch { /* not on this phone */ } };

function happened(h: Happening) {
  view.happen(h);
  if (!hud) return; // the title screen plays without a sound
  const hole = run.hole;
  if (h.t !== 'eat' && h.t !== 'land') reports.note(`${h.t}${'id' in h ? ' ' + h.id : ''}, size ${hole.size}, at ${hole.x.toFixed(1)} ${hole.z.toFixed(1)}, ${run.left} to go, ${Math.round(run.time)} s`);
  if (h.t === 'eat') {
    eatenHere++; play(h.target ? 'target' : 'eat', KINDS[h.id].size);
    if (run.perk.surge && run.bites >= run.perk.surge - 3) play('ready', run.bites - run.perk.surge + 4);
    bitesAt.push(run.clock); while (run.clock - bitesAt[0] > 1) bitesAt.shift(); if (bitesAt.length >= 15) met.add('avalanche');
    if (run.magnet <= 0) pullBites = -1; else if (pullBites >= 0 && ++pullBites >= 12) met.add('big-pull');
    const c = hud.cards.get(h.id);
    if (h.target && c) { const n = run.need[h.id]; c.querySelector('b')!.innerHTML = n ? String(n) : ICON.tick; if (!n) c.classList.add('done'); c.setAttribute('aria-label', n ? count(n, h.id) : `${KINDS[h.id].many} done`); bump(c, 'pop', 250); }
  }
  if (h.t === 'land') play('land', h.hard);
  if (h.t === 'bomb') { play(h.forgiven ? 'saved' : 'bomb'); buzz([60, 40, 60]); if (!h.forgiven) bump(flash, 'on', 600); label(h.forgiven ? 'Bounced off!' : h.cost ? `Bomb! −${h.cost} seconds` : 'Bomb!', hole.x, 1, hole.z, 1.6); if (h.cost) bump(hud.clock, 'loss', 700); }
  if (h.t === 'grow') { play('grow'); buzz(20); bump(hud.size, 'pop', 450); label(`Size ${h.size}!`, hole.x, 1, hole.z, 1.1); }
  if (h.t === 'blocked') { play('blocked'); if (run.stage.search && run.wanted(h.body)) noted.add(h.body); label(KINDS[h.id].size > run.most ? 'Too big for this place' : `Needs size ${KINDS[h.id].size}`, h.body.x, KINDS[h.id].h, h.body.z); }
  if (h.t === 'gate') { play('gate'); }
  if (h.t === 'clock') { play('clock'); label('+8 seconds', hole.x, 1, hole.z, 1.4); if (!run.relaxed) bump(hud.clock, 'gain', 700); }
  if (h.t === 'surge') { pullBites = 0; play('magnet'); buzz(25); label('Pull!', hole.x, 1, hole.z, 1.1); }
  if (h.t === 'found') { play('found'); label(`${KINDS[h.id].name[0].toUpperCase()}${KINDS[h.id].name.slice(1)}!`, hole.x, 1, hole.z, 1.5); }
  if (h.t === 'aid') label('Try this way', hole.x, 1, hole.z, 2.2);
  if (h.t === 'magnet') { pullBites = -1; play('magnet'); label('Magnet!', hole.x, 1, hole.z, 1.4); }
  if (h.t === 'done') { dots(); play(h.won ? 'win' : 'lose'); ending = h.won ? 1.15 : 0.7; finish(h.won); }
}
let result: { stars: number; fresh: string[]; best: boolean } = { stars: 0, fresh: [], best: false };
function finish(won: boolean) {
  save.eaten += eatenHere; eatenHere = 0;
  result = { stars: run.stars, fresh: [], best: false };
  if (won) {
    if (run.stage.search && number >= 23 && !run.aided) met.add('nose');
    if (run.stage.search && run.explored > 0.999) met.add('every-corner');
    if (!run.relaxed && number === 20 && run.stars === 3 && run.plain) met.add('plain');
    if (!run.relaxed && number === 12 && !run.clocks) met.add('no-clocks');
    if (!run.relaxed && run.time < 1) met.add('late');
  } else if (!run.eaten && !run.bombs) met.add('diet');
  if (won) {
    if (day) { if (!save.daily.includes(day)) save.daily.push(day); }
    else {
      const n = String(number);
      if (run.relaxed) { if (!save.calm.includes(n)) save.calm.push(n); }
      else { result.best = run.time > (save.best[n] ?? -1) && save.best[n] !== undefined; save.stars[n] = Math.max(save.stars[n] ?? 0, run.stars); save.best[n] = Math.max(save.best[n] ?? 0, Math.floor(run.time)); }
      if (!run.bombs && hasBombs(run.stage) && !save.clean.includes(n)) save.clean.push(n);
      if (number === 1) save.taught = true;
    }
  }
  const d = deeds(save); result.fresh = HOLES.filter(h => earned(h, d) && !save.seen.includes(h.id)).map(h => h.id); save.seen.push(...result.fresh);
  keep(); handOver();
}
function open(html: string) { sheet.innerHTML = html; if (!sheet.open) sheet.showModal(); sheet.querySelector<HTMLElement>('.go')?.focus({ preventScroll: true }); sheet.scrollTop = 0; }
function closeSheet() { if (sheet.open) sheet.close(); }
function ended() {
  const gifts = result.fresh.map(id => { const h = holeOf(id); return `<div class="gift"><img src="${view.picture(id, true, 200)}" alt=""><span><b>New hole: ${h.name}</b><br>${h.twist}</span><button class="big" data-gift="${id}" aria-pressed="false" aria-label="Use ${h.name}">Use it</button></div>`; }).join('');
  if (run.over === 'won') {
    const last = !day && number === COUNT, share = Math.round(run.time / run.total * 100);
    open(`<h2>${last ? 'That was everything!' : ['All swallowed!', 'Gulp!', 'Not a crumb left!', 'Down the hatch!'][Math.floor(run.clock) % 4]}</h2>
      ${run.relaxed ? '<p>Nicely done, at your own pace.</p>' : `<div class="prize" role="img" aria-label="${result.stars} stars">${[1, 2, 3].map(i => star(i <= result.stars, i <= result.stars ? 'won' : '')).join('')}</div>
      <p>${time(run.time)} left${result.best ? ', your best yet' : ''}.${result.stars < 3 ? ` ${result.stars === 2 ? 'Three' : 'Two'} stars needs ${time(run.total * STARS[result.stars === 2 ? 0 : 1])}.` : ''}</p>`}${gifts}
      <div class="menu">${!day && !last ? '<button class="big go" data-do="next">Next stage</button>' : '<button class="big go" data-do="home">Done</button>'}<div class="pair"><button class="big" data-do="again">Again</button><button class="big" data-do="stages">Stages</button></div></div>`);
    if (!run.relaxed) for (let i = 1; i <= result.stars; i++) setTimeout(() => { if (sheet.open) play('star', i); }, i * 250);
    void share;
  } else {
    const left = Object.entries(run.need).filter(([, n]) => n > 0);
    open(`<h2>Time’s up</h2><p>${run.left <= 3 ? 'So close! Only these were left:' : 'Still on the menu:'}</p><div class="cards">${left.map(([id, n]) => card(id, n)).join('')}</div>${gifts}
      <div class="menu"><button class="big go" data-do="again">Try again</button><div class="pair"><button class="big" data-do="calm">No clock</button><button class="big" data-do="stages">Stages</button></div></div>`);
  }
}
const sideNote = () => `Joystick: ${save.stick === 'free' ? 'wherever your thumb lands' : 'stays in one place'}`;
const sideSwitch = () => `<div id="side"><p>${sideNote()}</p><div class="switch four" role="group" aria-label="Joystick position">${STICKS.map(k => `<button data-side="${k}" aria-pressed="${save.stick === k}">${k[0].toUpperCase() + k.slice(1)}</button>`).join('')}</div></div>`;
function pause() {
  if (screen !== 'play' || run.over || sheet.open || reports.open) return;
  paused = true; dots();
  open(`<h2>Paused</h2><p>${number ? `${number}. ` : ''}${run.stage.name}</p>${run.stage.search ? '<i id="spot"></i>' : ''}<div class="menu"><button class="big go" data-do="resume">Carry on</button><div class="pair"><button class="big" data-do="again">Restart</button><button class="big" data-do="stages">Stages</button></div>${touch ? sideSwitch() : ''}<div class="small">${soundButton()}</div></div><div id="report"></div><div id="version"></div>`);
  trouble(pause); handOver();
  const e = bigChart, s = run.stage, th = THEMES[s.theme], high = Math.round(600 * s.d / s.w); if (s.search) { document.querySelector('#spot')!.replaceWith(e); if (e.width !== 600 || e.height !== high) { e.width = 600; e.height = high; } e.style.aspectRatio = `${s.w} / ${s.d}`; drawMap(e, run, th.sky, th.wallLook === 'snow' ? '#7f9cc0' : th.wall[1], noted, true); }
}
const resume = () => { paused = false; closeSheet(); };

const acts: Record<string, () => void> = {
  play: () => { const n = nextUp() || 1; begin(stage(n), n); }, stages, holes, home: () => home(screen === 'play'), daily: () => begin(daily(today()), 0, today()),
  progress, close: closeSheet, pick, pause, resume, again, next: () => begin(stage(number + 1), number + 1), calm: () => { save.relaxed = true; keep(); again(); },
  timed: () => { save.relaxed = false; keep(); stages(); }, relaxed: () => { save.relaxed = true; keep(); stages(); },
  sound: () => { save.sound = !save.sound; keep(); if (save.sound) wakeSound(); else hush(); document.querySelectorAll('[data-do=sound]').forEach(b => { b.outerHTML = soundButton(); }); },
};
document.addEventListener('click', e => {
  const b = (e.target as Element).closest<HTMLElement>('button'); if (!b) return;
  wakeSound();
  if (Object.keys(b.dataset).length) reports.note(Object.entries(b.dataset).flat().join(' '));
  if (b.dataset.do) { play('tap'); acts[b.dataset.do]?.(); }
  else if (b.dataset.side) { play('tap'); save.stick = STICKS.find(k => k === b.dataset.side)!; keep(); sheet.querySelector('#side p')!.textContent = sideNote(); sheet.querySelectorAll<HTMLElement>('[data-side]').forEach(o => o.setAttribute('aria-pressed', String(o === b))); }
  else if (b.dataset.gift) { // a hole just won, put on from the finished window; its twist counts from the next stage
    play('tap'); save.hole = b.dataset.gift; keep(); view.wear(save.hole);
    sheet.querySelectorAll<HTMLElement>('[data-gift]').forEach(o => { const on = o === b, name = holeOf(o.dataset.gift!).name; o.setAttribute('aria-pressed', String(on)); o.setAttribute('aria-label', on ? `Using ${name}` : `Use ${name}`); o.innerHTML = on ? `${ICON.tick}In use` : 'Use it'; });
  }
  else if (b.dataset.stage) { play('tap'); const n = Number(b.dataset.stage); begin(stage(n), n); }
  else if (b.dataset.hole) { const h = holeOf(b.dataset.hole); if (!earned(h, deeds(save))) { play('blocked'); return; } play('tap'); if (picking()) { if (h.id === holeNow().id) closeSheet(); else { save.hole = h.id; keep(); again(); } return; } save.hole = h.id; keep(); view.wear(h.id); const y = app.querySelector('.page')!.scrollTop; holes(); app.querySelector('.page')!.scrollTop = y; }
});
sheet.addEventListener('cancel', e => { e.preventDefault(); if (paused) resume(); else if (screen === 'home' || picking()) closeSheet(); });
addEventListener('popstate', () => {
  if (picking()) { history.pushState({ pv: 1 }, ''); closeSheet(); }
  else if (screen === 'play' && !sheet.open && !run.over) { history.pushState({ pv: 1 }, ''); pause(); }
  else if (screen === 'play') { screen = 'home'; stages(); }
  else if (screen !== 'home') home(false);
});

// ---- Steering: the hole stays mid-screen. Fingers use the joystick, so the hand never covers the game. A mouse points at the ground: hold to travel, click to go to that spot.
const hand = new Steer(); let finger = -1, fx = 0, fy = 0, touch = matchMedia('(pointer: coarse)').matches, middle = { x: 0, y: 0, r: 1 };
const GRAB = 1.35; // a thumb landing just outside the circle still counts
addEventListener('pointerdown', e => { if (finger === -1) touch = e.pointerType !== 'mouse'; }, true);
function stopDrag() { finger = -1; hand.clear(); stick.hidden = joy.hidden = true; }
pad.addEventListener('pointerdown', e => {
  wakeSound();
  if (screen !== 'play' || paused || run.over || finger !== -1 || e.button > 0) return;
  e.preventDefault();
  if (touch) {
    joy.hidden = false; joy.dataset.side = save.stick; joy.classList.remove('loose'); const b = joy.getBoundingClientRect(); middle = { x: b.x + b.width / 2, y: b.y + b.height / 2, r: b.width / 2 };
    if (save.stick === 'free') { middle.x = e.clientX; middle.y = e.clientY; }
    else if (Math.hypot(e.clientX - middle.x, e.clientY - middle.y) > middle.r * GRAB) return;
    hand.clear();
  } else hand.press();
  finger = e.pointerId; fx = e.clientX; fy = e.clientY; keys.clear();
  try { pad.setPointerCapture(e.pointerId); } catch { /* a pretend finger */ }
  if (!touch && !moving) started(); else begun();
});
addEventListener('pointermove', e => { if (e.pointerId === finger) { fx = e.clientX; fy = e.clientY; if (touch) { if (save.stick === 'free') trail(middle, fx, fy); begun(); } } });
const pushed = () => (finger === -1 ? { x: 0, z: 0 } : thumb((fx - middle.x) / middle.r, (fy - middle.y) / middle.r));
/** Resting a thumb on the joystick does not start the clock: only steering does. */
function begun() { const p = pushed(); if (!moving && (p.x || p.z)) started(); }
addEventListener('pointerup', e => { if (e.pointerId === finger) { finger = -1; if (!touch) hand.lift(view.spotAt(e.clientX, e.clientY), run.stage.w, run.stage.d); } });
for (const t of ['pointercancel', 'lostpointercapture'] as const) addEventListener(t, e => { if (e.pointerId === finger) stopDrag(); });
/** The joystick for fingers. For a mouse, a ring under the pointer or on the spot the hole is travelling to. */
function ring() {
  const free = save.stick === 'free';
  joy.hidden = !touch || screen !== 'play' || !!run.over || (free && moving && finger === -1); // a floating one waits at the bottom only until the first move
  if (!joy.hidden) {
    joy.dataset.side = save.stick; joy.classList.toggle('loose', free && finger !== -1); joy.style.setProperty('--x', `${middle.x}px`); joy.style.setProperty('--y', `${middle.y}px`);
    const x = fx - middle.x, y = fy - middle.y, k = finger === -1 ? 0 : Math.min(1, middle.r * 0.62 / (Math.hypot(x, y) || 1)); // the knob stays inside
    joy.classList.toggle('held', finger !== -1); (joy.firstElementChild as HTMLElement).style.transform = `translate(${x * k}px, ${y * k}px)`;
  }
  const g = hand.goal, p = screen !== 'play' || run.over || touch ? null : finger !== -1 ? { x: fx, y: fy } : g ? view.onScreen(g.x, 0, g.z) : null;
  stick.hidden = !p; if (p) stick.style.transform = `translate(${p.x}px, ${p.y}px)`;
}
/** The clock only starts once the player moves. */
function started() { moving = true; setTimeout(() => document.querySelector('#hint')?.classList.add('away'), number === 1 ? 2600 : 1900); document.querySelector('#teach')?.remove(); document.querySelector('#wear')?.remove(); joy.classList.remove('teach'); }
const KEYS: Record<string, [number, number]> = { ArrowLeft: [-1, 0], KeyA: [-1, 0], ArrowRight: [1, 0], KeyD: [1, 0], ArrowUp: [0, -1], KeyW: [0, -1], ArrowDown: [0, 1], KeyS: [0, 1] };
addEventListener('keydown', e => {
  if (screen !== 'play') return;
  if (e.code === 'Escape' || e.code === 'KeyP') { if (sheet.open) { if (paused && e.code === 'KeyP') resume(); } else { e.preventDefault(); pause(); } return; }
  if (KEYS[e.code] && !sheet.open) { e.preventDefault(); keys.add(e.code); if (!moving) started(); }
});
addEventListener('keyup', e => keys.delete(e.code));
addEventListener('blur', () => { keys.clear(); });
document.addEventListener('visibilitychange', () => { if (document.hidden) { pause(); if (eatenHere) { save.eaten += eatenHere; eatenHere = 0; } keep(); hush(); } else last = 0; });
addEventListener('contextmenu', e => e.preventDefault());
for (const t of ['gesturestart', 'dblclick']) document.addEventListener(t, e => e.preventDefault());
addEventListener('resize', () => view.resize());

// ---- The loop
let last = 0, owed = 0, ticked = 0, auto: Bot | null = null; const times: number[] = [], works: number[] = [];
function loop(now: number) {
  requestAnimationFrame(loop);
  if (screen !== 'play') dusk.hidden = true;
  const raw = last ? (now - last) / 1000 : 0, begun = performance.now(); last = now;
  if (screen === 'stages' || screen === 'holes') return; // nothing of the game is in sight
  const dt = Math.min(raw, 0.066);
  if (!paused && (bot || moving || auto || run.over) && !view.lost) {
    owed += dt;
    // 60 and 120 pictures a second come out as whole steps: do not let tiny timing noise cause a stutter.
    let n = Math.floor(owed / DT + 0.08); owed = Math.max(0, owed - n * DT); n = Math.min(n, 8);
    if (keys.size) hand.clear();
    let { x, z } = !hud || run.over ? { x: 0, z: 0 } : touch ? pushed() : hand.way(dt, run.hole, finger !== -1 ? view.spotAt(fx, fy) : null); for (const k of keys) { x += KEYS[k][0]; z += KEYS[k][1]; }
    const mine = run;
    for (let i = 0; i < n; i++) {
      if (bot) bot.step(); else if (auto && !run.over) auto.step(); else run.step(x, z);
      for (const h of run.happenings.splice(0)) happened(h);
      if (run !== mine) break;
    }
    if (bot && run.over && (ending += dt) > 2) { ending = 0; demo(); }
    if (hud && run.over && ending > 0 && (ending -= dt) <= 0) ended();
    if (hud && !run.relaxed && !run.over && run.time <= 5 && Math.ceil(run.time) !== ticked) { ticked = Math.ceil(run.time); play('tick'); }
  }
  view.frame(raw, Math.max(0, Math.min(1, owed / DT)));
  drawHud(); ring(); chartHud(raw);
  if (tagT > 0 && tagAt) { tagT -= dt; const p = view.onScreen(tagAt.x, tagAt.y, tagAt.z), half = tag.offsetWidth / 2 + 8; tag.style.transform = `translate(${Math.max(half, Math.min(innerWidth - half, p.x))}px, ${Math.max(190, p.y - 46)}px) translateX(-50%)`; tag.hidden = tagT <= 0; }
  if (import.meta.env.DEV) { times.push(raw * 1000); works.push(performance.now() - begun); if (times.length > 600) { times.shift(); works.shift(); } }
}

const current = () => { save.eaten += eatenHere; eatenHere = 0; return JSON.stringify(save); };
const updates = startUpdates(import.meta.env.VITE_BUILD, () => (screen === 'play' && !run.over ? ' Updating starts this stage again.' : ''));
const reports = startReports({ game: 'pocket-void', version: import.meta.env.VITE_BUILD, read: current, apply: text => { eatenHere = 0; Object.assign(save, read(text)); keep(); home(); } });
// Optional sign-in.
const saves = startSaves({
  game: 'pocket-void', merge: joinHole, own: ['sound', 'relaxed', 'stick'],
  started: s => s.eaten > 0,
  read: current,
  busy: () => screen === 'play' || !view,
  apply: text => {
    const here = sheet.open; Object.assign(save, read(text)); keep();
    if (screen === 'home') { home(); if (here) progress(); } else if (screen === 'stages') stages(); else holes();
  },
});
const feats = startFeats(FEATS, () => save, keep);
after.keep = () => { feats.check(); saves.changed(); };

function start() {
  try { view = new View($<HTMLCanvasElement>('#view')); }
  catch { app.innerHTML = '<section class="page"><h1>Pocket Void</h1><p>This browser could not start 3D drawing (WebGL). Closing other tabs, or another browser, may help.</p></section>'; return; }
  view.onLost = () => { reports.note('graphics memory lost'); if (screen === 'play') pause(); };
  view.onBack = () => { last = 0; };
  history.replaceState({ pv: 0 }, '');
  home(); feats.check(); requestAnimationFrame(loop);
}
start();

if (import.meta.env.DEV) {
  const mid = (a: number[], q: number) => [...a].sort((x, y) => x - y)[Math.floor(a.length * q)] ?? 0;
  Object.assign(window, { qa: {
    go: (n: number, relaxed = false) => { save.relaxed = relaxed; begin(stage(n), n); }, daily: (d = today()) => begin(daily(d), 0, d),
    auto: (on = true) => { auto = on ? new Bot(run) : null; if (on && !moving) started(); },
    skip: (secs: number) => { const b = new Bot(run); for (let i = 0; i < secs * 120 && !run.over; i++) { b.step(); for (const h of run.happenings.splice(0)) happened(h); } },
    win: () => run.end(true), lose: () => run.end(false), run: () => run, view: () => view, save: () => save, wear: (id: string) => { save.hole = id; view.wear(id); },
    all: () => { for (let n = 1; n <= COUNT; n++) save.stars[n] = 1 + n % 3; save.eaten = 900; save.clean = ['4', '5', '6', '7', '8']; },
    at: (x: number, z: number, size = 0) => { const h = run.hole; h.x = run.ox = x; h.z = run.oz = z; if (size) { h.size = size; run.xp = STEPS[size - 1]; for (let i = 0; i < 90; i++) run.step(0, 0); run.happenings.length = 0; } }, see: () => { run.seen.fill(1); },
    poster: async (icon = false) => (await import('./poster.ts')).poster(view, icon),
    state: () => ({ screen, number, time: run.time, size: run.hole.size, need: run.need, over: run.over, awake: run.world.bodies.filter(b => b.awake).length, x: run.hole.x, z: run.hole.z }),
    speed: () => ({ frame: mid(times, 0.5).toFixed(1), frame95: mid(times, 0.95).toFixed(1), work: mid(works, 0.5).toFixed(2), work95: mid(works, 0.95).toFixed(2), worst: Math.max(...works).toFixed(1), quality: view.quality, draws: view.gl.info.render.calls, triangles: view.gl.info.render.triangles }),
  } });
}
