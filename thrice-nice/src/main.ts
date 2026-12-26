// Screens, touch, turns and windows.
import { CHAPTERS, ENDLESS, LEVELS, MILESTONE, daily, levelSeed, starsFor, type Tip } from './levels.ts';
import { careful } from './players.ts';
import { encore, legal, lost, newGame, poke, solid, stir, swap, won, type Goal, type State, type Step, type Tally } from './rules.ts';
import { MOST, after, keep, reached, repair, save, today, type Mode, type Run } from './store.ts';
import { hush, play as sound, setVoice, wake } from './sound.ts';
import { picture } from './art.ts';
import { THEMES, type Theme } from './themes/index.ts';
import { View } from './view.ts';
import { startReports } from '../../shared/reports.ts';
import { startUpdates } from '../../shared/updates.ts';
import { startSaves } from '../../shared/saves.ts';
import { thrice } from '../../shared/merges.ts';
import { startFeats } from '../../shared/feats.ts';
import { FEATS } from './feats.ts';

const $ = <T extends HTMLElement>(q: string, from: ParentNode = document) => from.querySelector(q) as T;
const map = $('#map'), screen = $('#play'), sheet = $<HTMLDialogElement>('#sheet');
let theme: Theme = THEMES.find(t => t.id === save.theme) ?? THEMES[0];
const view = new View($<HTMLCanvasElement>('#stage'), $<HTMLCanvasElement>('#back'), theme);
let run: Run | null = null, busy = false, over = false, queued: { id: number; dx: number; dy: number } | null = null, turn = 0, quiet = 0, shown: Tally = { score: 0, have: [], moves: 0 };
let poking = false;

const icon = (d: string) => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${d}"/></svg>`;
const ICONS = { back: 'M15 5l-7 7 7 7', menu: 'M5 7h14M5 12h14M5 17h14', on: 'M4 10v4h4l5 4V6L8 10zM16.5 9a4 4 0 0 1 0 6M19 6.5a8 8 0 0 1 0 11', off: 'M4 10v4h4l5 4V6L8 10zM17 9.5l5 5M22 9.5l-5 5', paint: 'M12 3a9 9 0 1 0 0 18c2 0 2-1.6 1.3-2.6C12.500 17 13.400 15.500 15 15.500h2.500A3.500 3.500 0 0 0 21 12c0-5-4-9-9-9zM7.500 11h.01M10 7.500h.01M14.500 7.500h.01', poke: 'M9 11V5.500a1.750 1.750 0 0 1 3.500 0V11l4.700 1.200a2.500 2.500 0 0 1 1.800 2.800L18 21H10l-4.500-6a1.700 1.700 0 0 1 2.600-2L9 14M5 4L3.500 2.500M15.500 4L17 2.500', stir: 'M4 12a8 8 0 0 1 13.700-5.600L20 8.700M20 4v4.700h-4.700M20 12a8 8 0 0 1-13.700 5.600L4 15.300M4 20v-4.700h4.700' };
const STAR = '<path d="M12 2.500l2.900 6.100 6.700.8-5 4.600 1.300 6.600L12 17.300l-5.900 3.300 1.300-6.600-5-4.600 6.700-.8z"/>';
const stars = (n: number) => `<span class="stars" role="img" aria-label="${n} of 3 stars">${[1, 2, 3].map(i => `<svg viewBox="0 0 24 24"${i <= n ? ' class="on"' : ''} aria-hidden="true">${STAR}</svg>`).join('')}</span>`;
const cap = (t: string) => t[0].toUpperCase() + t.slice(1);
const num = (n: number) => n.toLocaleString('en-US');

const feats = startFeats(FEATS, () => save, keep);

// ---- theme ----
function dress() {
  for (const [k, v] of Object.entries(theme.css)) document.documentElement.style.setProperty('--' + k, v);
  $<HTMLMetaElement>('meta[name=theme-color]').content = theme.css.sky;
  setVoice(theme.sound);
}
function wear(next: Theme) { theme = next; save.theme = next.id; keep(); dress(); view.setTheme(next); if (run) { drawPlay(); fit(); } else drawMap(); }

