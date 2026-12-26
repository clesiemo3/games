import { TIERS, PATCHES, makePuzzle, randomCode, dailyCode, cleanCode, findCode, blockedBy, dogZone, brokenRule, nextStep, type Puzzle, type Step } from './puzzle';
import { quilt, cat, tongueOut, catPicture, catName, dog, dogPicture, treat, DOGS, NAMED, DEMO } from './art';
import { save, load, keep, after, written, replace, today, streak, treatsLeft, TREATS, type Game } from './store';
import { play, audio } from './sound';
import { albumHtml, newlyUnlocked } from './album';
import { calendarHtml, dayForCode, longestStreak } from './calendar';
import { startLullaby, stopLullaby } from './lullaby';
import { TRAIL, PER, onTrail, extra, finishedTrail, nextOnTrail, chapterDone, covered, lifted, seen } from './trail';
import { CHAPTERS } from './trail-data';
import { trailHtml, patchPicture } from './trail-view';
import { FEATS } from './feats';
import { startFeats } from '../../shared/feats.ts';
import { startSaves } from '../../shared/saves.ts';
import { catnap } from '../../shared/merges.ts';
import { startReports } from '../../shared/reports.ts';
import { startUpdates } from '../../shared/updates.ts';

const app = document.querySelector<HTMLElement>('#app')!;
const sheet = document.querySelector<HTMLDialogElement>('#sheet')!;
const $ = <T extends HTMLElement = HTMLElement>(q: string, from: ParentNode = document) => from.querySelector<T>(q)!;
const clock = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
const niceDay = () => new Date().toLocaleDateString(undefined, { weekday: 'long', day: 'numeric', month: 'long' });

// In `cells`: '.' empty, 'x' crossed off by the player, 'c' cat (always a right one), 'w' where a cat was refused.
let puzzle: Puzzle, game: Game, undo: string[] = [], hint: Step | null = null, playing = false, lastTick = 0;
let drawn: string[] = [], arrived = '', met: string[] = [], refused = '';
let under = new Set<number>(), off = true, patched = -1; // squares under a trail blanket, whether it has slid off, and a chapter just finished
const feats = startFeats(FEATS, () => save, keep);
const lost = () => !game.done && treatsLeft(game) <= 0, over = () => game.done || lost();
let homeDay = '', dailyDay = ''; // the day Home is showing, and the day a daily quilt was opened

function address(code: string, step = false) {
  try { history[step ? 'pushState' : 'replaceState'](null, '', code ? '#' + code : location.pathname + location.search); } catch { /* some embedded pages refuse */ }
}

const FIRST = '2026-12-01'; // earliest day in the calendar
const finished = () => Object.values(save.solved).reduce((a, b) => a + b, 0);
const title = (id: string) => { const t = TIERS.find(x => x.id === id)!; return t.name + (t.dogs ? ' with dogs' : ''); };

