import { CHAINS, ORDERED, SOURCE, TOOLS, nameOf, tool, top, type Kind } from './items.ts';
import { ASKS, CHAPTERS, EVERYDAY, PEOPLE, PRICE, TASKS, pay, type Who } from './story.ts';
import { H, MOTIF, SHELF, W, at, begin, blocked, canMerge, canPutBack, canRestore, chapterOf, ended, found, give, move, pair, places, produce, putBack, reserved, restore, seenKey, type Event, type Order, type State } from './rules.ts';
import { C, INK, L, picture } from './art.ts';
import { portrait } from './people.ts';
import { house, view } from './house.ts';
import { MOTIFS, motif } from './motifs.ts';
import { UNDO, after, forget, keep, open, save } from './store.ts';
import { hush, play } from './sound.ts';
import { startReports } from '../../shared/reports.ts';
import { startUpdates } from '../../shared/updates.ts';
import { startSaves } from '../../shared/saves.ts';

const app = document.querySelector<HTMLElement>('#app')!;
const $ = <T extends Element = HTMLElement>(q: string, root: ParentNode = app) => root.querySelector<T>(q)!;
const calm = matchMedia('(prefers-reduced-motion: reduce)');
const icon = (d: string) => `<svg viewBox="0 0 32 32" aria-hidden="true"><g fill="none" stroke="currentColor" stroke-width="2.800" stroke-linecap="round" stroke-linejoin="round">${d}</g></svg>`;
const THIMBLE = `<svg class="thimble" viewBox="0 0 32 32" aria-hidden="true"><path d="M9 25L11 9Q12 4 16 4Q20 4 21 9L23 25Z" fill="${C.gold}" ${L}/><rect x="6" y="23" width="20" height="5" rx="2.500" fill="#f6cf76" ${L}/><g fill="${INK}" opacity=".6"><circle cx="14" cy="10" r="1.100"/><circle cx="18" cy="10" r="1.100"/><circle cx="13" cy="15" r="1.100"/><circle cx="19" cy="15" r="1.100"/><circle cx="16" cy="12.500" r="1.100"/><circle cx="16" cy="18" r="1.100"/></g></svg>`;

if (!save.state) { save.state = begin((Math.random() * 2 ** 31) | 0); save.say = ['intro0']; }
let s: State = save.state;
/** What the info strip talks about: a place on the bench, a message, or nothing (then: the newest request). */
let chosen = -1, message: { who?: Who; text: string } | null = null, messageUntil = 0;

app.innerHTML = `<div id="game">
  <header><button id="toHouse" aria-label="The library">${icon('<path d="M4 15L16 5L28 15M7 13V27H25V13M13 27V19H19V27"/>')}<i class="dot"></i></button>
    <div class="where"><b></b><span></span></div>
    <button id="toGuide" aria-label="Item guide">${icon('<path d="M16 8Q10 4 4 7V25Q10 22 16 26Q22 22 28 25V7Q22 4 16 8V26"/>')}</button><button id="toMenu" aria-label="Menu">${icon('<path d="M6 9H26M6 16H26M6 23H26"/>')}</button></header>
  <div id="orders"></div>
  <div id="info" aria-live="polite"></div>
  <div id="bench"><div id="squares"></div><div id="things"></div><div id="hand" hidden>${icon('<path d="M12 17V6Q12 3.500 14.500 3.500T17 6V14L24 15.500Q27 16.500 26 20L24 28H14L7 19Q6 16.500 8.500 16.500Z" fill="#fff8ea"/>')}</div>
    <button id="bin" aria-label="Put back"></button><button id="undo" aria-label="Undo">${icon('<path d="M11 6L5 12L11 18M5 12H19Q27 12 27 19T19 26H12"/>')}<small>Undo</small></button></div>
</div><div id="fx" aria-hidden="true"></div><div id="turn"><p>Please turn your phone upright.</p></div>`;
const bench = $('#bench'), things = $('#things'), squares = $('#squares'), fx = $('#fx'), info = $('#info'), hand = $('#hand');

// ---------- Places on the bench ----------
let cell = 48;
const GAP = 10; // between the board and the shelf
const spot = (p: number): [number, number] => (p >= SHELF ? [(p - SHELF + 1) * cell, H * cell + GAP] : [(p % W) * cell, Math.floor(p / W) * cell]);
function measure() {
  const pad = getComputedStyle($('#game')), wide = Math.min(innerWidth, 560) - parseFloat(pad.paddingLeft) - parseFloat(pad.paddingRight);
  const tall = innerHeight - parseFloat(pad.paddingTop) - parseFloat(pad.paddingBottom) - 48 - 112 - 52 - 18 - GAP - 6;
  cell = Math.max(30, Math.floor(Math.min(wide / W, tall / (H + 1), 74)));
  bench.style.width = `${cell * W}px`; bench.style.height = `${cell * (H + 1) + GAP}px`;
  app.style.setProperty('--cell', `${cell}px`);
  draw(true);
}
/** The place under a point on the screen. -2 is the put-back basket, -1 is nowhere. */
function placeAt(x: number, y: number) {
  const r = bench.getBoundingClientRect(), u = (x - r.left) / cell, v = (y - r.top) / cell;
  if (u < -0.4 || u > W + 0.4 || v < -0.4) return -1;
  const cx = Math.min(W - 1, Math.max(0, Math.floor(u)));
  if (v < H + GAP / cell / 2) return Math.min(H - 1, Math.max(0, Math.floor(v))) * W + cx;
  if (v > H + 1.6) return -1;
  return cx === 0 ? -2 : cx - 1 < s.shelf.length ? SHELF + cx - 1 : -1;
}