// ---- map ----
const GAP = 92;
const chapterOf = (i: number) => CHAPTERS.filter(n => n <= i).length - 1;
function drawMap() {
  const open = reached(), w = Math.min(innerWidth, 620), day = save.days[today()], total = save.stars.reduce((a, b) => a + b, 0);
  const at = (i: number) => ({ x: w / 2 + Math.sin(i * 1.05) * Math.min(w * 0.31, 170), y: 86 + i * GAP + chapterOf(i) * 52 });
  const pts = LEVELS.map((_, i) => at(i)); let d = `M${pts[0].x} ${pts[0].y}`;
  for (let i = 1; i < pts.length; i++) { const a = pts[i - 1], b = pts[i], m = (a.y + b.y) / 2; d += ` C${a.x} ${m} ${b.x} ${m} ${b.x} ${b.y}`; }
  map.innerHTML = `<div class="links"><a class="all" href="https://clesiemo3.com/games/"><span aria-hidden="true">‹</span> All games</a><button class="all" data-do="progress">Levels and awards</button></div><header class="top"><h1 class="logo">Thrice Nice</h1>
    <button class="round" data-do="worlds" aria-label="Change the look">${icon(ICONS.paint)}</button><button class="round" data-do="mute" aria-label="Sound">${icon(save.sound ? ICONS.on : ICONS.off)}</button><button class="round" data-do="help" aria-label="How to play">${icon(ICONS.menu)}</button></header>
    <div class="modes"><button class="mode card" data-do="endless"><span class="art"></span><span><b>Endless</b><small>${save.endless ? 'Best ' + num(save.endless) : 'No limit, no losing'}</small></span></button>
    <button class="mode card" data-do="daily"><span class="art"></span><span><b>Daily</b><small>${day ? 'Best ' + num(day) : 'Same for everyone'}</small></span></button></div>
    <div class="path"><div class="inner" style="height:${pts[pts.length - 1].y + 90}px"><svg class="trail"><path d="${d}" fill="none" stroke="var(--paper)" stroke-width="16" stroke-linecap="round" opacity=".85"/><path d="${d}" fill="none" stroke="var(--accent)" stroke-width="5" stroke-linecap="round" stroke-dasharray="1 15"/></svg>
    ${theme.words.chapters.map((c, i) => `<div class="chapter" style="top:${pts[CHAPTERS[i]].y - 82}px"><span>${c}</span></div>`).join('')}
    ${LEVELS.map((_, i) => `<button class="node ${i > open ? 'shut' : i === open && !save.stars[i] ? 'next' : ''}" ${i > open ? 'aria-disabled="true"' : ''} data-level="${i}" style="left:${pts[i].x}px;top:${pts[i].y}px" aria-label="Level ${i + 1}${i > open ? ', not open yet' : `, ${save.stars[i]} stars`}">${i + 1}${save.stars[i] ? stars(save.stars[i]) : ''}</button>`).join('')}
    <div class="chapter" style="top:${pts[pts.length - 1].y + 48}px"><span>${total} of ${LEVELS.length * 3} stars</span></div></div></div>`;
  $('[data-do=endless] .art', map).append(picture(theme, 'wild', 42)); $('[data-do=daily] .art', map).append(picture(theme, 'p1', 42));
  const node = $(`[data-level="${open}"]`, map), guest = document.createElement('span'); guest.className = 'guest'; guest.append(picture(theme, `p${open % 6}`, 40)); node.append(guest);
  $('.path', map).scrollTop = Math.max(0, pts[open].y - innerHeight * 0.3);
}
/** A hundred levels are a long path: jump to a chapter, and see what has been earned. */
function progressWindow() {
  const open = reached(), got = save.stars.reduce((a, b) => a + b, 0);
  openSheet(`<h2>Your progress</h2><p>${save.stars.filter(Boolean).length} of ${LEVELS.length} levels, ${got} of ${LEVELS.length * 3} stars</p><div class="chapters"></div><div id="feats"></div>`, [['Done', () => {}, true]]);
  const box = $('.chapters', sheet);
  CHAPTERS.forEach((first, c) => {
    const end = CHAPTERS[c + 1] ?? LEVELS.length, b = document.createElement('button'), shut = first > open;
    b.className = 'jump' + (chapterOf(open) === c ? ' on' : '');
    b.innerHTML = `<b></b><small>Levels ${first + 1} to ${end}${shut ? '' : `, ${save.stars.slice(first, end).reduce((a, n) => a + n, 0)} of ${(end - first) * 3} stars`}</small>`;
    $('b', b).textContent = theme.words.chapters[c];
    b.onclick = () => { sound('tap'); sheet.close(); onShut = null; const path = $('.path', map); path.scrollTop = $(`[data-level="${first}"]`, map).offsetTop - 120; };
    box.append(b);
  });
  feats.panel($('#feats', sheet));
}
function showMap() { turn++; run = null; busy = false; poking = false; view.hide(); screen.hidden = true; map.hidden = false; drawMap(); saves.changed(); }

