// Screens, fingers, the clock, and turning what happens in the rules into sights and sounds.
import './style.css';
import { BOSSES, PERKS, PERK_IDS, POWERS, POWER_IDS, STEP, UPGRADES, UPGRADE_IDS, UPGRADE_LEVELS, WEAPONS, perkCost, upgradeCost } from './data.ts';
import type { PerkId, UpgradeId } from './data.ts';
import { FEATS } from './feats.ts';
import { icons } from './icons.ts';
import { POP } from './models.ts';
import { Sim, clamp } from './sim.ts';
import type { Course } from './sim.ts';
import { hush, play, wake } from './sound.ts';
import { CHAPTERS, OLD_END, STAGES, buildEndless, buildStage, placeAt } from './stages.ts';
import { after as saved, keep, read, save } from './store.ts';
import { Steer } from './steer.ts';
import { View } from './view.ts';
import { startReports } from '../../shared/reports.ts';
import { startUpdates } from '../../shared/updates.ts';
import { startSaves } from '../../shared/saves.ts';
import { startFeats } from '../../shared/feats.ts';
import { advertised } from '../../shared/merges.ts';

const $ = <E extends HTMLElement>(q: string) => document.querySelector<E>(q)!;
const canvas = $<HTMLCanvasElement>('#stage'), app = $('#app'), sheet = $<HTMLDialogElement>('#sheet');
let view: View;
try { view = new View(canvas); } catch { app.innerHTML = '<div class="title"><p class="tag">This browser could not start 3D drawing. Closing other tabs or restarting the browser usually helps.</p></div>'; throw new Error('WebGL is not available'); }
const quiet = matchMedia('(prefers-reduced-motion: reduce)'), calmly = () => { view.calm = quiet.matches; };
calmly(); quiet.addEventListener('change', calmly);
const { GOLD, GREEN, RED } = View.colours;

type Mode = 'title' | 'play' | 'paused' | 'ending';
const parade = (): Course => ({ items: [], length: Infinity, coins: 0, start: 14 });
let mode: Mode = 'title', stage = 0; // stage -1 is endless
let sim = new Sim(parade(), { start: 0, damage: 0, rate: 0, gates: 0 }, 1);
let left = 0, slow = 1, ending = 0, lossesInARow = 0, lastLost = -9, tips = new Set<string>();
const keys = new Set<string>(), steer = new Steer();

// ---- screens ----
/** Names of stages and bosses go at the top, before anything is near; the rest goes under the squad, where it hides nothing. */
const say = (html: string, stay = false, low = false) => { const el = app.querySelector<HTMLElement>('.shout'); if (!el) return; el.className = 'shout'; void el.offsetWidth; el.innerHTML = html; el.className = `shout ${stay ? 'stay' : 'on'}${low ? ' low' : ''}`; };
const purse = () => `<span class="purse">${icons.coin}<span>${save.coins}</span></span>`;
const isOpen = (id: PerkId) => save.won.length >= PERKS[id].after;
const canUpgrade = () => UPGRADE_IDS.some(id => upgradeCost(save.up[id]) <= save.coins), canPerk = () => PERK_IDS.some(id => isOpen(id) && perkCost(id, save.perks[id]) <= save.coins);
const canBuy = () => canUpgrade() || canPerk();
const soundButton = () => `<button class="round" data-do="sound" aria-label="${save.sound ? 'Turn sound off' : 'Turn sound on'}">${save.sound ? icons.sound : icons.mute}</button>`;

function title() {
  mode = 'title'; close();
  const next = Math.min(save.won.length, STAGES.length - 1), done = save.won.length >= STAGES.length;
  sim = new Sim(parade(), { start: 0, damage: 0, rate: 0, gates: 0 }, 1); view.reset(); view.setPlace(STAGES[next]!.place);
  app.innerHTML = `<div class="title"><div class="bar">${purse()}<span class="pair"><button class="round" data-do="progress" aria-label="Your progress and sign-in">${icons.cloud}</button>${soundButton()}</span></div>
    <h1 class="logo"><b>exactly</b>As Advertised</h1><p class="tag">The game from the ad. The actual one.</p>
    <div class="menu"><button class="big" data-do="next">${done ? '<span>Play the last stage again</span>' : `<span>${save.won.length ? 'Continue' : 'Play'}<br><small>${next + 1}. ${STAGES[next]!.name}</small></span>`}</button>
    <div class="row"><button class="mid" data-do="stages">Stages</button><button class="mid ${canBuy() ? 'nudge' : ''}" data-do="shop">Workshop</button></div>
    <button class="mid" data-do="endless"><span>Endless road<br><small>${save.best ? `best ${save.best} m` : 'how far can you get?'}</small></span></button><a class="all" href="https://clesiemo3.com/games/"><span aria-hidden="true">‹</span> All games</a></div></div>`;
  saves.changed();
}
let after: (() => void) | null = null; // what closing the open window leads to
function open(html: string, then: (() => void) | null = null) {
  sheet.innerHTML = html; after = then;
  if (!sheet.open) { sheet.showModal(); sheet.tabIndex = -1; sheet.focus(); }
  sheet.scrollTop = 0; step();
}
function close() { after = null; if (sheet.open) sheet.close(); }
const head = (text: string) => `<div class="head"><button class="round" data-do="back" aria-label="Back">${icons.back}</button><h2>${text}</h2>`;