/* ---------- Home ---------- */
function leave() {
  if (playing) { tick(); keep(); }
  playing = false;
}
function home() {
  leave();
  address('');
  homeDay = today(); dailyDay = '';
  const day = dailyCode(homeDay), daily = save.games[day], tier = TIERS.find(t => t.id === day[0])!;
  const open = Object.entries(save.games).filter(([code, g]) => !g.done && treatsLeft(g) > 0 && code !== day && /[xc]/.test([...g.cells].filter((_, i) => i !== extra(code).asleep).join(''))).sort((a, b) => b[1].at - a[1].at)[0];
  const run = streak();
  const done = finishedTrail(save), at = nextOnTrail(done), chapter = Math.floor((at < 0 ? TRAIL.length - 1 : at) / PER);
  app.className = 'home';
  app.innerHTML = `
    <a class="all" href="https://clesiemo3.com/games/"><span aria-hidden="true">‹</span> All games</a>
    <header><div class="pile">${NAMED.map((name, i) => `<figure>${catPicture(i)}<figcaption>${name}</figcaption></figure>`).join('')}</div>
      <h1>Catnap Quilt</h1><p>Find every cat a patch of its own.</p></header>
    <button class="daily" data-code="${day}"><span><small>${niceDay()}</small><b>Today’s quilt</b>
      <small>${daily?.done ? `Tucked in, ${clock(daily.elapsed)}` : daily && treatsLeft(daily) <= 0 ? 'Out of treats. Try again?' : daily && /[xcw]/.test(daily.cells) ? 'Carry on where you left off' : `${title(tier.id)}, ${tier.n} by ${tier.n}. The same for everyone.`}</small>
      ${run ? `<small>${run} day${run > 1 ? 's' : ''} in a row</small>` : ''}</span>${catPicture(new Date().getDate(), !daily?.done)}</button>
    ${open ? `<button class="wide" data-code="${open[0]}">Continue ${title(open[0][0])} <small>${clock(open[1].elapsed)}</small></button>` : ''}
    <button class="wide way" data-do="trail"><span><small>The Quilt Trail</small><b>${at < 0 ? 'The big quilt is finished' : done.length ? `Carry on at quilt ${at + 1}` : 'Start the journey'}</b><small>${at < 0 ? `All ${TRAIL.length} quilts` : `${CHAPTERS[chapter].name}. ${done.length} of ${TRAIL.length} done`}</small></span>${patchPicture(chapter)}</button>
    <h2>New quilt</h2>
    <button class="switch" data-do="dogs" role="switch" aria-checked="${save.dogs}">${DOGS.map((_, i) => dogPicture(i, !save.dogs)).join('')}<span><b>Dogs on the quilt</b><small>${save.dogs ? 'No cat will sleep beside one' : 'Off. They’re napping'}</small></span><i></i></button>
    <div class="tiers">${TIERS.filter(t => !!t.dogs === save.dogs).map((t, i) => `<button data-tier="${t.id}"><b>${t.name}</b><span>${t.n} by ${t.n}</span>
      <small>${save.best[t.id] ? `Best ${clock(save.best[t.id])}, ${save.solved[t.id]} done` : ['Gentle', 'Easy-going', 'Thoughtful', 'Long and tricky'][i]}</small></button>`).join('')}</div>
    <form><label for="code">Got a code from a friend?</label><div><input id="code" autocomplete="off" autocapitalize="characters" spellcheck="false" placeholder="C0CATS"><button>Open</button></div><p role="alert"></p></form>
    <nav><button data-do="calendar">Calendar</button><button data-do="album">Album</button><button data-do="rules">Rules</button><button data-do="settings">Settings</button></nav>`;
  $('form').onsubmit = e => {
    e.preventDefault();
    const code = findCode($<HTMLInputElement>('#code').value);
    if (code) start(code); else $('form p').textContent = 'A code is a letter from A to H and five more letters or numbers.';
  };
}

/* ---------- The Quilt Trail ---------- */
function trail(fromTap = false) {
  leave();
  address('trail', fromTap);
  app.className = 'trail';
  app.innerHTML = trailHtml(finishedTrail(save));
  feats.panel($('#feats', app));
  scrollTo(0, 0);
}
/** The next unfinished quilt after this one, or the first left over. */
const onward = () => { const done = finishedTrail(save), at = onTrail(puzzle.code); return TRAIL.find((c, i) => i > at && !done.includes(c)) ?? TRAIL[nextOnTrail(done)]; };

/* ---------- Game ---------- */
function start(code: string, fromTap = false) {
  const now = today();
  dailyDay = code === dailyCode(now) ? now : dailyDay && code === dailyCode(dailyDay) ? dailyDay : '';
  puzzle = makePuzzle(code);
  const old = save.games[code], at = onTrail(code);
  game = save.games[code] = old?.cells.length === puzzle.n ** 2 ? old : { cells: '.'.repeat(puzzle.n ** 2), elapsed: 0, hints: 0, done: false, at: Date.now(), crossed: false, inOrder: true };
  // Older saves could hold cats in wrong squares.
  game.cells = [...game.cells].map((x, i) => (x === 'c' && !puzzle.solution.includes(i) ? '.' : x)).join('');
  seat();
  under = covered(puzzle, extra(code).blanket); off = lifted(puzzle.n, under, catsIn(game.cells)); patched = -1;
  undo = []; hint = null; drawn = []; arrived = ''; refused = ''; met = []; playing = !over(); lastTick = performance.now();
  address(code, app.className !== 'game' && fromTap);
  reports.note(`quilt ${code}${dailyDay && ` for ${dailyDay}`}, ${treatsLeft(game)} treats, ${game.cells}`);
  app.className = 'game';
  app.innerHTML = `
    <header><span><button data-do="${at < 0 ? 'home' : 'trail'}" aria-label="${at < 0 ? 'Back to start' : 'Back to the trail'}">‹</button><button data-do="rules" aria-label="How to play">?</button></span><div><b>${at >= 0 ? `Trail quilt ${at + 1}` : code === dailyCode(today()) ? 'Today’s quilt' : title(puzzle.tier.id)}</b><small>Code ${code}</small></div><span class="side"><time></time><span class="treats" role="img"></span></span></header>
    <div class="frame"><div class="board">${cloth()}</div></div>
    <section class="note" aria-live="polite"></section>
    <footer><div class="tools" role="group" aria-label="What a tap does"><button data-do="tool" data-tool="x"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6L18 18M18 6L6 18" stroke="currentColor" stroke-width="4" stroke-linecap="round"/></svg>Crosses</button><button data-do="tool" data-tool="c"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 21V4L9.500 8H14.500L20 4V21Z" fill="currentColor"/></svg>Cats</button></div><button data-do="undo">Undo</button><button data-do="hint">Hint</button><button data-do="clear">Clear</button></footer>`;
  wireBoard();
  draw();
  if (fromTap) $('.cells button').focus({ preventScroll: true });
  if (!save.taught) { save.taught = true; keep(); rules(); }
}