// ---- starting a board ----
function enter(mode: Mode, level = 0, fresh = false, extra = 0) {
  const kept = save.runs[mode], day = today();
  if (!fresh && kept && !lost(kept.state) && !won(kept.state) && (mode !== 'level' || kept.level === level) && (mode !== 'daily' || kept.date === day)) run = kept;
  else {
    let state: State;
    if (mode === 'level') state = newGame(LEVELS[level], levelSeed(level + 1, save.tries[level]++), extra);
    else if (mode === 'daily') { const d = daily(day); state = newGame(d.spec, d.seed); }
    else { const seed = Math.floor(Math.random() * 2 ** 31); state = newGame(ENDLESS, seed); reports.note(`endless seed ${seed}`); }
    run = { mode, level, extra, date: day, gifts: 0, state };
    save.runs[mode] = run; keep();
  }
  reports.note(`${mode}${mode === 'level' ? ` ${level + 1}, try ${save.tries[level]}` : ''}, extra ${run.extra}, ${run.state.moves} moves left, ${run.state.used} used`);
  if (map.hidden === false) { try { history.pushState({ play: 1 }, ''); } catch { /* some embedded pages refuse */ } }
  begin();
}
function begin() {
  const s = run!.state; turn++; busy = false; over = false; queued = null; poking = false; quiet = 0; shown = { score: s.score, have: s.goals.map(g => g.have), moves: s.moves };
  map.hidden = true; screen.hidden = false;
  drawPlay(); view.w = s.w; view.h = s.h; fit(); view.show(s);
  const tip = run!.mode === 'level' && !s.used ? LEVELS[run!.level].tip : undefined;
  if (tip === 'swap' && !save.stars[0]) setTimeout(() => { if (run?.state === s && !s.used && !busy) hint(true); }, 900); // only the very first swap is shown at once
  if (run!.mode === 'daily' && s.moves === 0) finish();
}
function fit() { if (!run) return; view.place($('.field', screen).getBoundingClientRect()); }

const goalKey = (g: { t: Goal['t']; k?: number; s?: string }) => g.t === 'order' ? 'o' : g.t === 'guest' ? 'guest' : g.t === 'ring' ? 'q3' : g.t === 'spot' ? 'u' : g.t === 'pick' ? `p${g.k}` : g.t === 'cover' ? 'c1' : g.t === 'block' ? 'b1' : g.t === 'item' ? 'item' : g.t === 'make' ? (g.s === 'zip' ? 'p0row' : g.s === 'puff' ? 'p1puff' : 'wild') : g.t === 'combo' ? 'p2puff' : 'score';
function goalWord(g: { t: Goal['t']; k?: number; s?: string; n: number }) {
  const w = theme.words;
  return g.t === 'pick' ? `Collect ${g.n} ${theme.pieces[g.k!].many}` : g.t === 'cover' ? w.uncover : g.t === 'block' ? w.unblock : g.t === 'item' ? w.bring
    : g.t === 'order' ? w.fill : g.t === 'guest' ? w.catch : g.t === 'spot' ? w.serve : g.t === 'ring' ? `${w.ring} ${g.n} times`
    : g.t === 'make' ? `Make ${g.n} \u00d7 ${g.s === 'zip' ? w.zip : g.s === 'puff' ? w.puff : w.wild}` : g.t === 'combo' ? `Swap two special pieces together${g.n > 1 ? `, ${g.n} times` : ''}` : `Score ${num(g.n)} points`;
}
function tipText(tip: Tip): [string, string] {
  const w = theme.words, z = w.zip, p = w.puff;
  return ({
    swap: [`p${LEVELS[0].kinds[0]}`, 'Swipe a piece onto its neighbour to line up three alike.'], pick: ['p0', `Collect the ${theme.pieces[0].many} shown at the top.`],
    zip: ['p1row', `Line up four for a ${z}. Match it to clear a whole line.`], puff: ['p2puff', `An L or T shape makes a ${p}. It clears everything around it.`],
    wild: ['wild', `Five in a line makes a ${w.wild}. Swap it with any piece to take all of that kind.`], cover: ['c1', `Match on top of the ${w.cover} to clear it.`],
    item: ['item', `Clear the pieces below each ${w.item} until it reaches the bottom.`], combo: ['p3puff', 'Two special pieces side by side? Swap them together!'],
    block: ['b1', `Match right beside the ${w.block} to break them.`], lock: ['lock', `Pieces held by ${w.lock} cannot move. Match them to set them free.`],
    cover2: ['c2', `Darker ${w.cover} needs two matches.`], block2: ['b2', `Tougher ${w.block} need two hits.`], shape: ['p4', 'Odd shapes from now on. Pieces still fall straight down.'], split: ['p5', 'Two halves, and nothing crosses between them.'],
    order: ['o0', `New: ${w.crates}. Match the piece on the front right beside it, or blast it.`], belt: ['p1', `New: ${w.belt}. After every move, the row with arrows slides along.`],
    guest: ['guest', `New: ${w.guests}. Clear the piece one sits on. They move after each move.`], ring: ['q3', `New: ${w.bells}. The third match beside one rings it, clearing a row and column.`],
    spot: ['u', `New: ${w.spots}. Clear a piece of its colour on top of each one.`],
  } as Record<Tip, [string, string]>)[tip];
}
function setTip(key: string, text: string) { const box = $('.tip', screen); if (!box) return; box.innerHTML = '<p role="status"></p>'; const p = $('p', box); p.append(picture(theme, key, 34), text); }