// ---------- Drawing ----------
const shown = new Map<number, HTMLElement>();
const COVER = `<svg viewBox="0 0 64 64" aria-hidden="true"><path d="M5 9Q32 3 59 9L60 56Q54 61 47 56Q40 62 32 57Q24 62 17 56Q10 61 4 56Z" fill="#d6c6d0" stroke="#8d7488" stroke-width="2"/><path d="M10 14Q32 9 54 14M16 20Q14 38 17 52M32 19V53M48 20Q50 38 47 52" fill="none" stroke="#b7a0b1" stroke-width="2" stroke-linecap="round"/></svg>`;
const TISSUE = `<svg class="tissue" viewBox="0 0 64 64" aria-hidden="true"><path d="M4 4H60V60H4Z" fill="#f6ecf2" opacity=".5"/><path d="M4 18L18 4M46 60L60 46" stroke="#fff" stroke-width="7" opacity=".85"/><path d="M9 9H55V55H9Z" fill="none" stroke="#8d7488" stroke-width="1.800" stroke-dasharray="4 4"/></svg>`;
function squaresNow() {
  let out = '';
  for (let p = 0; p < W * H; p++) { const [x, y] = spot(p); out += `<i style="left:${x}px;top:${y}px" class="${(p + Math.floor(p / W)) % 2 ? 'a' : 'b'}"></i>`; }
  for (let i = 0; i < 5; i++) { const [x, y] = spot(SHELF + i); out += `<i style="left:${x}px;top:${y}px" class="shelf${i < s.shelf.length ? '' : ' shut'}"></i>`; }
  squares.innerHTML = out;
}
let drawnShelf = 0;
/** Brings the page in line with the game. `from` says where new things fly in from. */
function draw(still = false, from: Map<number, number> = new Map()) {
  if (still || drawnShelf !== s.shelf.length) { squaresNow(); drawnShelf = s.shelf.length; }
  const live = new Set<number>(), needed = reserved(s);
  for (const p of places(s)) {
    const it = at(s, p);
    if (!it) continue;
    live.add(it.i);
    let el = shown.get(it.i);
    const look = `${it.k}${it.n}${it.s ?? 0}`, [x, y] = spot(p);
    if (!el) {
      el = document.createElement('div'); shown.set(it.i, el); things.append(el);
      const start = from.get(p);
      if (start !== undefined && !still && !calm.matches) { const [fx0, fy0] = spot(start); el.style.transition = 'none'; el.style.transform = `translate(${fx0}px,${fy0}px)`; void el.offsetWidth; el.style.transition = ''; }
      else { el.style.transition = 'none'; el.style.transform = `translate(${x}px,${y}px)`; void el.offsetWidth; el.style.transition = ''; }
    }
    if (el.dataset.look !== look) { el.dataset.look = look; el.innerHTML = `<div class="pic">${it.s === 2 ? COVER : picture(it.k, it.n) + (it.s ? TISSUE : '')}</div>`; }
    el.className = `it${it.s === 2 ? ' cover' : it.s ? ' pin' : tool(it) ? ' tool' : ''}${needed.has(p) ? ' need' : ''}${chosen === p ? ' chosen' : ''}`;
    if (!drag || drag.i !== it.i) el.style.transform = `translate(${x}px,${y}px)`;
  }
  for (const [i, el] of shown) if (!live.has(i)) { el.remove(); shown.delete(i); }
  $<HTMLButtonElement>('#undo').disabled = !save.hist.length;
  drawOrders(); drawTop(); drawInfo();
}
function drawTop() {
  const ch = chapterOf(s), over = ended(s);
  $('.where b').textContent = over ? 'The Long Sampler' : CHAPTERS[ch].title;
  $('.where span').innerHTML = over ? `${s.stitches % MOTIF} of ${MOTIF} for the next picture` : `${THIMBLE}<em>${s.thimbles}</em> thimbles`;
  const can = TASKS.some(t => canRestore(s, t.id));
  $('#toHouse').classList.toggle('ready', can);
  $('#toHouse').setAttribute('aria-label', can ? 'The library: a repair is ready' : 'The library');
}
const words = (o: Order) => (o.id >= 0 ? ASKS[o.id].line : EVERYDAY[o.who][ended(s) ? 1 : 0]);
let ordersDrawn = '';
function drawOrders() {
  const have = s.orders.map(o => found(s, o)), state = JSON.stringify([s.orders, have.map(Boolean), s.orders.map(o => o.w.map(w => count(w[0], w[1])))]);
  if (state === ordersDrawn) return;
  const before = new Set([...app.querySelectorAll<HTMLElement>('.order')].map(e => e.dataset.key));
  ordersDrawn = state;
  $('#orders').innerHTML = s.orders.map((o, i) => `<button class="order${have[i] ? ' ready' : ''}${before.size && !before.has(String(o.key)) ? ' new' : ''}" data-slot="${i}" data-key="${o.key}" aria-label="${PEOPLE[o.who].name} wants ${o.w.map(w => nameOf({ k: w[0], n: w[1] })).join(' and ')}${have[i] ? '. Ready to give' : ''}">
    <span class="face">${portrait(o.who)}</span><span class="pay">${have[i] ? 'Give' : ended(s) ? '' : `${THIMBLE}${pay(o.w)}`}</span>
    <span class="wants">${o.w.map((w, j) => `<span class="${count(w[0], w[1]) > o.w.slice(0, j).filter(v => v[0] === w[0] && v[1] === w[1]).length ? 'got' : ''}">${picture(w[0], w[1])}</span>`).join('')}</span></button>`).join('');
}
const count = (k: Kind, n: number) => places(s).filter(p => { const c = at(s, p); return c && !c.s && c.k === k && c.n === n; }).length;
const esc = (t: string) => t.replace(/&/g, '&amp;').replace(/</g, '&lt;');
let infoDrawn = '';
function drawInfo() {
  let html = '';
  const it = chosen >= 0 ? at(s, chosen) : null;
  if (message && performance.now() < messageUntil) html = strip(message.who, message.text);
  else if (it) {
    message = null;
    const t = tool(it), last = it.n === top(it.k);
    const text = it.s === 2 ? ['Under a dust sheet', 'Merge something right beside it to lift the sheet.']
      : it.s ? [nameOf(it), 'Wrapped in tissue. Drag a matching one onto it.']
      : it.k === 'parcel' ? [nameOf(it), `Tap to unwrap. ${it.c === 1 ? 'One thing' : `${it.c} things`} left inside.`]
      : t ? [nameOf(it), `Tap for ${t.drops.map(d => CHAINS[d[0]].title.toLowerCase()).join(', ')}.${last ? '' : ' Two make a better one.'}`]
      : [nameOf(it), last ? `Step ${it.n} of ${it.n}. The finest there is.` : `Step ${it.n} of ${top(it.k)}. Drag it onto another one.`];
    html = `<div class="tip"><b>${text[0]}</b><span>${text[1]}</span></div>${it.s === 2 ? '' : `<button data-chain="${it.k}" aria-label="See all ${CHAINS[it.k].title}">${icon('<path d="M4 16H28M21 9L28 16L21 23"/>')}</button>`}`;
  } else {
    message = null;
    const o = s.orders.reduce<Order | null>((a, b) => (!a || b.key > a.key ? b : a), null);
    if (o) html = strip(o.who, words(o));
  }
  if (html !== infoDrawn) { infoDrawn = html; info.innerHTML = html; }
}
const strip = (who: Who | undefined, text: string) => `<div class="tip">${who ? `<b>${PEOPLE[who].name}</b>` : ''}<span>${esc(text)}</span></div>`;
let messageTimer = 0;
function say(text: string, who?: Who, ms = 3600) {
  message = { text, who }; messageUntil = performance.now() + ms; drawInfo();
  clearTimeout(messageTimer); messageTimer = window.setTimeout(drawInfo, ms + 30);
}