function stages(then: () => void = title) {
  // One chapter open at a time, the one being played, so that all of them fit on a phone.
  const next = Math.min(save.won.length, STAGES.length - 1);
  open(`${head('Stages')}</div>${CHAPTERS.map(p => `<details name="chapter" class="chapter ${p.id}" ${next >= p.from && next <= p.to ? 'open' : ''}><summary><b>${p.name}</b><span>${save.won.length < p.from ? icons.lock : `${Math.min(p.to - p.from + 1, save.won.length - p.from)} of ${p.to - p.from + 1}`}</span></summary><div class="stages">${STAGES.map((s, i) => {
    if (i < p.from || i > p.to) return '';
    const won = save.won[i], locked = i > save.won.length;
    return `<button data-stage="${i}" class="${won !== undefined ? 'won' : locked ? '' : 'next'} ${s.boss ? 'boss' : ''}" ${locked ? 'disabled' : ''} aria-label="Stage ${i + 1}, ${s.name}${s.boss ? ', with a boss' : ''}${locked ? ', locked' : ''}">${locked ? icons.lock : `${i + 1}<small>${won !== undefined ? `${won} home` : 'new'}</small>`}</button>`;
  }).join('')}</div></details>`).join('')}<p style="margin-bottom:0">A red dot means a boss is waiting.</p>`, then);
}
/** Signing in leaves the page, so this is only on the first screen. */
function progress() { open(`${head('Your progress')}</div><div id="saves"><p>Your progress is saved on this device only.</p></div><div id="feats"></div><div id="report"></div><div id="version"></div>`, title); saves.panel($('#saves')); feats.panel($('#feats')); trouble(); }
/** "Report a problem" and the version, in the window that is open. */
function trouble(back?: () => void) { reports.panel($('#report'), close, back); updates.panel($('#version')); }
let tab = 0; // 1 is the endless road's part of the workshop
function shop(then: () => void = title) {
  const at = sheet.querySelector('.tabs') ? sheet.scrollTop : 0, row = (buy: string, icon: string, name: string, what: string, level: number, of: number, cost: number, shut = '') => {
    const full = level >= of, no = full || !!shut || cost > save.coins;
    return `<button data-buy="${buy}" class="${no ? 'no' : ''} ${shut ? 'shut' : ''}" aria-disabled="${no}">${icon}<span><strong>${name}</strong><em>${what}</em>${of > 1 ? `<span class="pips">${Array.from({ length: of }, (_, i) => `<i class="${i < level ? 'on' : ''}"></i>`).join('')}</span>` : ''}</span><span class="cost">${shut ? icons.lock : full ? 'Full' : `${icons.coin}${cost}`}</span></button>`;
  };
  const perks = (after: number) => PERK_IDS.filter(id => PERKS[id].after === after).map(id => { const l = save.perks[id], p = PERKS[id], of = p.costs.length; return row(id, icons[id], p.name, p.what(Math.min(of, l + 1)), l, of, perkCost(id, l), isOpen(id) ? '' : 'shut'); }).join('');
  const until = (n: number) => (save.won.length >= n ? '' : `<p class="until">Opens when you beat stage ${n}, ${STAGES[n - 1]!.name}.</p>`);
  open(`${head('Workshop')}${purse()}</div><div class="tabs"><button data-do="tab-all" class="${tab ? '' : 'on'}" aria-pressed="${!tab}">Every road</button><button data-do="tab-far" class="${tab ? 'on' : ''}" aria-pressed="${!!tab}">Endless road</button></div>${tab
    ? `<p style="margin-bottom:0">Perks that work on the endless road only. The further you get there, the more coins each metre pays.</p>${until(OLD_END)}<div class="shop">${perks(16)}</div>${until(STAGES.length)}<div class="shop">${perks(40)}</div>`
    : `<p style="margin-bottom:0">Coins come from playing. There is nothing to buy with real money, unlike in the ad.</p><div class="shop">${UPGRADE_IDS.map(id => {
    const l = save.up[id]; return row(id, icons[id], UPGRADES[id].name, UPGRADES[id].what(Math.min(UPGRADE_LEVELS, l + 1)), l, UPGRADE_LEVELS, upgradeCost(l));
  }).join('')}</div>`}`, then);
  sheet.scrollTop = at;
}
function pause() {
  if (mode !== 'play') return;
  mode = 'paused'; hush(); keys.clear(); reports.note(`paused at ${Math.round(sim.dist)} m, squad ${sim.squad}`); rest();
}
function rest() {
  open(`<div class="head"><h2>Paused</h2>${soundButton()}</div><p>The horde is waiting politely.</p><div class="stack"><button class="big" data-do="resume">Carry on</button><button class="mid" data-do="retry">Start again</button><button class="mid" data-do="home">Leave the road</button></div><div id="report"></div><div id="version"></div>`, resume);
  trouble(rest);
}
function resume() { if (mode !== 'paused') return; close(); wake(); mode = 'play'; before = 0; steer.letGo(); }