const catsIn = (cells: string) => [...cells].flatMap((x, i) => (x === 'c' ? [i] : []));
/** Puts the early sleeper of a trail quilt in place. */
function seat() {
  const given = extra(puzzle.code).asleep;
  if (given !== undefined && game.cells[given] !== 'c') game.cells = put(given, 'c');
}
const BLANKET = 10; // the fabric after the ten patches
const cloth = () => quilt(puzzle.n, off ? puzzle.region : puzzle.region.map((g, i) => (under.has(i) ? BLANKET : g)), [...PATCHES, 'under the blanket']);
/** The patches as far as the player can see them. */
const patches = () => seen(puzzle, under, catsIn(game.cells));
function autoCrossed() {
  return new Set(save.autoCross ? [...dogZone(puzzle.n, puzzle.dogs), ...catsIn(game.cells).flatMap(c => blockedBy(puzzle.n, patches(), c))] : []);
}

function draw() {
  const { n, region } = puzzle, cats = catsIn(game.cells), auto = autoCrossed();
  if (off !== lifted(n, under, cats)) { // the blanket slides off (or Undo puts it back): sew the board again
    off = !off; drawn = [];
    const focused = document.activeElement?.closest('.cells') ? (document.activeElement as HTMLElement).dataset.i : null;
    $('.board').innerHTML = cloth(); wireBoard();
    if (focused) $(`.cells [data-i="${focused}"]`).focus({ preventScroll: true });
  }
  const spots = document.querySelectorAll('.spot'), buttons = document.querySelectorAll<HTMLButtonElement>('.cells button');
  [...game.cells].forEach((x, i) => {
    const hound = puzzle.dogs.find(d => d.cell === i);
    if (hound) {
      const look = game.done ? 'dog resting' : 'dog';
      if (drawn[i] === look) return;
      drawn[i] = look;
      spots[i].setAttribute('class', `spot ${look}`);
      spots[i].innerHTML = dog(hound.who, game.done);
      buttons[i].setAttribute('aria-label', `${buttons[i].dataset.where}: ${DOGS[hound.who]} the dog`);
      return;
    }
    const look = x === 'c' ? 'cat' : x === 'w' ? 'wrong' : x === 'x' ? 'cross' : auto.has(i) ? 'auto' : '';
    if (drawn[i] === look) return;
    drawn[i] = look;
    spots[i].setAttribute('class', `spot ${look}`);
    spots[i].innerHTML = x === 'c' ? cat(region[i], false, tongueOut(region[i], puzzle.code, i))
      : x === 'w' ? '<g><circle cx="50" cy="50" r="29" fill="#c62f3f" stroke="#fff" stroke-width="5"/><path d="M39 39L61 61M61 39L39 61" stroke="#fff" stroke-width="9" stroke-linecap="round"/></g>'
      : look ? '<path d="M37 37L63 63M63 37L37 63" stroke="#2b2a33" stroke-width="10" stroke-linecap="round"/>' : '';
    buttons[i].setAttribute('aria-label', `${buttons[i].dataset.where}: ${{ cat: catName(region[i]) ?? 'cat', wrong: 'no cat here, already tried', cross: 'crossed off', auto: 'ruled out', '': 'empty' }[look]}`);
  });
  const box = (i: number, extra: string) => `<rect x="${(i % n) * 100 + 5}" y="${Math.floor(i / n) * 100 + 5}" width="90" height="90" rx="12" ${extra}/>`;
  $('#glow').innerHTML = hint ? hint.focus.map(i => box(i, 'fill="#fff" fill-opacity=".55" stroke="#2b2a33" stroke-width="6"')).join('') + hint.remove.map(i => box(i, 'fill="url(#warn)"')).join('') : '';
  $<HTMLButtonElement>('[data-do=undo]').disabled = !undo.length || over();
  $<HTMLButtonElement>('[data-do=hint]').disabled = over();
  $<HTMLButtonElement>('[data-do=clear]').disabled = !over() && !game.cells.includes('x');
  $('[data-do=clear]').textContent = over() ? 'Replay' : 'Clear';
  document.querySelectorAll<HTMLElement>('[data-tool]').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.tool === save.tool)));
  const left = treatsLeft(game), row = $('.treats');
  row.innerHTML = Array.from({ length: TREATS }, (_, k) => treat(k >= left)).join('');
  row.setAttribute('aria-label', `${left} of ${TREATS} treats left`);
  $('.board').classList.toggle('done', game.done);
  $('time').textContent = clock(game.elapsed);
  if (hint) return;
  const at = onTrail(puzzle.code), more = at < 0 ? [['next', 'Another quilt']] : nextOnTrail(finishedTrail(save)) < 0 ? [['trail', 'See the big quilt']] : [['onward', 'Next quilt']];
  if (game.done) say(`All tucked in! ${clock(game.elapsed)}, ${hintWord()}.${patched >= 0 ? ` A new patch: ${CHAPTERS[patched].name}.` : met.length ? ` ${met.join(' and ')} joined the album.` : puzzle.dogs.length ? ' Even the dogs gave up.' : ''}`, [['share', 'Share'], ...more, ...(patched >= 0 && more[0][0] !== 'trail' ? [['trail', 'See the patch']] : [])]);
  else if (lost()) say(`${refused} That was the last treat.`.trim(), [['replay', 'Try again'], ...(at < 0 ? more : [['trail', 'The trail']])]);
  else if (refused) say(refused);
  else {
    const given = extra(puzzle.code).asleep;
    const twist = !off ? ' Two patches are under the blanket. A cat beside it lifts it.' : given !== undefined && cats.length === 1 ? ` ${catName(region[given]) ?? 'One cat'} dozed off early.` : '';
    const help = twist || (arrived ? '' : save.tool === 'x' ? ' Tap or drag for crosses, double tap for a cat.' : ' Tap where a cat should sleep.');
    say(`${arrived ? `${arrived} is asleep. ` : ''}${cats.length} of ${n} cats asleep.${help}`);
  }
}
const hintWord = () => (game.hints ? `${game.hints} hint${game.hints > 1 ? 's' : ''}` : 'no hints');
function say(text: string, buttons: string[][] = []) {
  $('.note').innerHTML = `<p>${text}</p>${buttons.length ? `<div>${buttons.map(([d, t]) => `<button data-do="${d}">${t}</button>`).join('')}</div>` : ''}`;
}