// ---------- Little effects ----------
const COLOURS = [C.rust, C.gold, C.teal, C.rose, C.sage, C.navy];
function burst(x: number, y: number, n = 8, far = 46) {
  if (calm.matches || document.hidden || fx.childElementCount > 90) return;
  for (let i = 0; i < n; i++) {
    const el = document.createElement('i'), a = (i / n) * 6.28 + Math.random() * 0.6, d = far * (0.6 + Math.random() * 0.6);
    el.style.cssText = `left:${x}px;top:${y}px;--c:${COLOURS[(i + Math.floor(Math.random() * 6)) % 6]}`;
    fx.append(el);
    el.animate([{ transform: 'translate(-50%,-50%) scale(.3)', opacity: 1 }, { transform: `translate(calc(-50% + ${Math.cos(a) * d}px), calc(-50% + ${Math.sin(a) * d + 14}px)) scale(1) rotate(${(Math.random() - 0.5) * 200}deg)`, opacity: 0 }], { duration: 480 + Math.random() * 260, easing: 'cubic-bezier(.1,.7,.4,1)' }).onfinish = () => el.remove();
  }
}
const middle = (p: number): [number, number] => { const r = bench.getBoundingClientRect(), [x, y] = spot(p); return [r.left + x + cell / 2, r.top + y + cell / 2]; };
function act2(p: number, name: string) {
  const it = at(s, p), el = it && shown.get(it.i)?.firstElementChild as HTMLElement | null;
  if (!el) return;
  el.classList.remove('pop', 'squash', 'shake', 'reveal'); void el.offsetWidth; el.classList.add(name);
  el.addEventListener('animationend', () => el.classList.remove(name), { once: true });
}
function fly(p: number, to: DOMRect) {
  const it = at(s, p);
  if (!it || calm.matches) return;
  const [x, y] = middle(p), el = document.createElement('div');
  el.className = 'flying'; el.innerHTML = picture(it.k, it.n); el.style.cssText = `left:${x}px;top:${y}px;width:${cell}px;height:${cell}px`; fx.append(el);
  el.animate([{ transform: 'translate(-50%,-50%)' }, { transform: `translate(calc(-50% + ${to.left + to.width / 2 - x}px), calc(-50% + ${to.top + to.height / 2 - y}px)) scale(.5)`, opacity: 0.4 }], { duration: 340, easing: 'ease-in' }).onfinish = () => el.remove();
}