// ---- a run ----
function start(which: number) {
  stage = which; close(); wake(); view.reset();
  const seeds = [0, 0].map(() => 1 + Math.floor(Math.random() * 1e6)), course = which < 0 ? buildEndless(save.perks.ahead, save.perks.bubbles) : buildStage(which, seeds[0]!);
  // Stuck on a stage? The box turns out to hold a few spares.
  if (lastLost !== which) lossesInARow = 0;
  const spare = which >= 0 ? Math.min(6, Math.max(0, lossesInARow - 1) * 2) : 0;
  if (spare) course.start = 1 + spare;
  sim = new Sim(course, { ...save.up }, seeds[1]!, which < 0 ? { ...save.perks } : undefined);
  reports.note(`${which < 0 ? 'endless' : `stage ${which + 1}`}, seeds ${seeds}, ${spare} spare, upgrades ${JSON.stringify(save.up)}${which < 0 ? `, perks ${JSON.stringify(save.perks)}` : ''}`);
  mode = 'play'; left = ending = 0; slow = 1; before = 0; steer.letGo(); steer.set(0); tips = new Set();
  view.setPlace(which < 0 ? placeAt(sim.dist) : STAGES[which]!.place);
  app.innerHTML = `<div class="hud"><div class="bar"><button class="round" data-do="pause" aria-label="Pause">${icons.pause}</button><div class="track"></div><span class="purse">${icons.coin}<span class="won">0</span></span></div>
    <div class="shout"></div><div class="gun"></div><div class="powers"></div>${sim.stamps ? `<button class="stamp" aria-label="Stamp the next gates">${icons.redraw}<b></b></button>` : ''}<div class="real">ACTUAL GAMEPLAY</div>${save.taught ? '' : `<div class="swipe">${icons.hand}</div>`}</div><div class="ouch"></div>`;
  track(); gun(); step();
  if (!save.taught) say('Slide to move<small>They fire by themselves</small>', true);
  else say(which < 0 ? `Endless road${save.best ? `<small>Your best is ${save.best} m</small>` : ''}` : `${which + 1}. ${STAGES[which]!.name}${spare ? `<small>The box had ${spare} spare soldiers in it</small>` : STAGES[which]!.hint && save.won[which] === undefined ? `<small>${STAGES[which]!.hint}</small>` : ''}`);
}
function track() {
  const el = app.querySelector<HTMLElement>('.track'); if (!el) return;
  el.className = sim.boss ? 'track boss' : 'track';
  el.innerHTML = sim.boss ? `${BOSSES[sim.boss.id].name}<i><b></b></i>` : stage < 0 ? '<span class="far">0 m</span>' : `Stage ${stage + 1}<i><b></b></i>`;
  shown.fill(-1);
}
function gun() { const el = app.querySelector('.gun'); if (el) el.innerHTML = `${WEAPONS[sim.weapon].name}${sim.level ? ` <u>${'★'.repeat(sim.level)}</u>` : ''}`; }
const shown = [-1, -1]; // last drawn bar and coins, so the page is only touched when a number changes
function hud() {
  const bar = Math.round((sim.boss ? sim.boss.hp / sim.boss.max : stage < 0 ? sim.dist : sim.progress * 100) * (sim.boss ? 100 : 1)), coins = sim.coins;
  if (bar !== shown[0]) { shown[0] = bar; const b = app.querySelector<HTMLElement>('.track b'), far = app.querySelector('.far'); if (b) b.style.transform = `scaleX(${clamp(bar / 100, 0, 1)})`; if (far) far.textContent = `${bar} m`; }
  if (coins !== shown[1]) { shown[1] = coins; const el = app.querySelector('.won'); if (el) el.textContent = String(coins); }
}
/** Chips with the seconds left on each short-lived power. */
let chips = '';
function powers() {
  const on = POWER_IDS.filter(id => sim.power[id] > 0), key = on.map(id => id + Math.ceil(sim.power[id])).join(), el = app.querySelector('.powers');
  if (el && key !== chips) { chips = key; el.innerHTML = on.map(id => `<div class="${id}"><b>${Math.ceil(sim.power[id])}</b>${POWERS[id].name}<i><u></u></i></div>`).join(''); }
  el?.querySelectorAll('u').forEach((u, i) => { u.style.transform = `scaleX(${sim.power[on[i]!] / POWERS[on[i]!].seconds})`; });
}
/** The gate stamp, if it was bought: lit while there is a row to use it on. */
let stampKey = '';
function stampButton() {
  const el = app.querySelector<HTMLElement>('.stamp'), key = `${sim.stamps}${!!sim.stampable}`;
  if (!el || (key === stampKey && el.lastElementChild!.textContent)) return;
  stampKey = key; el.lastElementChild!.textContent = String(sim.stamps); el.classList.toggle('ready', !!sim.stampable); el.hidden = !sim.stamps;
}
const pick = (list: string[]) => list[Math.floor(Math.random() * list.length)]!;
function finish() {
  const won = sim.state === 'won', coins = sim.coins, far = Math.round(sim.dist);
  save.coins += coins; hush(); reports.note(`${won ? 'won' : 'lost'} at ${far} m, squad ${sim.squad}, ${coins} coins`);
  const record = stage < 0 && far > save.best;
  if (record) save.best = far;
  let first = false;
  if (stage >= 0 && won) { first = save.won[stage] === undefined; save.won[stage] = Math.max(save.won[stage] ?? 0, sim.squad); lossesInARow = 0; }
  if (!won) { lossesInARow = lastLost === stage ? lossesInARow + 1 : 1; lastLost = stage; }
  save.taught = true;
  if (won) {
    const boss = !!STAGES[stage]!.boss;
    if (stage >= 20 && !sim.lost) feats.earn('nobody-lost');
    if (stage === 3 && !sim.gatesUsed) feats.earn('no-gates');
    if (sim.squad <= 3 && sim.peak >= 20) feats.earn('one-left');
    if (boss && !sim.crates0) feats.earn('peas-only');
    if (sim.red >= 2) feats.earn('wrong-gates');
  }
  if (sim.boom >= 20) feats.earn('big-bang');
  if (sim.peak >= 400) feats.earn('full-house');
  if (stage < 0 && sim.bosses >= 3) feats.earn('three-bosses');
  keep();
  const work = `<button class="mid ${canBuy() ? 'nudge' : ''}" data-do="shop"><span>Workshop${canBuy() ? `<br><small>new ${canUpgrade() ? 'upgrade' : 'perk'}</small>` : ''}</span></button>`;
  const tally = (list: [string | number, string][]) => `<div class="tally">${list.map(([n, w]) => `<div><b>${n}</b>${w}</div>`).join('')}</div>`;
  results = () => {
    if (stage < 0) open(`<h2>${record ? 'New best!' : 'Out of soldiers'}</h2><p>${pick(['The road went on without you.', 'The ad never showed this part.', 'Nobody has seen the end. We checked: there isn\'t one.'])}</p>${tally([[`${far} m`, record ? 'your best yet' : `best ${save.best} m`], [sim.kills, 'toys popped'], [`+${coins}`, 'coins']])}<div class="stack"><button class="big" data-do="retry">Again</button><div class="row">${work}<button class="mid" data-do="home">Home</button></div></div>`, title);
    else if (won) {
      const last = stage === STAGES.length - 1, half = first && stage === OLD_END - 1;
      open(`<h2>${last && first ? 'You finished it!' : 'Stage clear!'}</h2><p>${last ? `That is the whole game, exactly as advertised.${first ? ' The last perks for the endless road are now in the workshop.' : ' The endless road is still out there.'}` : half ? 'The attic is quiet again, but it is a long way down. The workshop now sells perks for the endless road, too.' : pick(['This is where an ad would stop and ask you to download something else.', 'And it only took choosing the bigger number.', 'No castle to rebuild. Straight on to the next road.', 'The person playing in the ad always picks the wrong gate. Not you.'])}</p>${tally([[sim.squad, 'came home'], [sim.kills, 'toys popped'], [`+${coins}`, 'coins']])}<div class="stack">${last ? '<button class="big" data-do="endless">Endless road</button>' : `<button class="big" data-do="after"><span>Next stage<br><small>${stage + 2}. ${STAGES[stage + 1]!.name}</small></span></button>`}<div class="row">${work}<button class="mid" data-do="home">Home</button></div></div>`, title);
    } else open(`<h2>${sim.progress > 0.7 ? 'So close!' : 'Out of soldiers'}</h2><p>${pick(['"Only 1% can pass this stage!" is what an ad would say. It is not true. Have another go.', 'You still keep the coins for the road you covered.', 'Even the ads lose on purpose here.'])}</p>${tally([[`${Math.round(sim.progress * 100)}%`, 'of the road'], [sim.peak, 'biggest squad'], [`+${coins}`, 'coins']])}<div class="stack"><button class="big" data-do="retry">Try again</button><div class="row">${work}<button class="mid" data-do="home">Home</button></div></div>`, title);
  };
  results();
}
let results = () => {};