function drawPlay() {
  const r = run!, s = r.state, title = r.mode === 'level' ? `Level ${r.level + 1}` : r.mode === 'daily' ? 'Today\u2019s board' : 'Endless';
  screen.innerHTML = `<header class="play-top"><button class="round" data-do="leave" aria-label="Back to the map">${icon(ICONS.back)}</button><div class="title"><b>${title}</b></div><button class="round" data-do="worlds" aria-label="Change the look">${icon(ICONS.paint)}</button><button class="round" data-do="pause" aria-label="Menu">${icon(ICONS.menu)}</button></header>
    <div class="hud"><div class="chip left"><b></b><small></small></div><div class="chip goals"></div></div>
    <div class="field" aria-label="The board"></div><div class="tip"></div>
    <div class="helpers"><button class="helper card" data-do="poke">${icon(ICONS.poke)}Pop one<i></i></button><button class="helper card" data-do="stir">${icon(ICONS.stir)}Stir<i></i></button></div>`;
  const goals = $('.goals', screen);
  if (!s.goals.length) goals.innerHTML = `<div class="goal"><small>${r.mode === 'daily' ? 'Your best today' : 'Your best'}</small><span class="best"></span><small class="next"></small></div>`;
  s.goals.forEach((g, i) => {
    const el = document.createElement('div'); el.className = 'goal'; el.dataset.goal = String(i); el.setAttribute('aria-label', goalWord(g));
    el.append(picture(theme, goalKey(g), 38)); el.insertAdjacentHTML('beforeend', `<span class="count"></span><svg class="tick" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 13l5 5L20 6"/></svg>${g.t === 'score' ? '<span class="bar"><i></i></span>' : ''}`);
    goals.append(el);
  });
  const tip = r.mode === 'level' ? LEVELS[r.level].tip : undefined;
  if (tip && s.used < 3) setTip(...tipText(tip)); else if (r.mode === 'level' && s.goals[0]) setTip(goalKey(s.goals[0]), s.goals.map(goalWord).join('. ') + '.');
  else setTip('score', r.mode === 'daily' ? '25 moves. Everyone gets this same board today.' : `A helper for every ${num(MILESTONE)} points. Take your time.`);
  refresh();
}
function refresh() {
  if (!run || screen.hidden) return;
  const r = run, s = r.state, left = $('.left', screen), limited = s.moves >= 0;
  $('b', left).textContent = limited ? String(shown.moves) : num(shown.score);
  if (!limited) $('b', left).style.fontSize = shown.score > 99999 ? '19px' : '23px';
  $('small', left).innerHTML = !limited ? 'points' : r.mode === 'level' ? stars(over && won(s) ? result.stars : starsFor(LEVELS[r.level], shown.moves - r.extra)) : shown.moves === 1 ? 'move' : 'moves';
  left.setAttribute('aria-label', limited ? `${shown.moves} moves left` : `${shown.score} points`);
  left.classList.toggle('few', limited && shown.moves <= 3 && !over);
  s.goals.forEach((g, i) => {
    const el = $(`[data-goal="${i}"]`, screen), have = shown.have[i]; el.classList.toggle('done', have >= g.n);
    $('.count', el).textContent = g.t === 'score' ? num(Math.max(0, g.n - shown.score)) : String(g.n - have);
    const bar = $('.bar i', el); if (bar) bar.style.width = `${Math.min(100, have / g.n * 100)}%`;
  });
  const best = $('.best', screen);
  if (best) { best.textContent = num(Math.max(shown.score, r.mode === 'daily' ? save.days[r.date] ?? 0 : save.endless)); $('.next', screen).textContent = r.mode === 'daily' ? `Score ${num(shown.score)}` : `Next helper in ${num(MILESTONE - shown.score % MILESTONE)}`; }
  for (const k of ['poke', 'stir'] as const) { const b = $(`[data-do=${k}]`, screen), n = save.helpers[k]; $('i', b).textContent = String(n); b.classList.toggle('none', !n); b.classList.toggle('on', k === 'poke' && poking); b.setAttribute('aria-label', `${k === 'poke' ? 'Pop one square' : 'Stir the board'}, ${n} left`); }
}
view.onTally = t => { shown = { ...t, moves: over ? shown.moves : t.moves }; refresh(); };
view.goalSpot = want => {
  const s = run?.state; if (!s) return null;
  const i = s.goals.findIndex(g => g.t === want.t && (want.k === undefined || g.k === want.k)); if (i < 0) return null;
  const el = $(`[data-goal="${i}"]`, screen), r = $('.pic', el).getBoundingClientRect();
  return { x: r.left + r.width / 2, y: r.top + r.height / 2, hit: () => { el.classList.remove('bump'); void el.offsetWidth; el.classList.add('bump'); } };
};