// ---------- Making a move ----------
/** Runs one move, remembers the step before it for Undo, saves, then draws. */
function act(what: () => Event[]) {
  const before = structuredClone(s), ev = what(), dud = ev.every(e => e.t === 'no' || e.t === 'full');
  reports.note(ev.map(e => Object.values(e).join(' ')).join(', ') || 'nothing happened');
  if (!dud) { save.hist.push(before); if (save.hist.length > UNDO) save.hist.shift(); keep(); }
  const from = new Map<number, number>();
  for (const e of ev) if (e.t === 'spawn') from.set(e.to, e.from);
  draw(false, from);
  for (const e of ev) {
    if (e.t === 'spawn') { play('pop'); act2(e.from, 'squash'); }
    if (e.t === 'merge') {
      const it = at(s, e.at)!; act2(e.at, 'pop'); burst(...middle(e.at), 6 + it.n * 2, cell * (0.7 + it.n * 0.08)); play(e.tool ? 'tool' : 'merge', it.n);
      if (e.tool && e.fresh) say(`A new tool: ${nameOf(it).toLowerCase()}! Tap it for ${tool(it)!.drops.map(d => CHAINS[d[0]].title.toLowerCase()).join(' and ')}.`, undefined, 6000);
      else if (e.fresh && it.n >= 4) say(`New in your guide: ${nameOf(it).toLowerCase()}.`);
      if (navigator.vibrate && it.n > 3) try { navigator.vibrate(8); } catch { /* fine */ }
    }
    if (e.t === 'open') { act2(e.at, 'reveal'); play('lift'); }
    if (e.t === 'arrive') { act2(e.at, 'pop'); burst(...middle(e.at), 10); }
    if (e.t === 'full') { play('no'); say('No room left. Merge a pair, use the shelf, or drag something to the basket below.', undefined, 5000); $('#bin').classList.add('look'); setTimeout(() => $('#bin').classList.remove('look'), 2400); }
  }
  if (!dud) idleAgain();
  return !dud;
}
function deliver(slot: number) {
  const o = s.orders[slot], used = o && found(s, o);
  if (!used) return;
  const card = $(`.order[data-slot="${slot}"]`).getBoundingClientRect(), wasOver = ended(s);
  reports.note(`give ${o.who} ${JSON.stringify(o.w)}, ${s.thimbles} thimbles`);
  used.forEach(p => fly(p, card));
  chosen = -1;
  act(() => give(s, slot));
  play('give'); burst(card.left + card.width / 2, card.top + card.height / 2, 14, 60);
  say(o.id >= 0 ? ASKS[o.id].thanks : ['Thank you! Just right.', 'Oh, that is lovely.', 'Exactly what I hoped for.'][s.served % 3], o.who, 5200);
  $('.where').classList.remove('bump'); void $('.where').offsetWidth; $('.where').classList.add('bump');
  if (wasOver && s.stitches % MOTIF === 0) { const n = s.stitches / MOTIF - 1; setTimeout(() => { if (!screen) openHouse(-1, `A new picture for the sampler: ${MOTIFS[n % MOTIFS.length].name}.`); }, 700); }
}
function undo() {
  const last = save.hist.pop();
  if (!last) return;
  reports.note(`undo to move ${last.moves}`);
  save.state = s = last; chosen = -1; message = null; keep(); draw(); play('undo'); idleAgain();
}

// ---------- Touch: tap and drag ----------
type Drag = { id: number; p: number; i: number; x: number; y: number; on: boolean; over: number };
let drag: Drag | null = null, lastTap = 0;
bench.addEventListener('pointerdown', e => {
  if (drag || e.button > 0 || (e.target as Element).closest('button:not(#bin)')) return;
  const p = placeAt(e.clientX, e.clientY);
  if (p < 0 || !at(s, p)) { if (p !== -2) { chosen = -1; draw(); } return; }
  drag = { id: e.pointerId, p, i: at(s, p)!.i, x: e.clientX, y: e.clientY, on: false, over: -1 };
  try { bench.setPointerCapture(e.pointerId); } catch { /* the finger is already gone */ }
  noHints();
});
bench.addEventListener('pointermove', e => {
  if (!drag || e.pointerId !== drag.id) return;
  const it = at(s, drag.p), el = shown.get(drag.i), dx = e.clientX - drag.x, dy = e.clientY - drag.y;
  if (!it || !el || it.s) return;
  if (!drag.on) {
    if (Math.hypot(dx, dy) < 8) return;
    drag.on = true; chosen = -1; el.classList.add('drag');
    for (const p of places(s)) if (canMerge(it, at(s, p))) shown.get(at(s, p)!.i)?.classList.add('match');
    bench.classList.toggle('canBin', canPutBack(s, drag.p));
  }
  const [x, y] = spot(drag.p);
  el.style.transform = `translate(${x + dx}px,${y + dy}px)`;
  const over = target(e.clientX, e.clientY);
  if (over !== drag.over) { drag.over = over; app.querySelectorAll('.over').forEach(o => o.classList.remove('over')); if (over === -2) $('#bin').classList.add('over'); else if (over >= 0) { const c = at(s, over); if (c && canMerge(it, c)) shown.get(c.i)?.classList.add('over'); else squares.children[over >= SHELF ? W * H + over - SHELF : over]?.classList.add('over'); } }
});
/** Where a drop would land. If it is close to a match, the match wins: people aim roughly. */
function target(x: number, y: number) {
  const p = placeAt(x, y);
  if (!drag || p === -2) return p;
  const it = at(s, drag.p);
  if (p >= 0 && canMerge(it, at(s, p))) return p;
  let best = p, near = cell * 0.78;
  for (const q of places(s)) if (q !== drag.p && canMerge(it, at(s, q))) { const [mx, my] = middle(q), d = Math.hypot(mx - x, my - y); if (d < near) { near = d; best = q; } }
  return best;
}
function endDrag() {
  const d = drag; drag = null;
  app.querySelectorAll('.over').forEach(o => o.classList.remove('over')); bench.classList.remove('canBin');
  return d;
}
bench.addEventListener('pointerup', e => {
  if (!drag || e.pointerId !== drag.id) return;
  const to = drag.on ? target(e.clientX, e.clientY) : -1, d = endDrag()!;
  if (!d.on) return tap(d.p);
  if (to === -2) {
    if (canPutBack(s, d.p)) { const name = nameOf(at(s, d.p)!); act(() => putBack(s, d.p)); play('back'); $('#bin').classList.add('gulp'); setTimeout(() => $('#bin').classList.remove('gulp'), 300); say(`${name}: put back. Undo returns it.`); }
    else { play('no'); draw(); say('You will want to keep that tool.'); }
  } else if (to >= 0 && to !== d.p) {
    const a = at(s, d.p)!, b = at(s, to);
    if (!act(() => move(s, d.p, to))) { play('no'); act2(to, 'shake'); say(b?.s === 2 ? 'Merge something beside the dust sheet to lift it.' : b?.s ? 'Only a matching one can free this.' : tool(a) || (b && tool(b)) ? 'Tools stay on the board.' : 'New tools are made on the board, not on the shelf.'); }
  } else draw();
  drawTips();
});
bench.addEventListener('pointercancel', e => { if (drag && e.pointerId === drag.id) { endDrag(); draw(); idleAgain(); } });
function tap(p: number) {
  const it = at(s, p)!, now = performance.now();
  if (now - lastTap < 60) return; // a finger that bounced
  lastTap = now; message = null; chosen = p;
  if (!it.s && tool(it) && p < SHELF) { act(() => produce(s, p)); if (!at(s, p)) { chosen = -1; draw(); } }
  else { draw(); act2(p, it.s ? 'shake' : 'squash'); play('page'); idleAgain(); }
  drawTips();
}
$('#orders').addEventListener('click', e => {
  const b = (e.target as Element).closest<HTMLElement>('.order');
  if (!b) return;
  const slot = +b.dataset.slot!;
  if (found(s, s.orders[slot])) deliver(slot); else openOrder(s.orders[slot]);
  drawTips();
});
info.addEventListener('click', e => { const b = (e.target as Element).closest<HTMLElement>('[data-chain]'); if (b) openGuide(b.dataset.chain as Kind); });
$('#undo').addEventListener('click', undo);
$('#bin').addEventListener('click', () => { if (!drag) say('Drag anything you do not want here to put it back.'); });
$('#toHouse').addEventListener('click', () => openHouse(ended(s) ? -1 : chapterOf(s)));
$('#toGuide').addEventListener('click', () => openGuide());
$('#toMenu').addEventListener('click', () => openMenu());