// ---- what just happened, as sights and sounds ----
function show() {
  const place = view.place!, bits = POP[place];
  let sparks = 0, pops = 0;
  for (const h of sim.news) switch (h.e) {
    case 'shot': play(sim.weapon); break;
    case 'hit': if (sparks++ < 4) view.puff(h.x, 0.7, -h.z, 1, [0xfff6d6, 0xffd23f], 3, 0.12); play('hit'); break;
    case 'tick': play('tick'); if (sparks++ < 3) view.puff(h.x, 1.5, -h.z, 1, [0x9fdcff], 2.5, 0.13); break;
    case 'pop': if (pops++ < 14) view.puff(h.x, 0.5, -h.z, h.kind === 'brute' ? 26 : 6, bits, h.kind === 'brute' ? 7 : 4.5, h.kind === 'brute' ? 0.3 : 0.19); if (h.kind === 'brute') { view.ring(h.x, h.z, 2.4); play('break'); } play('pop'); break;
    case 'shell': view.puff(h.x, 0.6, -h.z, 3, [0xb9c4d6, 0x7f8ba3], 5, 0.2); play('hit'); break;
    case 'lose': view.tumble(h.x * 0.5 + sim.x * 0.5, 0, h.n); if (h.n > 1 || !(sim.time % 0.3 > 0.1)) view.note(`−${h.n}`, sim.x + 1.1, 1.6, 0, RED, h.n > 4 ? 1.3 : 0.85); play('lose'); if (h.n >= 3) flash(); break;
    case 'gate': {
      view.bump(); play(h.good ? 'good' : 'bad'); reports.note(`gate ${h.gate.op} ${Math.floor(h.gate.v)} at ${Math.round(sim.dist)} m, squad ${sim.squad}`);
      const v = Math.floor(Math.abs(h.gate.v)), words = h.gain ? `${h.gain > 0 ? '+' : '−'}${Math.abs(h.gain)}` : h.gate.op === 'spread' ? '+1' : h.gate.op === 'rate' || h.gate.op === 'dmg' ? `+${v}%` : '+0';
      view.note(words, h.x, 3, 0, !h.good ? RED : (h.gain ?? 0) < 0 ? GOLD : GREEN, 1.7);
      if (h.good) { view.puff(h.x, 0.8, 0, 16, [0x9fdcff, 0xffffff, 0xffd23f], 5); view.ring(h.x, 0, 2.2); } else { flash(); if (h.gain < 0) view.tumble(h.x, 0, -h.gain); }
      if (navigator.vibrate) navigator.vibrate(h.good ? 12 : [30, 30, 30]);
      break;
    }
    case 'power': play('weapon'); view.bump(); view.ring(sim.x, 0, 3); break;
    case 'faded': play('fade'); break;
    case 'saved': view.puff(h.x, 0.8, -h.z, 5, [0x58c7ff, 0xffffff], 5, 0.18); play('hit'); break;
    case 'coin': view.puff(h.x, 1, -h.z, 3, [0xffc93c, 0xffe08a], 4, 0.24); play('coin'); break;
    case 'break': view.puff(h.x, 1, -h.z, 22, [0xc98a4b, 0x8f5a2c, 0xffd23f], 6, 0.26); view.ring(h.x, h.z, 2); view.shake = Math.max(view.shake, 0.28); play('break');
      if (h.reward.kind === 'squad') { view.note(`+${h.reward.v}`, sim.x, 3, 0, GREEN, 1.7); view.bump(); play('good'); }
      if (h.reward.kind === 'coins') { view.note(`+${h.reward.v}`, h.x, 2.4, -h.z, GOLD, 1.4); play('buy'); } break;
    case 'weapon': gun(); say(`${WEAPONS[h.w].name}!${h.level ? `<small>${'★'.repeat(h.level)} even better</small>` : ''}`, false, true); play('weapon'); view.bump(); break;
    case 'bump': view.puff(h.x, 0.7, -h.z, 14, [0xe8553f, 0xfff1d6], 5, 0.22); view.shake = Math.max(view.shake, 0.4); play('bump'); break;
    case 'blast': view.ring(h.x, h.z, h.r); if (h.r > 3) { view.puff(h.x, 1, -h.z, 40, [0xff7a3d, 0xffd23f, 0xe8332a], 10, 0.34); view.shake = Math.max(view.shake, 0.6); play('blast'); } else { if (sparks++ < 3) view.puff(h.x, 0.6, -h.z, 3, [0xff9d3d, 0xffd23f], 5, 0.2); play('hit'); } break;
    case 'warn': play('warn'); break;
    case 'slam': view.slam(h.x, h.w); play('slam'); break;
    case 'open': view.puff(h.x, 1.6, -h.z, 26, [0xff4fa8, 0xffd23f, 0xfffaf0], 6, 0.22); play(h.good ? 'good' : 'bad'); break;
    case 'lid': view.puff(h.x, 1, -h.z, 3, [0xb9c4d6, 0xffffff], 3, 0.15); play('tick'); break;
    case 'loot': view.note(`+${h.n}`, h.x, 2, -h.z, GOLD, 1.5); view.puff(h.x, 1, -h.z, 18, [0xffc93c, 0xffe08a], 6, 0.26); play('buy'); break;
    case 'wind': say(`Second wind!<small>${h.n} of them get up again</small>`); view.note(`+${h.n}`, sim.x, 3, 0, GREEN, 1.7); for (const r of [4, 8, 13]) view.ring(sim.x, 0, r); view.shake = Math.max(view.shake, 0.6); view.bump(); play('win'); break;
    case 'redraw': say('Stamped!', false, true); play('good'); break;
    case 'honk': play('fan'); break;
    case 'bounty': view.note(`+${h.n}`, sim.x, 3, 0, GREEN, 1.7); view.bump(); play('good'); break;
    case 'guard': play('shut'); break;
    case 'boss': reports.note(`boss ${h.id}`); track(); say(`${BOSSES[h.id].name}<small>${BOSSES[h.id].line}</small>`); play('boss'); break;
    case 'bossdown': reports.note('boss down'); track(); slow = 0.25; view.puff(h.x, 2, -h.z, 90, [...bits, 0xffd23f, 0xffffff], 12, 0.42); for (const r of [3, 5, 8]) view.ring(h.x, h.z, r); view.shake = 0.9; play('blast'); play('weapon'); break;
    case 'win': mode = 'ending'; ending = 1.1; say('Made it!'); play('win'); for (let i = 0; i < 5; i++) view.puff((i - 2) * 2, 3, -1, 22, [0xffd23f, 0x3fb6a8, 0xe8553f, 0xffffff], 6, 0.24); break;
    case 'over': mode = 'ending'; ending = 1.4; play('over'); break;
  }
  sim.news.length = 0;
}
function flash() { const el = app.querySelector<HTMLElement>('.ouch'); if (!el) return; el.classList.remove('on'); void el.offsetWidth; el.classList.add('on'); }
/** The first stage explains itself as things come into view. */
function teach() {
  if (stage !== 0 || save.won.length) return;
  const tip = (id: string, html: string) => { if (tips.has(id)) return; tips.add(id); say(html, false, true); };
  if (sim.gates.some(g => g.z < 26 && g.z > 8) && sim.time > 1.5 && !app.querySelector('.swipe')) tip('gate', 'Walk through the bigger number');
  if (sim.crates.some(c => c.z < 34 && c.z > 8)) tip('crate', 'Shoot the crate for a better popper<small>but mind the horde!</small>');
}