// ---- turns ----
function hint(hand = false) { if (!run || busy || over) return; const m = careful(run.state); if (m) view.hint = { a: m[0], b: m[1], hand, since: performance.now() / 1000 }; }
const THINK = 5; // seconds without a move before a hint
setInterval(() => { if (!run || busy || over || document.hidden || sheet.open || view.held) { quiet = 0; return; } if (++quiet === THINK + 1 && !view.hint) hint(run.mode === 'level' && run.level === 0); }, 1000);
/** Tries to move a piece one square. While things are falling it is remembered and tried as soon as they stop. */
function attempt(id: number, dx: number, dy: number) {
  if (!run || over) return;
  view.hint = null; view.selected = 0; quiet = 0;
  if (busy) { queued = { id, dx, dy }; view.speed = Math.max(view.speed, 1.3); return; }
  const s = run.state, a = s.pieces.findIndex(p => p?.id === id); if (a < 0) return;
  const x = a % s.w + dx, y = Math.floor(a / s.w) + dy, b = y * s.w + x;
  if (x < 0 || y < 0 || x >= s.w || y >= s.h || !s.floor[b]) return;
  if (!legal(s, a, b)) { busy = true; const now = turn; void view.refuse(id, dx, dy, s.lock[a] || s.lock[b] ? 0 : s.pieces[b]?.id ?? 0).then(() => { if (now === turn) { busy = false; view.sync(s); next(); } }); return; }
  reports.note(`swap ${a} ${b}`); void act(swap(s, a, b)!);
}
/** Which special challenges one move met. */
function wondersIn(steps: Step[]) {
  const all = steps.flatMap(q => q.t === 'clear' ? [q] : []), first = steps[0], marks = all.flatMap(q => q.marks), out: string[] = [];
  if (all.some(q => q.chain >= 7)) out.push('cascade');
  if (all.reduce((n, q) => n + q.gone.length, 0) >= 50) out.push('clean-sweep');
  if (all.reduce((n, q) => n + q.made.length, 0) >= 2) out.push('two-specials');
  if (first?.t === 'swap' && all[0]?.gone.some(g => g.i === first.a && g.p.s === 'wild') && all[0].gone.some(g => g.i === first.b && g.p.s === 'wild')) out.push('two-big');
  if (marks.filter(m => m.t === 'guest').length >= 2) out.push('both-guests');
  if (marks.filter(m => m.t === 'bell' && m.left === 1).length >= 2) out.push('two-bells');
  if (marks.filter(m => m.t === 'spot').length >= 3) out.push('last-plate');
  return out;
}
async function act(steps: Step[]) {
  const r = run!, s = r.state, now = turn; busy = true; view.hint = null; view.selected = 0;
  if (r.mode === 'endless') { save.endless = Math.max(save.endless, s.score); while (Math.floor(s.score / MILESTONE) > r.gifts) { r.gifts++; gift(r.gifts); } }
  if (r.mode === 'daily') save.days[r.date] = Math.max(save.days[r.date] ?? 0, s.score);
  const ended = won(s) || lost(s), marvels = wondersIn(steps); if (ended) reports.note(`${won(s) ? 'won' : 'lost'}, ${s.score} points`); if (ended && r.mode !== 'endless') settleResult(r); // saved now, so closing the page mid-show loses nothing
  keep();
  await view.play(steps); for (const id of marvels) feats.earn(id); if (now !== turn) return;
  const wrong = view.sync(s); if (wrong.length) reports.note('screen and rules differ: ' + wrong.slice(0, 4).join('; ')); if (wrong.length && import.meta.env.DEV) console.error('screen and rules differ: ' + wrong.slice(0, 4).join('; '));
  view.speed = 1; busy = false; shown = { score: s.score, have: s.goals.map(g => g.have), moves: s.moves }; refresh();
  if (s.used === 3 && r.mode === 'level' && s.goals[0]) setTip(goalKey(s.goals[0]), s.goals.map(goalWord).join('. ') + '.');
  if (ended) finish(); else next();
}
function next() { const q = queued; queued = null; if (q && run) { const a = run.state.pieces.findIndex(p => p?.id === q.id), s = run.state; if (a >= 0) { const x = a % s.w + q.dx, y = Math.floor(a / s.w) + q.dy; if (x >= 0 && x < s.w && y >= 0 && y < s.h && legal(s, a, y * s.w + x)) attempt(q.id, q.dx, q.dy); } } }
function gift(n: number) { const k = n % 2 ? 'poke' : 'stir'; if (save.helpers[k] >= MOST) return; save.helpers[k]++; const now = turn; setTimeout(() => { if (now === turn) { view.say('A helper for you!', undefined, undefined, 28, 1.5); sound('gift'); refresh(); } }, 700); }