// ---------- Hints and the first lesson ----------
let idle = 0;
function noHints() { clearTimeout(idle); app.querySelectorAll('.nudge').forEach(e => { e.classList.remove('nudge'); (e as HTMLElement).style.removeProperty('--dx'); (e as HTMLElement).style.removeProperty('--dy'); }); }
function idleAgain() { noHints(); if (!document.hidden) idle = window.setTimeout(hint, 7000); }
function hint() {
  if (screen || drag || document.hidden) return;
  if (s.orders.some(o => found(s, o))) return; // the card is already waving
  const two = pair(s, reserved(s));
  if (two) for (const [a, b] of [two, [two[1], two[0]]]) {
    const [ax, ay] = spot(a), [bx, by] = spot(b), d = Math.hypot(bx - ax, by - ay), el = shown.get(at(s, a)!.i)?.firstElementChild as HTMLElement;
    el.style.setProperty('--dx', `${((bx - ax) / d) * 7}px`); el.style.setProperty('--dy', `${((by - ay) / d) * 7}px`); el.classList.add('nudge');
  } else { const p = places(s).find(q => { const c = at(s, q); return c && !c.s && tool(c); }); if (p !== undefined) act2(p, 'squash'); }
  idle = window.setTimeout(() => { noHints(); idleAgain(); }, 3200);
}
/** The hand shows the first few moves; after that, one short tip each time something new matters. */
function drawTips() {
  hand.hidden = true; hand.getAnimations().forEach(a => a.cancel());
  if (screen) return;
  const point = (from: [number, number], to = from) => {
    const r = bench.getBoundingClientRect(), a = `translate(${from[0] - r.left - 6}px,${from[1] - r.top - 2}px)`, b = `translate(${to[0] - r.left - 6}px,${to[1] - r.top - 2}px)`;
    hand.hidden = false; hand.style.transform = b;
    hand.animate(from === to ? [{ transform: `${a} scale(1.15)` }, { transform: `${a} scale(.95)` }, { transform: `${a} scale(1.15)` }] : [{ transform: a, opacity: 0 }, { transform: a, opacity: 1, offset: 0.2 }, { transform: b, opacity: 1, offset: 0.8 }, { transform: b, opacity: 0 }], { duration: from === to ? 900 : 1700, iterations: Infinity });
  };
  const centre = (q: string): [number, number] => { const r = $(q).getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; };
  if (s.served === 0) {
    if (found(s, s.orders[0])) { point(centre('.order')); return teach('Odile\'s thread is ready. Tap her card to give it.'); }
    const two = pair(s);
    if (two && at(s, two[0])!.k === 'thread') { point(middle(two[0]), middle(two[1])); return teach('Drag one onto its twin to merge them.'); }
    const p = s.cells.findIndex(c => c?.k === 'basket'); point(middle(p)); return teach('Tap the sewing basket. It never runs out.');
  }
  if (!s.done.length && canRestore(s, 'window')) { point(centre('#toHouse')); return teach('You have enough thimbles to mend something. Visit the library.'); }
  const once = (key: string, when: boolean, text: string) => { if (when && !save.tips.includes(key)) { save.tips.push(key); keep(); say(text, undefined, 8000); return true; } return false; };
  void (once('cart', s.served > 0 && !chosenBusy(), 'The cart gives pages and pencils. Tap a request to see how its item is made.')
    || once('tissue', s.served > 1 && !chosenBusy(), 'Things wrapped in tissue are free to use: drag a matching one onto them.')
    || once('room', s.cells.filter(c => !c).length <= 5, 'Getting full. Rest things on the shelf below, or drag them to the basket to put them back.'));
}
const chosenBusy = () => !!message && performance.now() < messageUntil;
function teach(text: string) { if (!message || message.text !== text) say(text, undefined, 60000); }