// ---- the clock ----
let before = 0, times: number[] = [], work: number[] = [], slowFrames = 0, counted = 0;
function frame(now: number) {
  requestAnimationFrame(frame);
  const gap = before ? now - before : 16; before = now;
  const dt = Math.min(gap, 100) / 1000, t0 = performance.now();
  if (document.hidden || view.lost || (mode as string) === 'still') return;
  if (mode === 'play') {
    if (keys.size) steer.keys(((keys.has('r') ? 1 : 0) - (keys.has('l') ? 1 : 0)) * 13 * dt);
    sim.target = steer.target;
    slow = Math.min(1, slow + dt * 0.7);
    left += dt * slow;
    while (left >= STEP) { left -= STEP; if (sim.state === 'run') sim.step(); }
    if (stage < 0) view.setPlace(placeAt(sim.dist));
    show(); hud(); powers(); stampButton(); teach();
  } else if (mode === 'ending') { ending -= dt; if (ending <= 0) { mode = 'title'; finish(); } }
  // Struggling for two seconds in a row? Draw fewer dots. This wipes the picture, so it has to come before drawing, not after:
  // done after, the frame reached the screen blank, which looked like a flicker.
  if (mode === 'play') { counted++; if (gap > 21) slowFrames++; if (counted >= 120) { if (slowFrames > 80) view.easeOff(); counted = slowFrames = 0; } }
  if (mode !== 'paused') view.draw(sim, mode === 'play' ? left / STEP : 1, dt, mode === 'title' && !sheet.open ? Math.sin(now / 1900) * 1.6 : sim.state === 'run' ? clamp(sim.target, -sim.limit, sim.limit) : sim.x, sim.course.length === Infinity && !sim.course.more, mode === 'ending' && sim.state === 'won' ? 1.1 - ending : 0);
  if (import.meta.env.DEV) { times.push(gap); work.push(performance.now() - t0); if (times.length > 900) { times.shift(); work.shift(); } }
}