function change(cells: string, remember = true) {
  if (cells === game.cells || over()) return;
  if (remember) undo.push(game.cells);
  if (cells.includes('x')) game.crossed = true;
  hint = null; refused = '';
  const old = catsIn(game.cells), before = old.length, cats = catsIn(cells), added = cats.find(c => !old.includes(c));
  arrived = added === undefined ? '' : catName(puzzle.region[added]) ?? '';
  if (added !== undefined && cats.length > before) {
    if (cats.length !== before + 1 || Math.floor(added / puzzle.n) !== before) game.inOrder = false;
    if (under.has(added) && !lifted(puzzle.n, under, old) && !game.hints && !game.retried) feats.earn('under-blanket');
  }
  game.cells = cells; game.at = Date.now();
  if (cats.length === puzzle.n) win(added);
  else play(cats.length > before ? 'cat' : 'cross');
  keep(); draw();
}
const put = (i: number, x: string) => game.cells.slice(0, i) + x + game.cells.slice(i + 1);
const isDog = (i: number) => puzzle.dogs.some(d => d.cell === i);
const QUICK = 330; // longest gap, in milliseconds, between the two taps of a double tap
/** Crosses go anywhere and come off again. Cats only go where they belong. A quick double tap always means a cat. */
function tap(i: number, twice = false) {
  const x = game.cells[i];
  reports.note(`tap ${i} on ${x}${twice ? ', double' : ''}`);
  if (isDog(i) || over() || x === 'c' || x === 'w') return;
  if (twice) {
    // The first tap only changed a cross: take it back, so the pair is one step for Undo.
    if (save.tool === 'x' && undo.length) game.cells = undo.pop()!;
    return puzzle.solution.includes(i) ? change(put(i, 'c')) : refuse(i);
  }
  if (save.tool === 'x') return change(put(i, x === 'x' ? '.' : 'x'));
  if (x === 'x') { hint = null; draw(); return say('That square is crossed off. Double tap to put a cat there anyway.'); }
  if (puzzle.solution.includes(i)) return change(put(i, 'c'));
  refuse(i);
}
function refuse(i: number) {
  const { n, dogs } = puzzle, rule = brokenRule(n, patches(), catsIn(game.cells), dogs, i);
  const beside = dogs.find(d => dogZone(n, [d]).has(i));
  refused = rule === 'dog' ? `No cat will sleep right beside ${DOGS[beside!.who]}.` : rule === 'touch' ? 'Too close to another cat.'
    : rule ? `That ${rule} already has a cat.` : 'No cat belongs there.';
  hint = null; arrived = '';
  if (rule === 'dog' && beside!.who === 0) feats.earn('winston');
  game.treats = treatsLeft(game) - 1;
  if (game.treats > 0) refused += ` ${game.treats} treat${game.treats > 1 ? 's' : ''} left.`;
  game.cells = put(i, 'w'); game.at = Date.now();
  if (lost()) { tick(); playing = false; }
  play('oops'); keep(); draw();
}