// ---------- Windows ----------
let screen: HTMLElement | null = null, guard = false, onClose: (() => void) | null = null;
function openScreen(cls: string, html: string, closed: (() => void) | null = null) {
  reports.note(`window ${cls.trim()} ${/<h2>([^<]*)/.exec(html)?.[1] ?? ''}`);
  if (screen) screen.remove();
  screen = document.createElement('dialog'); screen.setAttribute('open', ''); screen.className = `screen ${cls}`; screen.innerHTML = html; app.append(screen); onClose = closed;
  $('#game').inert = true; noHints(); hand.hidden = true;
  if (!guard) { history.pushState({ game: 1 }, ''); guard = true; } // so that Back on Android closes the window
  screen.addEventListener('click', e => { if ((e.target as Element).closest('[data-close]') || e.target === screen) closeScreen(); });
  return screen;
}
function closeScreen() {
  if (!screen) return;
  screen.remove(); screen = null; $('#game').inert = false;
  const then = onClose; onClose = null; draw(); idleAgain(); then?.(); drawTips();
}
addEventListener('popstate', () => { guard = false; if (talking) { talking(); history.pushState({ game: 1 }, ''); guard = true; } else if (screen && !screen.classList.contains('title')) closeScreen(); else history.back(); });
addEventListener('keydown', e => { if (e.key === 'Escape' && !talking && screen && !screen.classList.contains('title')) closeScreen(); });
const CLOSE = `<button class="x" data-close aria-label="Close">${icon('<path d="M8 8L24 24M24 8L8 24"/>')}</button>`;
const sheet = (title: string, body: string, closed: (() => void) | null = null, cls = '') => openScreen(`dim ${cls}`, `<div class="sheet"><div class="bar"><h2>${title}</h2>${CLOSE}</div><div class="body">${body}</div></div>`, closed);

/** People talking, one line at a time. Lines wait in the save until they have been read. */
let talking: (() => void) | null = null;
function linesOf(key: string): [Who, string][] { return key.startsWith('intro') ? CHAPTERS[+key.slice(5)]?.intro ?? [] : TASKS.find(t => t.id === key)?.says ?? []; }
function talk(then?: () => void) {
  const key = save.say[0];
  if (key === undefined) { then?.(); return; }
  const lines = linesOf(key), box = document.createElement('dialog');
  let n = 0;
  box.setAttribute('open', ''); box.className = 'talk'; app.append(box);
  const next = () => {
    if (n >= lines.length) { talking = null; box.remove(); save.say.shift(); keep(); talk(then); return; }
    const [who, text] = lines[n++];
    box.innerHTML = `<button aria-label="Next"><span class="big">${portrait(who)}</span><span class="bubble"><b>${PEOPLE[who].name}</b> <small>${PEOPLE[who].job}</small><span>${esc(text)}</span><i>${icon('<path d="M10 12L16 19L22 12"/>')}</i></span></button>`;
    $('button', box).addEventListener('click', () => { play('page'); next(); });
  };
  talking = next; next();
}

function openOrder(o: Order) {
  const el = sheet(PEOPLE[o.who].name, `<div class="ask"><span class="big">${portrait(o.who)}</span><p>${esc(words(o))}</p></div>
    ${o.w.map(([k, n]) => `<h3>${nameOf({ k, n })}${count(k, n) ? ' <em>ready</em>' : ''}</h3><p class="from">Comes from ${SOURCE[k]}.${k === 'fabric' && !hasTool('notion') ? ' Merge pins all the way up to make one.' : k === 'letter' && !hasTool('ink') ? ' Merge pencils all the way up to make one.' : ''}</p>${chain(k, n)}`).join('')}
    <p class="from">${ended(s) ? 'Pays one part of a sampler picture.' : `Pays ${pay(o.w)} thimbles. There is no hurry.`}</p>`);
  el.addEventListener('click', e => { const b = (e.target as Element).closest<HTMLElement>('[data-chain]'); if (b) openGuide(b.dataset.chain as Kind); });
}
const hasTool = (k: Kind) => s.cells.some(c => c && !c.s && c.k === k && tool(c));
const chain = (k: Kind, mark = 0) => `<div class="chain">${CHAINS[k].steps.map((name, i) => { const known = s.seen.includes(seenKey({ k, n: i + 1 })) || i + 1 === mark; return `<figure class="${known ? '' : 'unknown'}${i + 1 === mark ? ' mark' : ''}">${picture(k, i + 1)}<figcaption>${known ? name : '?'}</figcaption></figure>`; }).join('')}</div>`;
function openGuide(only?: Kind) {
  const list: Kind[] = [...ORDERED, ...TOOLS], all = list.reduce((t, k) => t + top(k), 0), known = s.seen.filter(x => !x.startsWith('parcel')).length;
  const el = sheet('Item guide', `<p class="from">${known} of ${all} found. Two of the same make the next one.</p>${list.map(k => `<h3 id="g-${k}">${CHAINS[k].title}</h3><p class="from">${k in SOURCE ? `From ${SOURCE[k as keyof typeof SOURCE]}.` : 'A gift from the library. It never runs out.'}</p>${chain(k)}`).join('')}`, null, 'full');
  if (only) $(`#g-${only}`, el)?.scrollIntoView();
}
function openMenu() {
  const el = sheet('Thimble &amp; Tome', `<button class="row" id="snd" role="switch" aria-checked="${save.sound}"><span>Sounds</span><i></i></button>
    <button class="row" id="how"><span>How to play</span></button><button class="row" id="sofar"><span>The story so far</span></button>
    <a class="row link" href="https://clesiemo3.com/games/"><span aria-hidden="true">‹</span> All games</a>
    <button class="row" id="again"><span>Start over</span></button><p class="from">Saved after every move.</p><div id="saves"><p>Your progress is saved on this device only.</p></div><div id="report"></div><div id="version"></div>`);
  saves.panel($('#saves', el)); reports.panel($('#report', el), closeScreen); updates.panel($('#version', el));
  $('#snd', el).addEventListener('click', e => { save.sound = !save.sound; keep(); (e.currentTarget as Element).setAttribute('aria-checked', String(save.sound)); play('pop'); });
  $('#how', el).addEventListener('click', openHow);
  $('#sofar', el).addEventListener('click', openSoFar);
  let sure = false;
  $('#again', el).addEventListener('click', e => {
    if (!sure) { sure = true; (e.currentTarget as HTMLElement).innerHTML = '<span>Tap again to erase everything and start over</span>'; (e.currentTarget as Element).classList.add('danger'); return; }
    forget(); save.hist = []; save.tips = []; save.say = ['intro0']; save.state = s = begin((Math.random() * 2 ** 31) | 0); keep(); chosen = -1; message = null; shown.forEach(x => x.remove()); shown.clear(); closeScreen(); talk(drawTips);
  });
}
function openHow() {
  const step = (pics: string, text: string) => `<div class="how"><span>${pics}</span><p>${text}</p></div>`;
  sheet('How to play', step(picture('basket', 1), 'Tap a tool to get things. Tools never run out, and nothing makes you wait.')
    + step(picture('thread', 3) + picture('thread', 3) + picture('thread', 4), 'Drag a thing onto its twin. Two of the same make the next one.')
    + step(portrait('bram'), 'Visitors ask for things. When a card turns green, tap it to give. They pay in thimbles.')
    + step(THIMBLE, 'Spend thimbles in the library, one repair at a time.')
    + step(COVER, 'Merge right beside a dust sheet to lift it. Things in tissue are freed by a match.')
    + step(picture('book', 5), 'Short of room? Rest things on the shelf at the bottom, or drag them to the basket to put them back. Undo takes back your last moves.')
    + step(picture('notion', 5), 'Pins grow into a sewing machine, and pencils into a typewriter. Those are tools too.'));
}
function openSoFar() {
  const told = (key: string) => !save.say.includes(key), part = (lines: [Who, string][]) => lines.map(([w, t]) => `<p class="said"><b>${PEOPLE[w].name}</b> ${esc(t)}</p>`).join('');
  sheet('The story so far', CHAPTERS.slice(0, chapterOf(s) + 1).map((c, i) => `<h3>${c.title}</h3>${told(`intro${i}`) ? part(c.intro) : ''}${s.done.map(id => TASKS.find(t => t.id === id)!).filter(t => t.chapter === i && told(t.id)).map(t => part(t.says)).join('')}`).join(''), null, 'full');
}