let result = { stars: 0, first: false, gift: '' };
function settleResult(r: Run) {
  delete save.runs[r.mode]; const s = r.state;
  if (r.mode !== 'level') return;
  if (won(s)) {
    const n = starsFor(LEVELS[r.level], s.moves - r.extra), before = save.stars[r.level]; result = { stars: n, first: !before, gift: '' };
    if (n === 3 && before < 3) { const k = r.level % 2 ? 'stir' : 'poke'; if (save.helpers[k] < MOST) { save.helpers[k]++; result.gift = k === 'poke' ? 'Pop one' : 'Stir'; } }
    save.stars[r.level] = Math.max(before, n); save.losses[r.level] = 0;
    if (s.moves === 0) feats.earn('crumb');
    if (n === 3 && r.level >= 10 && save.tries[r.level] === 1) feats.earn('first-go');
  } else save.losses[r.level]++;
}
async function finish() {
  const r = run!, s = r.state, now = turn; over = true; busy = true; queued = null; poking = false; view.armed = false; refresh();
  if (r.mode === 'level' && won(s)) {
    view.confetti(); view.say(theme.words.win, undefined, undefined, 40, 1.3); sound('win');
    await view.after(850, () => {}); if (now !== turn) return;
    if (s.moves > 0) { shown.moves = 0; view.speed = 1.25; await view.play(encore(s)); if (now !== turn) return; view.sync(s); view.speed = 1; }
    await view.after(250, () => {}); if (now !== turn) return;
    winWindow(r);
  } else if (r.mode === 'level') { sound('lose'); await view.after(500, () => {}); if (now === turn) loseWindow(r); }
  else { view.confetti(); sound('win'); await view.after(700, () => {}); if (now === turn) dailyWindow(r); }
}