function win(last?: number) {
  tick(); playing = false; game.done = true; reports.note('solved');
  const id = puzzle.tier.id;
  if (!game.counted) {
    game.counted = true;
    save.solved[id] = (save.solved[id] ?? 0) + 1;
    if (!game.hints && !game.retried && extra(puzzle.code).asleep === undefined) save.best[id] = Math.min(save.best[id] ?? Infinity, game.elapsed);
    met = newlyUnlocked(finished() - 1, finished());
  }
  const day = dailyDay || dayForCode(puzzle.code, FIRST, today(), dailyCode);
  if (day && !save.days.includes(day) && !save.pastDays.includes(day)) (day === dailyDay ? save.days : save.pastDays).push(day);
  const at = onTrail(puzzle.code);
  if (at >= 0 && !save.trail.includes(puzzle.code)) {
    const k = Math.floor(at / PER);
    save.trail = finishedTrail(save);
    if (chapterDone(k, save.trail)) patched = k;
  }
  // Challenges the save cannot show. All need the quilt worked out, not remembered or hinted.
  if (treatsLeft(game) === 1) feats.earn('last-treat');
  if (!game.hints && !game.retried) {
    const { n, region, tier } = puzzle;
    if (n === 6 && game.elapsed <= 30) feats.earn('quick-doze');
    if (tier.id === 'H' && treatsLeft(game) === TREATS) feats.earn('spotless');
    if (n >= 8 && game.crossed === false && !save.autoCross) feats.earn('no-crosses');
    if (n >= 8 && last !== undefined && catName(region[last]) === 'Midna') feats.earn('midna-last');
    if (n >= 7 && game.inOrder && extra(puzzle.code).asleep === undefined) feats.earn('top-down');
  }
  play('win');
}