// ---- fingers, mouse and keys ----
/** How many pixels one unit of road takes up where the squad stands. */
const perUnit = () => innerHeight / 2 / Math.tan(view.camera.fov * Math.PI / 360) / 14.8, unit = (e: PointerEvent) => (e.clientX - innerWidth / 2) / perUnit();
canvas.addEventListener('pointerdown', e => { wake(); if (mode !== 'play' || e.pointerType === 'mouse') return; steer.down(e.pointerId, unit(e)); try { canvas.setPointerCapture(e.pointerId); } catch { /* the finger is already gone */ } });
addEventListener('pointermove', e => {
  if (mode !== 'play') return;
  if (e.pointerType === 'mouse') steer.hover(unit(e)); else steer.drag(e.pointerId, unit(e));
  if (Math.abs(steer.target) > 0.8) learnt();
});
for (const kind of ['pointerup', 'pointercancel'] as const) addEventListener(kind, e => steer.up(e.pointerId));
document.documentElement.addEventListener('pointerleave', e => { if (e.pointerType === 'mouse') steer.loseMouse(); });
function learnt() { const hand = app.querySelector('.swipe'); if (hand) { hand.remove(); say('That\'s it!', false, true); } }
const side = (k: string) => (k === 'ArrowLeft' || k === 'a' || k === 'A' ? 'l' : k === 'ArrowRight' || k === 'd' || k === 'D' ? 'r' : '');
addEventListener('keydown', e => { const s = side(e.key); if (s && mode === 'play') { keys.add(s); learnt(); e.preventDefault(); } if ((e.key === ' ' || e.key === 'e') && mode === 'play' && !e.repeat) { e.preventDefault(); sim.stamp(); } if ((e.key === 'Escape' || e.key === 'p') && mode === 'play') { e.preventDefault(); pause(); } });
addEventListener('keyup', e => keys.delete(side(e.key)));
addEventListener('blur', () => { keys.clear(); steer.loseMouse(); });
for (const kind of ['gesturestart', 'dblclick', 'contextmenu']) document.addEventListener(kind, e => e.preventDefault());
document.addEventListener('touchmove', e => { if (!sheet.open) e.preventDefault(); }, { passive: false });
document.addEventListener('visibilitychange', () => { if (document.hidden) { pause(); hush(); } });
canvas.addEventListener('webglcontextlost', () => { reports.note('graphics memory lost'); if (mode === 'play') { pause(); sheet.querySelector('p')!.textContent = 'The phone needed its graphics memory back. Everything is still here.'; } });
addEventListener('resize', () => { view.resize(); steer.loseMouse(); });
sheet.addEventListener('cancel', e => { e.preventDefault(); after?.(); });