// ---- windows ----
type Act = [label: string, run: () => void, main?: boolean];
let onShut: (() => void) | null = null;
function openSheet(html: string, acts: Act[], shut: (() => void) | null = null) {
  sheet.innerHTML = `<div class="box">${html}<div class="row"></div></div>`; onShut = shut;
  for (const [label, go, main] of acts) { const b = document.createElement('button'); b.className = 'btn' + (main ? ' main' : ''); b.textContent = label; b.autofocus = !!main && acts.length > 1; b.onclick = () => { sound('tap'); onShut = null; sheet.close(); go(); }; $('.row', sheet).append(b); }
  if (acts.length === 1) { const top = $('h2', sheet); top.tabIndex = -1; top.autofocus = true; } // long windows would open at the bottom if the button had the focus
  view.held = null; if (!sheet.open) sheet.showModal(); sheet.scrollTop = 0;
}
function shutSheet() { const f = onShut; onShut = null; if (sheet.open) sheet.close(); f?.(); }
sheet.addEventListener('cancel', e => { e.preventDefault(); shutSheet(); });
sheet.addEventListener('click', e => { if (e.target === sheet) { const r = sheet.getBoundingClientRect(); if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) shutSheet(); } });
const leave = () => { if (history.state?.play) history.back(); else showMap(); };
function winWindow(r: Run) {
  const last = r.level === LEVELS.length - 1;
  openSheet(`<h2>${theme.words.win}</h2>${stars(result.stars)}<p>${num(r.state.score)} points${result.gift ? `. You earned a helper: ${result.gift}` : ''}</p>${last ? '<p>That was the last level. Endless and Today\u2019s board are always open.</p>' : result.stars < 3 ? '<p>More moves left over means more stars.</p>' : ''}`,
    [['Again', () => enter('level', r.level, true)], ...(last ? [] : [['Map', leave] as Act]), last ? ['Map', leave, true] : ['Next level', () => enter('level', r.level + 1), true]], leave);
  for (let i = 0; i < result.stars; i++) setTimeout(() => { if (sheet.open) sound('star', i); }, 150 + i * 220);
}
function loseWindow(r: Run) {
  const s = r.state, times = save.losses[r.level], more = times >= 2 ? Math.min(9, (times - 1) * 3) : 0;
  const togo = s.goals.filter(g => g.have < g.n).map(g => g.t === 'score' ? `${num(g.n - s.score)} points` : `${g.n - g.have} more`).join(' and ');
  openSheet(`<h2>${theme.words.lose}</h2><p>Out of moves, with ${togo} to go.</p>${more ? `<p>This one is tricky. Take ${more} extra moves.</p>` : ''}`,
    [['Map', leave], [more ? `Try with ${more} more` : 'Try again', () => enter('level', r.level, true, more), true]], leave);
}
function dailyWindow(r: Run) {
  const best = save.days[r.date] ?? 0, text = `Thrice Nice, ${r.date}: ${num(best)} points in 25 moves.`;
  openSheet(`<h2>${num(r.state.score)} points</h2><p>${r.state.score >= best ? 'Your best today!' : `Your best today is ${num(best)}.`}</p><p>A new board arrives tomorrow. You can play this one as often as you like.</p>`,
    [['Share', () => { void share(text); }], ['Again', () => enter('daily', 0, true)], ['Map', leave, true]], leave);
}
async function share(text: string) {
  const url = 'https://clesiemo3.com/games/thrice-nice/';
  try { if (navigator.share) await navigator.share({ text, url }); else { await navigator.clipboard.writeText(`${text} ${url}`); view.say('Copied', undefined, undefined, 28); } } catch { /* closed without sharing */ }
  if (run && over && run.mode === 'daily' && !sheet.open) dailyWindow(run);
}
function worlds() {
  openSheet(`<h2>Pick a look</h2><div class="worlds"></div>`, [['Done', () => {}, true]]);
  const box = $('.worlds', sheet);
  for (const t of THEMES) {
    const b = document.createElement('button'); b.className = 'world' + (t === theme ? ' on' : ''); b.innerHTML = `<canvas width="720" height="208"></canvas><span>${t.name}</span>`; b.setAttribute('aria-label', `${t.name}. ${t.blurb}`);
    const g = $<HTMLCanvasElement>('canvas', b).getContext('2d')!; g.scale(2, 2); g.save(); g.translate(0, -60); t.background(g, 360, 360); g.restore();
    for (let i = 0; i < 6; i++) { g.save(); g.translate(55 + i * 50, 69); g.scale(0.5, 0.5); t.pieces[i].draw(g); g.restore(); }
    b.onclick = () => { wear(t); wake(); setTimeout(() => sound('make'), 30); for (const o of box.children) o.classList.toggle('on', o === b); };
    box.append(b);
  }
}
function help() {
  const w = theme.words, rows: [string, string][] = [['p0row', `<b>${w.zip}</b>: line up four. Clears a line.`], ['p2puff', `<b>${w.puff}</b>: an L or T shape. Clears all around it.`], ['wild', `<b>${w.wild}</b>: five in a line. Swap it to take one whole kind.`], ['p3puff', '<b>Two together</b>: swap two special pieces for something bigger.'], ['c1', `<b>${cap(w.cover)}</b>: match on top. Darker needs two.`], ['b2', `<b>${cap(w.block)}</b>: match right beside them.`], ['lock', `<b>${cap(w.lock)}</b>: hold a piece still until it is matched.`], ['item', `<b>${cap(w.items)}</b>: clear what is below, down to the bottom.`]];
  const newer: [number, string, string][] = [[30, 'o0', `<b>${cap(w.crates)}</b>: match the piece on the front beside them.`], [44, 'p1', `<b>${cap(w.belt)}</b>: the arrowed row slides after every move.`], [59, 'guest', `<b>${cap(w.guests)}</b>: clear the piece they sit on.`], [74, 'q3', `<b>${cap(w.bells)}</b>: the third match beside one rings it.`], [89, 'u', `<b>${cap(w.spots)}</b>: clear their colour on top.`]];
  for (const [level, key, text] of newer) if (reached() >= level) rows.push([key, text]);
  openSheet(`<h2>How it works</h2><p>Swipe a piece, or tap it and then its neighbour. Three alike clear.</p><div class="list"></div>`, [['Got it', () => {}, true]]);
  const box = $('.list', sheet);
  for (const [k, t] of rows) { const d = document.createElement('div'); d.append(picture(theme, k, 38)); d.insertAdjacentHTML('beforeend', `<span>${t}</span>`); box.append(d); }
  box.insertAdjacentHTML('beforeend', `<div>${icon(ICONS.poke)}<span><b>Helpers</b> pop a square or stir the board, without using a move. Earn them with three stars or in Endless.</span></div>`);
  box.insertAdjacentHTML('afterend', '<div id="report"></div><div id="version"></div>'); reports.panel($('#report', sheet)); updates.panel($('#version', sheet));
  if (run) return; // signing in leaves the page, so only from the map
  box.insertAdjacentHTML('afterend', '<div id="saves"><p>Your progress is saved on this device only.</p></div>'); saves.panel($('#saves', sheet));
}
function pause() {
  const r = run!, acts: Act[] = [['How it works', help], [save.sound ? 'Sound off' : 'Sound on', () => { mute(); pause(); }], [r.mode === 'endless' ? 'New board' : 'Start over', () => { if (r.mode === 'endless' && r.state.used > 5) openSheet('<h2>Start a new board?</h2><p>This board and its score will be cleared. Your best score stays.</p>', [['Keep playing', () => {}, true], ['New board', () => enter(r.mode, r.level, true)]]); else enter(r.mode, r.level, true, r.extra); }], ['Keep playing', () => {}, true]];
  openSheet(`<h2>${r.mode === 'level' ? `Level ${r.level + 1}` : r.mode === 'daily' ? 'Today\u2019s board' : 'Endless'}</h2>${r.state.goals.length ? `<p>${r.state.goals.map(goalWord).join('. ')}.</p>` : ''}<p>Your place is saved when you leave.</p>`, acts);
}
function mute() { save.sound = !save.sound; keep(); if (save.sound) wake(); else hush(); if (!run) $('[data-do=mute]', map).innerHTML = icon(save.sound ? ICONS.on : ICONS.off); }