/** A tap does what the Crosses or Cats switch says. Dragging always paints or rubs out crosses. */
function wireBoard() {
  const cells = $('.cells');
  let from = -1, brush = '', before = '', pointer = -1, tapped = { i: -1, at: 0 }, twice = false, last = { clientX: 0, clientY: 0 };
  const under = (e: { clientX: number; clientY: number }) => {
    const b = cells.getBoundingClientRect(), c = Math.floor((e.clientX - b.left) / b.width * puzzle.n), r = Math.floor((e.clientY - b.top) / b.height * puzzle.n);
    return c < 0 || r < 0 || c >= puzzle.n || r >= puzzle.n ? -1 : r * puzzle.n + c;
  };
  cells.onpointerdown = e => {
    if (!e.isPrimary || e.button || over()) return;
    from = under(e); brush = '';
    twice = from === tapped.i && e.timeStamp - tapped.at < QUICK; before = game.cells; pointer = e.pointerId; last = { clientX: e.clientX, clientY: e.clientY };
    cells.setPointerCapture(pointer);
  };
  cells.onpointermove = e => {
    if (from < 0 || e.pointerId !== pointer) return;
    // Walk from the last point in small steps, so a fast swipe skips no squares.
    const dx = e.clientX - last.clientX, dy = e.clientY - last.clientY;
    const steps = Math.max(1, Math.ceil(Math.hypot(dx, dy) / (cells.clientWidth / puzzle.n / 3)));
    const path = Array.from({ length: steps }, (_, k) => under({ clientX: last.clientX + dx * (k + 1) / steps, clientY: last.clientY + dy * (k + 1) / steps }));
    last = { clientX: e.clientX, clientY: e.clientY };
    if (!brush && path.every(i => i < 0 || i === from)) return;
    const paint = (k: number) => { if (!isDog(k) && game.cells[k] === (brush === 'x' ? '.' : 'x')) change(put(k, brush), false); };
    if (!brush) { brush = before[from] === 'x' ? '.' : 'x'; paint(from); }
    for (const i of new Set(path)) if (i >= 0) paint(i);
  };
  cells.onpointerup = e => {
    if (from < 0 || e.pointerId !== pointer) return;
    // A double tap uses up both taps, so a third one starts afresh.
    tapped = { i: brush || twice ? -1 : from, at: e.timeStamp };
    if (!brush) tap(from, twice);
    else if (before !== game.cells) { undo.push(before); draw(); reports.note(`drag, now ${game.cells}`); }
    from = -1;
  };
  cells.onpointercancel = () => { if (from >= 0 && brush && before !== game.cells) { undo.push(before); draw(); } from = -1; };
  cells.onclick = e => { if (!e.detail) tap(Number((e.target as HTMLElement).dataset.i)); }; // keyboard and screen readers
  cells.onkeydown = e => {
    const i = Number((e.target as HTMLElement).dataset.i), n = puzzle.n, c = i % n;
    const to = { ArrowLeft: c ? i - 1 : i, ArrowRight: c < n - 1 ? i + 1 : i, ArrowUp: i - n, ArrowDown: i + n }[e.key];
    if (to === undefined) return;
    e.preventDefault();
    if (to < 0 || to >= n * n) return;
    cells.querySelectorAll<HTMLElement>('[tabindex="0"]').forEach(b => { b.tabIndex = -1; });
    const next = $(`[data-i="${to}"]`, cells);
    next.tabIndex = 0; next.focus();
  };
}

function askHint() {
  if (hint) return useHint();
  const { n, solution } = puzzle, region = patches(), cats = catsIn(game.cells);
  const hiding = solution.find(i => game.cells[i] === 'x');
  if (hiding !== undefined) {
    hint = { level: 0, focus: [hiding], remove: [], text: 'This cross is hiding a good spot.' };
  } else {
    const blocked = new Set([...dogZone(n, puzzle.dogs), ...cats.flatMap(c => blockedBy(n, region, c))]);
    hint = nextStep(n, region, cats, [...game.cells].map((x, i) => x === '.' && !blocked.has(i)));
  }
  if (!hint) return;
  game.hints++; keep(); play('cross'); draw();
  say(hint.text, [['use', hint.level ? 'Do it' : 'Clear it'], ['dismiss', 'I’ll do it']]);
}
function useHint() {
  if (!hint) return;
  const { place, remove, focus, level } = hint;
  change([...game.cells].map((x, i) => (i === place ? 'c' : remove.includes(i) ? 'x' : !level && focus.includes(i) ? '.' : x)).join(''));
}

async function share() {
  const url = /^https?:$/.test(location.protocol) && window === window.top ? `\n${location.origin}${location.pathname}#${puzzle.code}` : '';
  const text = `Catnap Quilt ${puzzle.code}\n${title(puzzle.tier.id)} ${puzzle.n}x${puzzle.n} in ${clock(game.elapsed)}, ${hintWord()} 🐈💤${url}`;
  try {
    if (navigator.share && matchMedia('(pointer: coarse)').matches) return await navigator.share({ text });
  } catch (e) { if ((e as Error).name === 'AbortError') return; }
  try { await navigator.clipboard.writeText(text); $('[data-do=share]').textContent = 'Copied'; }
  catch { say(`Tell a friend to open code ${puzzle.code}. You took ${clock(game.elapsed)}.`, [['next', 'Another quilt']]); }
}