// The Back button on Android: leaves a window or pauses a run, and only leaves the page from the first screen.
let deep = false;
function step() { if (!deep) { deep = true; history.pushState({ deep }, ''); } }
addEventListener('popstate', () => { deep = false; if (mode === 'play') pause(); else if (after) after(); });

// Pressed, not clicked: a phone makes no click for a second finger while the first one steers.
app.addEventListener('pointerdown', e => { if ((e.target as Element).closest('.stamp') && mode === 'play') { e.stopPropagation(); wake(); sim.stamp(); } });
document.addEventListener('click', e => {
  const b = (e.target as Element).closest<HTMLElement>('[data-do], [data-stage], [data-buy]');
  if (!b) return;
  wake(); play('tap');
  if (!b.dataset.stage) reports.note(b.dataset.do ?? `buy ${b.dataset.buy}`);
  if (b.dataset.stage) return start(Number(b.dataset.stage));
  if (b.dataset.buy) {
    const id = b.dataset.buy as UpgradeId & PerkId, perk = id in PERKS, cost = perk ? perkCost(id, save.perks[id]) : upgradeCost(save.up[id]);
    if (cost <= save.coins && (!perk || isOpen(id))) { save.coins -= cost; if (perk) save.perks[id]++; else save.up[id]++; keep(); play('buy'); shop(after ?? title); }
    return;
  }
  switch (b.dataset.do) {
    case 'next': return start(Math.min(save.won.length, STAGES.length - 1));
    case 'after': return start(stage + 1);
    case 'endless': return start(-1);
    case 'progress': return progress();
    case 'stages': return stages();
    case 'shop': tab = canUpgrade() ? 0 : canPerk() || (sheet.open && stage < 0) ? 1 : 0; return shop(sheet.open ? backToResults : title);
    case 'tab-all': case 'tab-far': tab = b.dataset.do === 'tab-far' ? 1 : 0; sheet.scrollTop = 0; return shop(after ?? title);
    case 'back': return after?.();
    case 'pause': return pause();
    case 'resume': return resume();
    case 'retry': return start(stage);
    case 'home': return title();
    case 'sound': save.sound = !save.sound; keep(); if (save.sound) { wake(); play('tap'); } else hush(); for (const s of document.querySelectorAll('[data-do=sound]')) { s.innerHTML = save.sound ? icons.sound : icons.mute; s.setAttribute('aria-label', save.sound ? 'Turn sound off' : 'Turn sound on'); }
  }
});
const backToResults = () => { results(); const nudge = sheet.querySelector('.nudge'); if (nudge && !canBuy()) { nudge.classList.remove('nudge'); nudge.textContent = 'Workshop'; } };