// ---------- The library ----------
/** Shows one room, or the whole building when `ch` is -1. */
function openHouse(ch: number, note = '') {
  const over = ended(s);
  const el = openScreen('library', `<div class="scene"><svg preserveAspectRatio="xMidYMid meet"></svg></div><div class="panel"></div>`);
  let room = ch, fresh = '';
  const art = $<SVGSVGElement>('svg', el), panel = $('.panel', el);
  const frame = () => (room < 0 ? '-20 -20 760 720' : view(room));
  function picture2() { art.setAttribute('viewBox', frame()); art.classList.toggle('all', room < 0); art.innerHTML = house(s.done, now2(), fresh); }
  const now2 = () => Math.min(chapterOf(s), CHAPTERS.length);
  function list() {
    const c = CHAPTERS[room], last = Math.min(now2(), CHAPTERS.length - 1);
    const go = (to: number, d: string, label: string, on: boolean) => `<button class="go" data-room="${to}" aria-label="${label}"${on ? '' : ' disabled'}>${icon(d)}</button>`;
    const nav = `<div class="rooms">${go(room - 1, '<path d="M20 6L10 16L20 26"/>', 'Room before', room > 0)}<h2>${room < 0 ? 'Little Selvedge Library' : c.title}</h2>${room < 0 ? go(0, '<path d="M12 6L22 16L12 26"/>', 'First room', true) : go(room + 1, '<path d="M12 6L22 16L12 26"/>', 'Next room', room < last)}</div>`;
    const body = room < 0 ? (ended(s) ? longSampler() : `<p class="from">${s.done.length} of ${TASKS.length} repairs done.</p>`)
      : c.tasks.map(t => { const done = s.done.includes(t.id), can = canRestore(s, t.id); const why = done ? '' : ({ others: 'After the other three', square: 'Needs the last square, for Juno', later: '', '': '' })[blocked(s, t.id)]; return `<div class="task${done ? ' done' : ''}"><span>${t.name}${why ? `<small>${why}</small>` : ''}</span>${done ? `<em>${icon('<path d="M6 17L13 24L26 8"/>')}</em>` : `<button data-task="${t.id}"${can ? '' : ' disabled'} aria-label="${t.name} for ${PRICE[t.id]} thimbles">${THIMBLE}${PRICE[t.id]}</button>`}</div>`; }).join('');
    panel.innerHTML = `${nav}${note ? `<p class="note">${note}</p>` : ''}<div class="tasks">${body}</div><div class="foot">${over || ended(s) ? '' : `<span class="purse">${THIMBLE}<b>${s.thimbles}</b></span>`}${room < 0 ? '' : '<button class="soft" data-room="-1">Whole house</button>'}<button class="main" data-close>To the bench</button></div>`;
  }
  panel.addEventListener('click', e => {
    const b = (e.target as Element).closest<HTMLButtonElement>('button');
    if (!b || talking) return;
    if (b.dataset.room) { room = +b.dataset.room; note = ''; fresh = ''; picture2(); list(); play('page'); }
    if (b.dataset.task) repairNow(b.dataset.task);
  });
  function repairNow(id: string) {
    const was = chapterOf(s);
    if (restore(s, id)[0]?.t === 'no') return;
    reports.note(`repair ${id}, ${s.thimbles} thimbles left`);
    save.hist = []; save.say.push(id);
    const next = chapterOf(s);
    if (next !== was && next < CHAPTERS.length) save.say.push(`intro${next}`);
    keep(); fresh = id; picture2(); list(); play('restore');
    const r = $(`[data-id="${id}"]`, el).getBoundingClientRect(), x = r.left + r.width / 2, y = r.top + r.height / 2;
    burst(x, y, 18, 90); setTimeout(() => burst(x, y, 14, 60), 160);
    const wait = calm.matches ? 300 : 1000;
    panel.inert = true;
    setTimeout(() => { panel.inert = false; if (screen !== el) return; talk(() => {
      if (screen !== el || next === was) return;
      room = ended(s) ? -1 : next; fresh = ''; picture2(); list();
      if (ended(s)) for (let i = 0; i < 6; i++) setTimeout(() => burst(innerWidth * (0.15 + Math.random() * 0.7), innerHeight * (0.1 + Math.random() * 0.35), 16, 90), i * 260);
    }); }, wait);
  }
  picture2(); list();
}
function longSampler() {
  const full = Math.floor(s.stitches / MOTIF), part = (s.stitches % MOTIF) / MOTIF, from = Math.max(0, full - 23);
  return `<p class="from">Each visitor you help adds a third of a picture. ${full} finished.</p><div class="motifs">${Array.from({ length: full - from + 1 }, (_, i) => { const n = full - i; return `<figure>${motif(n, n === full ? part : 1)}<figcaption>${n === full && !part ? 'Next' : MOTIFS[n % MOTIFS.length].name}</figcaption></figure>`; }).join('')}</div>`;
}
function openTitle() {
  const begun = s.moves > 0, el = openScreen('title', `<svg preserveAspectRatio="xMidYMax meet" viewBox="-20 -14 760 714">${house(s.done, chapterOf(s))}</svg><div class="name"><h1><span>Thimble</span> <i>&amp;</i> <span>Tome</span></h1><p>A cosy merge game of thread, books and one old secret.</p><button class="main" data-close>${begun ? 'Carry on' : 'Come in'}</button><a class="all" href="https://clesiemo3.com/games/"><span aria-hidden="true">‹</span> All games</a></div>`, () => talk(drawTips));
  $('.main', el).addEventListener('click', () => play('page'));
}