/* ---------- Windows ---------- */
function show(html: string) {
  sheet.innerHTML = html + '<button class="close" data-do="close">Done</button>';
  const top = sheet.querySelector('h2'); if (top) { top.tabIndex = -1; top.autofocus = true; } // else Done is focused, and long windows open at the bottom
  if (!sheet.open) sheet.showModal();
  sheet.scrollTop = 0; // a window opened before remembers how far it was scrolled
}
function rules() {
  const { region, nap } = DEMO;
  show(`<h2>How to play</h2><div class="demo">${quilt(4, region, PATCHES).split('<div')[0].replace('</svg>', nap.map(i => `<g transform="translate(${(i % 4) * 100} ${Math.floor(i / 4) * 100})">${cat(region[i])}</g>`).join('') + '</svg>')}</div>
    <ul><li>One cat in every <b>row</b>.</li><li>One cat in every <b>column</b>.</li><li>One cat in every <b>patch</b> of fabric.</li><li>Cats never touch, not even at the <b>corners</b>.</li></ul>
    <div class="hounds">${DOGS.map((name, i) => `<figure>${dogPicture(i)}<figcaption>${name}</figcaption></figure>`).join('')}</div>
    <p>Watch out for the <b>dogs</b>. On some quilts, no cat will sleep on the square directly above, below or beside a dog. Corners are fine.</p>
    <p>With <b>Crosses</b> on, tap a square to cross it off and tap again to undo it, or drag to fill a path. A quick <b>double tap</b> puts a cat there. Crosses are only notes, so they can’t be wrong.</p>
    <p>With <b>Cats</b> on, tap where a cat should sleep. A wrong square costs a <b>fish treat</b>, and you have three. A single tap on a crossed square never costs one. Every quilt can be solved without guessing.</p><div id="report"></div><div id="version"></div>`);
  updates.panel($('#version', sheet)); reports.panel($('#report', sheet)); // Settings is only on the first screen, and trouble is mostly found in a quilt
}
function settings() {
  show(`<h2>Settings</h2><label><input type="checkbox" data-set="autoCross" ${save.autoCross ? 'checked' : ''}> Cross off squares around cats and dogs for me</label>
    <label><input type="checkbox" data-set="sound" ${save.sound ? 'checked' : ''}> Sounds</label>
    <label><input type="checkbox" data-set="music" ${save.music ? 'checked' : ''}> Music</label><div id="saves"><p>Your progress is saved on this device only.</p></div><div id="report"></div><div id="version"></div>`);
  saves.panel($('#saves', sheet)); reports.panel($('#report', sheet)); updates.panel($('#version', sheet));
}
const music = () => { try { startLullaby(audio()); } catch { /* no sound available */ } };
function calendar(month = today().slice(0, 7)) {
  show(calendarHtml({ month, today: today(), first: FIRST, done: [...save.days, ...save.pastDays], codeFor: dailyCode,
    stats: TIERS.filter(t => !t.dogs || save.solved[t.id]).map(t => ({ name: title(t.id), solved: save.solved[t.id] ?? 0, best: save.best[t.id] })),
    streak: streak(), longest: longestStreak(save.days) }));
  const box = document.createElement('div'); sheet.lastElementChild!.before(box); feats.panel(box);
}
sheet.onchange = e => {
  const box = e.target as HTMLInputElement;
  save[box.dataset.set as 'autoCross' | 'sound' | 'music'] = box.checked; keep(); reports.note(`${box.dataset.set} ${box.checked ? 'on' : 'off'}`);
  if (!save.music) stopLullaby(); else music();
  if (app.className === 'game') draw();
};
const keepRefusals = (cells: string) => [...cells].map((x, i) => (game.cells[i] === 'w' ? 'w' : x)).join('');
sheet.onclick = e => {
  const r = sheet.getBoundingClientRect();
  if (e.target === sheet && (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom)) sheet.close();
};