// ---- buttons ----
document.addEventListener('click', e => {
  const b = (e.target as Element).closest<HTMLElement>('[data-do], [data-level]'); if (!b) return;
  if (b.dataset.level) { const i = +b.dataset.level; if (i > reached()) { sound('no'); return; } sound('tap'); enter('level', i); return; }
  const what = b.dataset.do; reports.note(what!); if (what !== 'mute') sound('tap');
  if (what === 'worlds') worlds(); else if (what === 'mute') mute(); else if (what === 'help') help(); else if (what === 'endless' || what === 'daily') enter(what);
  else if (what === 'progress') progressWindow(); else if (what === 'leave') leave(); else if (what === 'pause') { if (!over) pause(); }
  else if (what === 'poke' && !over) { if (!save.helpers.poke) { setTip('score', 'Earn helpers with three stars, or in Endless.'); return; } poking = !poking; view.armed = poking; view.selected = 0; if (poking) setTip('wild', 'Tap any square to pop it.'); refresh(); }
  else if (what === 'stir' && !over && !busy) { if (!save.helpers.stir) { setTip('score', 'Earn helpers with three stars, or in Endless.'); return; } save.helpers.stir--; poking = view.armed = false; void act(stir(run!.state)); refresh(); }
});
addEventListener('popstate', () => { if (sheet.open && run && !over) { onShut = null; sheet.close(); try { history.pushState({ play: 1 }, ''); } catch { /* fine */ } return; } onShut = null; if (sheet.open) sheet.close(); if (run) showMap(); });

// ---- touch ----
let grab: { finger: number; id: number; x: number; y: number; cell: number } | null = null;
screen.addEventListener('pointerdown', e => {
  if (!(e.target as Element).closest('.field') || !run || sheet.open) return;
  if (over) { view.speed = 4; return; } // hurry the ending along
  if (grab || e.button > 0) return;
  view.hint = null; quiet = 0;
  const cell = view.cellAt(e.clientX, e.clientY);
  if (poking) { if (busy || cell < 0) return; const steps = poke(run.state, cell); if (!steps) { sound('no'); return; } poking = view.armed = false; save.helpers.poke--; reports.note(`pop ${cell}`); void act(steps); refresh(); return; }
  if (cell >= 0 && solid(run.state, cell)) { view.selected = 0; return; } // not the piece next to it
  const id = cell < 0 ? 0 : view.pieceAt(e.clientX, e.clientY); if (!id) { view.selected = 0; return; }
  grab = { finger: e.pointerId, id, x: e.clientX, y: e.clientY, cell };
});
addEventListener('pointermove', e => {
  if (!grab || e.pointerId !== grab.finger || !run) return;
  const dx = e.clientX - grab.x, dy = e.clientY - grab.y, far = Math.max(Math.abs(dx), Math.abs(dy)), wide = Math.abs(dx) > Math.abs(dy);
  if (far > Math.min(20, view.cell * 0.42)) { const id = grab.id; grab = null; view.held = null; attempt(id, wide ? Math.sign(dx) : 0, wide ? 0 : Math.sign(dy)); return; }
  if (!busy) view.held = { id: grab.id, dx: wide ? dx / view.cell * 0.7 : 0, dy: wide ? 0 : dy / view.cell * 0.7 };
});
addEventListener('pointerup', e => {
  wake(); if (!grab || e.pointerId !== grab.finger || !run) return;
  const id = grab.id, s = run.state; grab = null; view.held = null;
  const spot = (n: number) => s.pieces.findIndex(p => p?.id === n), a = spot(view.selected), b = spot(id);
  if (view.selected === id) { view.selected = 0; return; }
  if (a >= 0 && b >= 0) { const dx = b % s.w - a % s.w, dy = Math.floor(b / s.w) - Math.floor(a / s.w); if (Math.abs(dx) + Math.abs(dy) === 1) { attempt(view.selected, dx, dy); return; } }
  if (b >= 0 && s.lock[b]) { sound('no'); return; }
  view.selected = id; sound('tap');
});
addEventListener('pointercancel', e => { if (grab?.finger === e.pointerId) { grab = null; view.held = null; } });
addEventListener('pointerdown', wake); addEventListener('click', wake);
for (const type of ['gesturestart', 'contextmenu', 'selectstart']) document.addEventListener(type, e => e.preventDefault());
document.addEventListener('visibilitychange', () => { if (document.hidden) { hush(); grab = null; view.held = null; keep(); } else wake(); });
addEventListener('resize', () => { view.size(); if (run) fit(); else drawMap(); });

const updates = startUpdates(import.meta.env.VITE_BUILD);
const reports = startReports({ game: 'thrice-nice', version: import.meta.env.VITE_BUILD, read: () => JSON.stringify(save), apply: text => { Object.assign(save, repair(text)); keep(); showMap(); } });
// Optional sign-in.
const saves = startSaves({
  game: 'thrice-nice', merge: thrice, own: ['sound', 'theme'],
  started: s => !!s.endless || [s.stars, s.tries].some(l => l?.some((n: number) => n)) || Object.keys(s.days ?? {}).length > 0,
  read: () => JSON.stringify(save),
  busy: () => !!run,
  apply: text => { Object.assign(save, repair(text)); keep(); drawMap(); },
});
after.keep = () => { saves.changed(); feats.check(); };

dress(); view.size(); showMap(); feats.check();
if (import.meta.env.DEV) void import('./qa.ts').then(m => m.install({ view, enter, wear, get run() { return run; }, get busy() { return busy; }, act, attempt, worlds, help, showMap, finish: () => { settleResult(run!); void finish(); } }));