const updates = startUpdates(import.meta.env.VITE_BUILD, () => (mode === 'paused' ? ' Updating ends this run.' : ''));
const reports = startReports({ game: 'as-advertised', version: import.meta.env.VITE_BUILD, read: () => JSON.stringify(save), apply: text => { Object.assign(save, read(text)); keep(); title(); } });
// Optional sign-in.
const saves = startSaves({
  game: 'as-advertised', merge: advertised(upgradeCost, perkCost), own: ['sound'],
  started: s => s.coins > 0 || s.best > 0 || s.won?.length > 0,
  read: () => JSON.stringify(save),
  busy: () => mode !== 'title' || (sheet.open && !sheet.querySelector('#saves')),
  apply: text => { const here = sheet.open; Object.assign(save, read(text)); keep(); title(); if (here) progress(); },
});
const feats = startFeats(FEATS, () => save, keep);
saved.keep = () => { saves.changed(); feats.check(); };

title(); feats.check();
requestAnimationFrame(frame);
if (import.meta.env.DEV) void import('./qa.ts').then(m => m.expose({
  steer, view, save, start, title, shop, stages, pause, finish, get sim() { return sim; }, get mode() { return mode; }, set mode(m: string) { mode = m as Mode; },
  timing: () => ({ gaps: [...times], work: [...work] }), clearTiming: () => { times = []; work = []; },
}));