const refocus = () => $('.cells [tabindex="0"]').focus({ preventScroll: true });
const actions: Record<string, (b: HTMLElement) => void> = {
  home, rules, settings, trail: () => { sheet.close(); trail(app.className === 'home'); }, onward: () => start(onward()), share: () => void share(), hint: askHint, use: () => { useHint(); refocus(); },
  close: () => sheet.close(),
  dogs: () => { save.dogs = !save.dogs; keep(); home(); $('.switch').focus({ preventScroll: true }); },
  album: () => { show(albumHtml(finished())); },
  calendar: () => calendar(),
  month: b => {
    const label = b.getAttribute('aria-label'); calendar(b.dataset.month);
    const arrows = [...sheet.querySelectorAll<HTMLButtonElement>('[data-do=month]')];
    (arrows.find(a => a.getAttribute('aria-label') === label && !a.disabled) ?? arrows.find(a => !a.disabled))?.focus();
  },
  dismiss: () => { hint = null; draw(); refocus(); },
  tool: b => { save.tool = b.dataset.tool as 'x' | 'c'; keep(); hint = null; refused = ''; arrived = ''; draw(); },
  // Undo never gives a treat back, so refused squares stay marked.
  undo: () => {
    let last: string | undefined;
    do { last = undo.pop(); if (last) last = keepRefusals(last); } while (last === game.cells);
    if (last) change(last, false); else draw();
  },
  clear: () => {
    if (over()) say('Start this quilt over? Its time will be cleared.', [['replay', 'Start over'], ['dismiss', 'Keep it']]);
    else change(game.cells.replaceAll('x', '.'));
  },
  replay: () => {
    game.done = false; game.treats = TREATS; game.retried = true; refused = ''; arrived = ''; met = []; drawn = []; game.elapsed = 0; game.hints = 0; game.cells = '.'.repeat(game.cells.length); game.crossed = false; game.inOrder = true; patched = -1; seat(); undo = []; playing = true; lastTick = performance.now(); keep(); draw(); refocus();
  },
  next: () => start(randomCode(puzzle.tier.id)),
};
document.addEventListener('click', e => {
  const b = (e.target as HTMLElement).closest<HTMLElement>('[data-do],[data-code],[data-tier]');
  if (save.music) music();
  if (!b) return;
  if (b.dataset.do) reports.note([b.dataset.do, b.dataset.tool, b.dataset.month].filter(Boolean).join(' '));
  if (b.dataset.do) actions[b.dataset.do](b);
  else { sheet.close(); start(b.dataset.code ?? randomCode(b.dataset.tier!), true); }
});

function tick() {
  const now = performance.now();
  if (playing && !document.hidden && !document.querySelector('dialog[open]')) game.elapsed += Math.min(2, (now - lastTick) / 1000);
  lastTick = now;
}
setInterval(() => { if (playing) { tick(); $('time').textContent = clock(game.elapsed); } }, 500);
document.addEventListener('visibilitychange', () => {
  lastTick = performance.now();
  if (document.hidden) return keep();
  // Another tab may have saved since: take its version before writing ours again.
  const fresh = load();
  if (fresh) Object.assign(save, fresh);
  if (app.className === 'home') { if (homeDay !== today()) home(); return; }
  if (app.className === 'trail') return trail();
  resume();
});
/** After the save was replaced: shows the open quilt as it is now. */
function resume() {
  const saved = save.games[puzzle.code];
  if (saved && (saved.cells !== game.cells || saved.done !== game.done || treatsLeft(saved) !== treatsLeft(game))) start(puzzle.code);
  else save.games[puzzle.code] = game;
}
addEventListener('pagehide', () => { if (!document.hidden) keep(); });
const open = () => {
  const code = cleanCode(location.hash.slice(1));
  if (sheet.open) sheet.close();
  if (code) start(code); else if (location.hash === '#trail') trail(); else home();
};
const current = () => { if (playing) tick(); return written(); };
const changeSave = (text: string | null) => { replace(text); keep(); if (app.className === 'home') home(); else if (app.className === 'trail') trail(); else if (app.className === 'game') resume(); };
const updates = startUpdates(import.meta.env.VITE_BUILD);
const reports = startReports({ game: 'catnap-quilt', version: import.meta.env.VITE_BUILD, read: current, apply: changeSave });
// Optional sign-in. Before `open`, because coming back from Google uses the address too.
const saves = startSaves({
  game: 'catnap-quilt', merge: catnap, own: ['music', 'sound', 'autoCross', 'dogs', 'tool'],
  started: s => (Array.isArray(s.trail) && s.trail.length > 0) || Object.keys(s.games ?? {}).length > 0 || Object.keys(s.solved ?? {}).length > 0,
  read: current,
  // The quilt being played is left alone until the player is back on the first screen.
  busy: () => playing && undo.length > 0,
  apply: changeSave,
});
after.keep = () => { saves.changed(); feats.check(); };
addEventListener('popstate', open); // also fires when the # part changes
open();
feats.check();