// ---------- Start ----------
$('#bin').innerHTML = `<svg viewBox="0 0 64 64" aria-hidden="true"><path d="M8 24H56L50 56Q49 59 46 59H18Q15 59 14 56Z" fill="${C.wood}" ${L}/><path d="M12 34H53M14 45H51M24 26L26 58M40 26L38 58" stroke="${C.dark}" stroke-width="2"/><rect x="5" y="20" width="54" height="8" rx="4" fill="#d79a5f" ${L}/><path d="M32 2V15M25 9L32 16L39 9" fill="none" stroke="#fdf3df" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/></svg><small>Put back</small>`;
addEventListener('resize', measure);
addEventListener('contextmenu', e => { if ((e.target as Element).closest?.('#game')) e.preventDefault(); });
document.addEventListener('gesturestart', e => e.preventDefault());
document.addEventListener('dblclick', e => e.preventDefault());
document.addEventListener('visibilitychange', () => { hush(document.hidden); document.body.classList.toggle('away', document.hidden); if (document.hidden) { noHints(); keep(); } else idleAgain(); });
addEventListener('pagehide', keep);
function replaceSave(text: string | null) {
  const next = open(text); forget();
  if (next?.state) Object.assign(save, { state: next.state, say: next.say, tips: next.tips });
  else Object.assign(save, { state: begin((Math.random() * 2 ** 31) | 0), say: ['intro0'], tips: [] });
  save.hist = []; s = save.state!; keep(); // Undo would go back to the other game
  chosen = -1; message = null; shown.forEach(x => x.remove()); shown.clear(); draw(true); openTitle();
}
const updates = startUpdates(import.meta.env.VITE_BUILD);
const reports = startReports({ game: 'thimble-and-tome', version: import.meta.env.VITE_BUILD, read: () => JSON.stringify(save), apply: replaceSave });
// Optional sign-in. This is one long game, so two copies cannot be joined: the player picks one, and the other is kept.
const saves = startSaves({
  game: 'thimble-and-tome', own: ['sound', 'hist'],
  started: kept => kept.state?.moves > 0,
  about: kept => { const t = open(JSON.stringify(kept))?.state; return !t ? '' : ended(t) ? 'library finished' : `${CHAPTERS[chapterOf(t)].title}, ${t.done.length} of ${TASKS.length} repairs`; },
  read: () => JSON.stringify(save),
  busy: () => !!drag || !!talking || (!!screen && !screen.classList.contains('title') && !screen.querySelector('#saves')),
  apply: replaceSave,
});
after.keep = saves.changed;
keep(); measure(); openTitle();

if (import.meta.env.DEV) {
  void import('../test/player.ts').then(({ sensibleStep }) => {
    const refresh = () => { save.state = s; save.hist = []; save.say = []; chosen = -1; keep(); closeScreen(); draw(true); };
    const until = (stop: () => boolean) => { for (let i = 0; i < 60000 && !stop(); i++) sensibleStep(s); refresh(); return s.moves; };
    (window as unknown as { qa: unknown }).qa = {
      state: () => s, save: () => save, chapter: (n: number) => until(() => chapterOf(s) >= n), finish: () => until(() => ended(s)), steps: (n: number) => { let k = 0; return until(() => k++ >= n); },
      rich: () => { s.thimbles = 999; refresh(); }, seed: (n: number) => { s = begin(n); refresh(); }, set: (t: State) => { s = t; refresh(); },
      house: (n: number) => openHouse(n), guide: () => openGuide(), menu: () => openMenu(), how: openHow, story: openSoFar, order: (n: number) => openOrder(s.orders[n]), talk: (k: string) => { save.say = [k]; talk(); }, undo,
    };
  });
}
