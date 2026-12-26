// Screens, touch and the battle loop. The rules are in sim.ts, the drawing in draw.ts.
import { FOES, FOE_IDS, HEROES, HERO_IDS, LEVELS, SPELLS, starsOn } from './data.ts';
import type { FoeId, HeroId, SpellId } from './data.ts';
import { LETTER, MAPS, REGIONS, SPOT_INFO, waveText } from './maps.ts';
import type { GameMap } from './maps.ts';
import * as S from './sim.ts';
import type { Battle, HeroUnit } from './sim.ts';
import { dress, heroFace, heroPicture } from './art-heroes.ts';
import { foePicture } from './art-foes.ts';
import { ICON, keepArt, rebuild, pawArt, spotArt } from './art-world.ts';
import { PLAIN, REWARDS } from './rewards.ts';
import type { Slot } from './rewards.ts';
import { Stage, foesOf } from './draw.ts';
import type { Aim } from './draw.ts';
import { TIPS, facts, gains, jobOf } from './words.ts';
import { after, allDone, finished, HEIST, keep, levelOpen, levelTotal, opened, read, save, slotOf, starsAt, total } from './store.ts';
import { hush, play, wake } from './sound.ts';
import { forget } from './sprites.ts';
import { startReports } from '../../shared/reports.ts';
import { startUpdates } from '../../shared/updates.ts';
import { startSaves } from '../../shared/saves.ts';
import { paws } from '../../shared/merges.ts';
import { startFeats } from '../../shared/feats.ts';
import { EAGER, FEATS, STRIKE, TRIO } from './feats.ts';

const app = document.querySelector<HTMLElement>('#app')!, sheet = document.querySelector<HTMLDialogElement>('#sheet')!;
const $ = <T extends HTMLElement = HTMLElement>(q: string) => document.querySelector<T>(q)!;
const stars = (n: number) => `<span class="stars" role="img" aria-label="${n} of 3 stars">${[1, 2, 3].map(i => (i <= n ? ICON.star : ICON.nostar)).join('')}</span>`;
const coins = (n: number | string) => `<span class="coins">${ICON.biscuit}${n}</span>`;

// ---- Battle state ----
let g: Battle | null = null, stage: Stage | null = null, paused = false, acc = 0, then = 0, ended = 0;
let spot = -1, pick: HeroId | null = null, branch: 0 | 1 | null = null, moving = false, selling = false, spell: SpellId | null = null, at: { x: number; y: number } | null = null, info = '';
let leaks: Partial<Record<FoeId, number>> = {}, drawn = '', guard = 0, pressing = false, hint = '';
const heroHere = () => (g && spot >= 0 ? S.heroAt(g, spot) : undefined);
const available = (id: HeroId) => HEROES[id].from <= Math.max(opened(), g?.map.id ?? 1);
/** The two newest heroes stay out of the shop until the snow is in sight. */
const onOffer = () => HERO_IDS.filter(h => HEROES[h].from <= HEIST || Math.max(opened(), g?.map.id ?? 1) >= HEIST);
const idle = () => !!g && !g.foes.length && !g.queue.length;

// ---- Home ----
function thumb(m: GameMap) {
  const floor = ['#dcae7c', '#93c06c', '#474a7c', '#e6eff7', m.id === 19 ? '#5fb0c9' : m.id === 22 ? '#84bdb8' : '#f2dcaa', '#a99ad9'][m.region], way = ['#b8483f', '#e2c48e', '#b08a66', '#b7aca3', '#cda676', '#f6e8c8'][m.region];
  const d = S.pathsOf(m).map(p => 'M' + p.pts.filter((_, i) => i % 8 === 0 && !(m.hides === 'doors' && i * 4 > m.tunnel![0] && i * 4 < m.tunnel![1])).map(q => `${q.x.toFixed(0)} ${q.y.toFixed(0)}`).join('L')).join(''), end = S.pathsOf(m)[0].pts.at(-1)!;
  return `<svg viewBox="0 40 400 440" preserveAspectRatio="xMidYMax slice" aria-hidden="true"><rect y="0" width="400" height="520" fill="${floor}"/><path d="${d}" stroke="#2b2a33" stroke-width="50" fill="none" stroke-linejoin="round"/><path d="${d}" stroke="${way}" stroke-width="38" fill="none" stroke-linejoin="round"/><g transform="translate(${end.x - 70} ${end.y - 120}) scale(1.15)">${keepArt(save.wear.flag)}</g></svg>`;
}
const won = (id: number) => LEVELS.some((_, k) => starsAt(id, k) > 0);
/** One paw for each level, coloured in once it is won, with a dot for every star. */
const marks = (id: number) => `<span class="marks">${LEVELS.map((l, k) => { const n = starsAt(id, k); return `<span role="img" class="${n ? '' : 'none'}" aria-label="${l.name}: ${n ? `${n} of 3 stars` : levelOpen(id, k) ? 'not won yet' : 'locked'}">${n || levelOpen(id, k) ? pawArt(n ? l.color : '#fff') : ICON.lock}<i>${[1, 2, 3].map(i => `<u class="${i <= n ? 'on' : ''}"></u>`).join('')}</i></span>`; }).join('')}</span>`;
function treasures() {
  const sum = total(), look = (slot: Slot, id: number) => { if (slot === 'keep') { rebuild(id); const k = `<svg viewBox="-4 -8 128 128" aria-hidden="true">${keepArt(save.wear.flag)}</svg>`; rebuild(save.wear.keep); return k; } if (slot === 'flag') return `<svg viewBox="50 -6 50 40" aria-hidden="true">${keepArt(id)}</svg>`; if (slot === 'cushion') return `<svg viewBox="-4 6 88 62" aria-hidden="true">${spotArt('plain', 0, id)}</svg>`; dress(id); const p = heroPicture('ranger'); dress(save.wear.neck); return p; };
  open(`<button class="x" data-do="close" aria-label="Close">${ICON.close}</button><h2>Treasures</h2><p>You have <b>${sum}</b> stars. Winning on any level earns up to three for that map. These are just for looks.</p>
    ${(['flag', 'cushion', 'neck', 'keep'] as const).map(slot => `<div class="wear">${[{ slot, id: 0, at: 0, name: PLAIN[slot] }, ...REWARDS.filter(r => r.slot === slot)].map(r => { const has = sum >= r.at, on = save.wear[slot] === r.id; return `<button data-do="wear" data-id="${slot}:${r.id}" class="${on ? 'on' : ''}" ${has ? '' : 'disabled'} aria-pressed="${on}">${look(slot, r.id)}<small>${has ? r.name : `${r.at} stars`}</small></button>`; }).join('')}</div>`).join('')}`);
}
/** Regions the player opened or closed on the first screen. */
const unfolded = new Map<number, boolean>();
function home() {
  leave();
  const far = opened(), sum = total(), b = save.battle, upNext = !b && far > 1 && !allDone() ? MAPS[far - 1] : null, next = REWARDS.find(r => r.at > sum);
  app.className = 'home';
  app.innerHTML = `<a class="all" href="https://clesiemo3.com/games/"><span aria-hidden="true">‹</span> All games</a><header class="hero"><div class="cast" aria-hidden="true">${(['rogue', 'cleric', 'wizard', 'fighter', 'ranger', 'barbarian'] as const).map(h => `<i>${heroPicture(h, -1, Math.random() < 0.25)}</i>`).join('')}</div>
    <h1>Paws &amp; Parapets</h1><p>Guard the cardboard keep. Save the treats.</p></header>
    <nav class="row"><button data-do="book">Heroes</button><button data-do="how">How to play</button><button class="round" data-do="progress" aria-label="Your progress and sign-in">${ICON.cloud}</button><button class="round" data-do="sound" aria-label="${save.sound ? 'Turn sound off' : 'Turn sound on'}">${save.sound ? ICON.sound : ICON.mute}</button></nav>
    ${b ? `<button class="carry" data-do="resume"><b>Carry on</b><span>${MAPS[b.map - 1].name}${b.endless ? ', endless' : ''}, ${LEVELS[b.level ?? 1].name}, wave ${b.wave + 1}</span></button>` : ''}${upNext ? `<button class="carry" data-do="map" data-id="${upNext.id}"><b>Next map</b><span>${upNext.id}. ${upNext.name}</span></button>` : ''}
    <button class="tally" data-do="treasures"><span class="sum">${ICON.star}<b>${sum}</b> of ${MAPS.length * 3 * LEVELS.length}<em>${next ? `${next.name} at ${next.at}` : 'Everything earned!'}</em></span>
      <span class="ranks">${LEVELS.map((l, k) => `<span>${pawArt(l.color)}<b>${l.name}</b><small>${levelTotal(k)}/${MAPS.length * 3}</small></span>`).join('')}</span></button>${finished() ? '<p class="total">Endless mode is open on every map you have reached!</p>' : ''}
    ${REGIONS.map((r, i) => { // six regions is a lot to scroll past, so only the newest starts out open
      const maps = MAPS.filter(m => m.region === i), got = maps.reduce((n, m) => n + LEVELS.reduce((k, _, l) => k + starsAt(m.id, l), 0), 0), ahead = maps[0].id > far;
      return `<details class="region r${i}" data-region="${i}" ${(unfolded.get(i) ?? (maps[0].id <= far && far <= maps.at(-1)!.id)) ? 'open' : ''}><summary><h2>${r.name}</h2><span>${ahead ? `Maps ${maps[0].id} to ${maps.at(-1)!.id}` : `${ICON.star}${got}/${maps.length * 3 * LEVELS.length}`}</span></summary><p>${r.blurb}</p><div class="maps">${maps.map(m => {
      const shut = m.id > far;
      return `<button class="map${m.id === far && !won(m.id) ? ' next' : ''}" data-do="map" data-id="${m.id}" ${shut ? 'disabled' : ''} aria-label="${m.name}${shut ? ', locked' : ''}">${thumb(m)}<span class="tag"><b>${m.id}. ${m.name}</b>${shut ? `<em>${ICON.lock}</em>` : won(m.id) ? marks(m.id) : `<small>${m.idea}</small>`}</span></button>`;
    }).join('')}</div></details>`; }).join('')}
    <footer>Your progress is kept on this device. No ads, ever.</footer>`;
  saves.changed();
}

// a tap, not 'toggle': that also fires for the one drawn open, which would then stay open for good
document.addEventListener('click', e => { const d = (e.target as Element).closest?.('summary')?.parentElement as HTMLDetailsElement | null; if (d?.dataset.region) unfolded.set(Number(d.dataset.region), !d.open); }, true);

// ---- Windows ----
function open(html: string, kind = '') { sheet.className = kind; sheet.innerHTML = html; if (!sheet.open) sheet.showModal(); sheet.scrollTop = 0; }
const shut = () => { if (sheet.open) sheet.close(); };
/** What is special about a map, in one line each. */
const notes = (m: GameMap): [string, string][] => [
  ...(m.buried ? [['Snow', `Some cushions are buried. Digging one out costs ${S.DIG} biscuits.`]] : []), ...(m.zones?.some(z => z.kind === 'ice') ? [['Ice', 'Everyone on foot slides over it, much faster.']] : []), ...(m.opens ? [['Gates', `${m.opens.filter(n => n).sort((a, b) => a - b).map(n => `One opens at wave ${n + 1}`).join('. ')}.`]] : []),
  ...(m.hides === 'bridge' ? [['Bridge', 'Nobody can be hit while they pass underneath.']] : []), ...(m.tide ? [['Tide', 'Each wave takes the path that is not under water.']] : []), ...(m.wind ? [['Wind', 'Gusts blow to the right: faster that way, slower the other.']] : []), ...(m.beam ? [['Lighthouse', 'Whoever the light touches is seen, and takes 35% more damage.']] : []),
  ...(m.zones?.some(z => z.kind === 'sleepy') ? [['Pillows', 'Everyone on foot slows down on a soft patch.']] : []), ...(m.hides === 'doors' ? [['Doors', 'In one, and straight out of the other.']] : []),
] as [string, string][];
function brief(id: number) {
  if (!levelOpen(id, save.level)) while (!levelOpen(id, save.level)) save.level--;
  const m = MAPS[id - 1], lv = save.level, L = LEVELS[lv], old = won(id), news = old ? [] : HERO_IDS.filter(h => HEROES[h].from === id), foes = old ? [] : FOE_IDS.filter(f => FOES[f].from === id), best = save.endless[slotOf(id, lv)];
  const twist = [...new Set(Object.values(m.kinds ?? {}))].flatMap(k => k ?? []).filter(k => !MAPS.slice(0, id - 1).some(o => Object.values(o.kinds ?? {}).includes(k)));
  open(`<button class="x" data-do="close" aria-label="Close">${ICON.close}</button><h2>${m.name}</h2><p class="lead">${m.intro}</p>
    <div class="levels" role="radiogroup" aria-label="Level">${LEVELS.map((l, k) => { const ok = levelOpen(id, k), n = starsAt(id, k); return `<button role="radio" aria-checked="${k === lv}" class="${k === lv ? 'on' : ''}" style="--c:${l.color}" data-do="level" data-id="${id}:${k}" ${ok ? '' : 'disabled'} aria-label="${l.name}${ok ? '' : `, opens after ${LEVELS[k - 1].name}`}">${ok ? pawArt(l.color) : ICON.lock}<b>${l.name}</b><i>${[1, 2, 3].map(i => `<u class="${i <= n ? 'on' : ''}"></u>`).join('')}</i></button>`; }).join('')}</div>
    <p class="note level"><b>${L.blurb}</b> ${L.detail}${lv < 3 && !levelOpen(id, lv + 1) && lv > 0 ? ` Win to open ${LEVELS[lv + 1].name} here.` : ''}</p>
    ${news.map(h => `<div class="new"><i>${heroPicture(h)}</i><div><small>New hero</small><b>${jobOf(h)}</b><p>${HEROES[h].short}</p></div></div>`).join('')}
    ${foes.map(f => `<div class="new foe"><i>${foePicture(f)}</i><div><small>${FOES[f].boss ? 'A visitor' : 'New trouble'}</small><b>${FOES[f].name}</b><p>${FOES[f].trait}.</p></div></div>`).join('')}
    ${twist.map(k => `<p class="note"><b>${SPOT_INFO[k].name}</b> ${SPOT_INFO[k].text}</p>`).join('')}${notes(m).map(([a, b]) => `<p class="note"><b>${a}</b> ${b}</p>`).join('')}${m.sprinkler ? '<p class="note"><b>Sprinkler</b> Soaks and slows everyone on foot, on and off.</p>' : ''}${m.tunnel && id === 7 ? '<p class="note"><b>Tunnel</b> Nobody can be seen or hit in there.</p>' : ''}
    <div class="row end">${finished() ? `<button data-do="endless" data-id="${id}">Endless<small>${L.name}${best ? `, best ${best}` : ''}</small></button>` : ''}<button class="go" data-do="play" data-id="${id}">Play<small>${L.name}, ${m.waves.length} waves</small></button></div>`, news.length + foes.length + twist.length + notes(m).length > 3 ? 'many' : '');
}
/** Signing in leaves the page, so this is only on the first screen. */
function progress() {
  open(`<button class="x" data-do="close" aria-label="Close">${ICON.close}</button><h2>Your progress</h2><div id="saves"><p>Your progress is saved on this device only.</p></div><div id="feats"></div><div id="report"></div><div id="version"></div>`); saves.panel($('#saves')); feats.panel($('#feats')); trouble();
}
/** "Report a problem" and the version, in the window that is open. */
function trouble(back?: () => void) { reports.panel($('#report'), shut, back); updates.panel($('#version')); }
function how() {
  open(`<button class="x" data-do="close" aria-label="Close">${ICON.close}</button><h2>How to play</h2>
    <ul class="how"><li><i>${heroPicture('wizard')}</i><p>Tap a cushion, pick a cat and tap <b>Place</b>. The path lights up where that cat can hit.</p></li><li><i>${foePicture('cucumber')}</i><p>Enemies follow the path to your keep. You have <b>nine lives</b>. Nobody gets hurt: they run off, or fall asleep.</p></li>
    <li><i>${ICON.biscuit}</i><p>Beaten enemies drop biscuits. Spend them on more cats and on levels. After level 3, choose one of <b>two specialties</b>.</p></li><li><i>${ICON.storm}</i><p><b>Yarn Drop</b> and <b>Big Yawn</b> are free, and come back after a while.</p></li><li><i>${ICON.play}</i><p>Pause any time and keep building. Starting a wave early earns extra biscuits.</p></li></ul>
    <div class="row end"><button class="go" data-do="close">Got it</button></div>`);
}
function book(tab: 'heroes' | 'foes' = 'heroes') {
  leave(); app.className = 'book';
  const far = opened(), known = (f: FoeId) => FOES[f].from <= far;
  app.innerHTML = `<header class="bar"><button class="round" data-do="back" aria-label="Back">${ICON.back}</button><h1>${tab === 'heroes' ? 'The heroes' : 'The troublemakers'}</h1></header>
    <nav class="tabs"><button data-do="book" class="${tab === 'heroes' ? 'on' : ''}">Heroes</button><button data-do="foes" class="${tab === 'foes' ? 'on' : ''}">Troublemakers</button></nav>
    <div class="cards">${tab === 'heroes' ? HERO_IDS.map(h => `<button class="card" data-do="hero" data-id="${h}">${heroPicture(h)}<b>${HEROES[h].cat}</b><small>${HEROES[h].from > far ? `${HEROES[h].job}, joins on map ${HEROES[h].from}` : HEROES[h].job}</small></button>`).join('')
      : FOE_IDS.map(f => `<button class="card foe${known(f) ? '' : ' dark'}" data-do="foe" data-id="${f}" ${known(f) ? '' : 'disabled'}>${foePicture(f)}<b>${known(f) ? FOES[f].name : '???'}</b><small>${known(f) ? FOES[f].trait : `Map ${FOES[f].from}`}</small></button>`).join('')}</div>`;
}
function heroPage(id: HeroId) {
  const h = HEROES[id], rows = [...new Set([...h.levels, ...h.specs.map(s => s.stats)].flatMap(s => facts(id, s).map(f => f[0])))];
  const col = [...h.levels, ...h.specs.map(s => s.stats)].map(s => new Map(facts(id, s)));
  open(`<button class="x" data-do="close" aria-label="Close">${ICON.close}</button><div class="who"><i>${heroPicture(id)}</i><div><h2>${h.cat}</h2><b style="color:${h.color}">${h.job}, ${h.cost} biscuits</b><p>${h.short}</p></div></div><p>${h.story}</p><p class="quote">“${h.lines[0]}”</p>
    <table><tr><th></th><th>1</th><th>2</th><th>3</th></tr>${rows.filter(r => h.levels.some((_, i) => col[i].has(r))).map(r => `<tr><th>${r}</th>${[0, 1, 2].map(i => `<td>${col[i].get(r) ?? ''}</td>`).join('')}</tr>`).join('')}</table>
    <h3>Then choose one</h3>${h.specs.map((s, i) => `<div class="spec s${i}"><i>${heroPicture(id, i)}</i><div><b>${s.name}</b><p>${s.blurb}</p><small>${facts(id, s.stats).map(([k, v]) => `${k} ${v}`).join(' · ')}</small></div></div>`).join('')}
    <p class="fine">${h.kind === 'claw' ? (h.pierce ? 'Claw damage that ignores armour.' : 'Claw damage: armour stops part of each hit.') : 'Magic damage: cones shrug it off.'} ${h.air ? 'Can reach pigeons.' : 'Cannot reach pigeons.'} Any hit may roll a natural 20, for triple damage.</p>`);
}
function foePage(f: FoeId) {
  const e = FOES[f];
  open(`<button class="x" data-do="close" aria-label="Close">${ICON.close}</button><div class="who"><i>${foePicture(f)}</i><div><h2>${e.name}</h2><b>${e.trait}</b></div></div><p>${e.story}</p><p class="note">${TIPS[f]}</p>
    <table><tr><th>Toughness</th><td>${e.hp}</td></tr><tr><th>Speed</th><td>${e.speed}</td></tr>${e.armour ? `<tr><th>Armour</th><td>${e.armour} off each claw hit</td></tr>` : ''}${e.ward ? `<tr><th>Magic</th><td>${Math.round(e.ward * 100)}% bounces off</td></tr>` : ''}<tr><th>Biscuits</th><td>${e.coins}</td></tr></table>`);
}
function menu() {
  if (!g) return;
  open(`<h2>${g.map.name}</h2><p class="lead">${LEVELS[g.level].name}${g.endless ? ', endless' : ''}. ${g.wave ? `Wave ${g.wave}${g.endless ? '' : ` of ${g.map.waves.length}`}.` : ''}</p><div class="stack"><button class="go" data-do="close">Keep playing</button><button data-do="sound2">${save.sound ? 'Sound is on' : 'Sound is off'}</button><button data-do="again">Start this map over</button><button data-do="back">Leave<small>Your place is kept from the start of this wave</small></button></div><div id="report"></div><div id="version"></div>`);
  trouble(menu);
}
/** Achievements that depend on how a battle was won. */
function special() {
  if (!g || g.endless) return; const { id } = g.map, n = g.notes;
  if (id >= 5 && n.most <= TRIO) feats.earn('trio'); if (id >= 8 && g.level > 0 && !n.magic) feats.earn('claws'); if (id >= 9 && g.level > 0 && !n.casts) feats.earn('hands');
  if (n.early >= EAGER) feats.earn('eager'); if (g.lives === 1) feats.earn('crumb');
}
function result(isWin: boolean) {
  if (!g) return;
  const m = g.map, n = starsOn(g.lives, g.level), lives = LEVELS[g.level].lives, slot = slotOf(m.id, g.level), before = total(), closed = g.level > 0 && g.level < 3 && !levelOpen(m.id, g.level + 1), best = [...g.heroes].sort((a, b) => b.beaten - a.beaten)[0], worst = (Object.entries(leaks) as [FoeId, number][]).sort((a, b) => b[1] - a[1])[0], first = isWin && !finished() && m.id === HEIST, last = isWin && !allDone() && m.id === MAPS.length;
  if (isWin) { save.stars[slot] = Math.max(save.stars[slot] ?? 0, n); save.battle = null; keep(); special(); }
  const got = REWARDS.filter(r => r.at > before && r.at <= total()), extra = (closed && isWin ? `<button class="open" data-do="play" data-id="${m.id}:${g.level + 1}">${pawArt(LEVELS[g.level + 1].color)}<span><b>${LEVELS[g.level + 1].name} is open here</b><small>Tap to try it</small></span></button>` : '') + got.map(r => `<button class="open" data-do="treasures">${ICON.star}<span><b>${r.name}!</b><small>New in Treasures</small></span></button>`).join('');
  const mvp = best?.beaten ? `<div class="new"><i>${heroPicture(best.cls, best.branch)}</i><div><small>Hero of the day</small><b>${HEROES[best.cls].cat}</b><p>Sent ${best.beaten} home. “${HEROES[best.cls].lines[1]}”</p></div></div>` : '';
  if (isWin) open(`<div class="big">${stars(n)}</div><h2>${first ? 'The treats are safe!' : last ? 'Sweet dreams!' : 'Treats saved!'}</h2><p class="lead">${first ? 'All three dogs went home with a ball, a belly rub and one treat each. Endless mode is now open. And the keep? It folds flat, so it is going on holiday: there is snow on the next map.' : last ? 'The Big Bath went down its own plughole. The dogs hate baths too, so there is peace, signed with four kinds of paw. It lasts until dinner. You have won every map!' : g.lives >= lives ? 'Not one treat went missing.' : `${g.lives} of ${lives} lives left.${n < 3 ? ` Keep ${LEVELS[g.level].stars[0]} for three stars.` : ''}`}</p><p class="played">${pawArt(LEVELS[g.level].color)}${LEVELS[g.level].name}</p>${extra}${extra ? '' : mvp}
    <div class="row end"><button data-do="again">Again</button>${m.id < MAPS.length ? `<button class="go" data-do="map" data-id="${m.id + 1}">Next map</button>` : '<button class="go" data-do="back">Maps</button>'}</div>${m.id < MAPS.length ? '<button class="link" data-do="back">All maps</button>' : ''}`, 'won');
  else open(`<div class="keepdown"><svg viewBox="-4 -8 128 128" aria-hidden="true">${keepArt(save.wear.flag)}</svg></div><h2>${g.endless ? `You reached wave ${g.wave}` : 'The treats are gone!'}</h2><p class="lead">${g.endless ? `Best on this map: wave ${save.endless[slot] ?? g.wave}.` : 'Well, most of them. The cats would like a word with you.'}</p>${worst ? `<div class="new foe"><i>${foePicture(worst[0])}</i><div><small>Got in most</small><b>${FOES[worst[0]].name}</b><p>${TIPS[worst[0]]}</p></div></div>` : mvp}
    <div class="row end"><button data-do="again">Start over</button>${save.battle ? `<button class="go" data-do="rewind">Retry wave ${save.battle.wave + 1}</button>` : ''}</div><button class="link" data-do="map" data-id="${m.id}">Choose another level</button><button class="link" data-do="back">All maps</button>`, 'lost');
}

// ---- Battle screen ----
function leave() { shut(); if (stage) stage.close(); stage = null; g = null; forget(); }
function begin(b: Battle) {
  reports.note(`map ${b.map.id}, level ${b.level}, seed ${b.seed}${b.endless ? ', endless' : ''}, wave ${b.wave}`);
  leave(); g = b; paused = false; acc = 0; ended = 0; leaks = {}; drawn = ''; clearPick();
  app.className = `game r${b.map.region}`;
  app.innerHTML = `<header id="top"><button class="round" data-do="menu" aria-label="Menu">${ICON.menu}</button><span class="chip" id="lives" aria-label="Lives">${ICON.heart}<b></b></span><span class="chip" id="coins" aria-label="Biscuits">${ICON.biscuit}<b></b></span><span class="chip" id="wave" aria-label="${LEVELS[b.level].name}">${pawArt(LEVELS[b.level].color)}<b></b></span><button class="round" id="speed" data-do="speed" aria-label="Speed"></button><button class="round" id="pause" data-do="pause"></button></header>
    <div id="stage"><canvas aria-label="The battle"></canvas><div id="boss" hidden><b></b><i><u></u></i></div><div id="banner" hidden></div><div id="hint" hidden></div></div><section id="panel"></section>`;
  stage = new Stage($<HTMLCanvasElement>('#stage canvas'), b.map); void fit(); listen($<HTMLCanvasElement>('#stage canvas')); hud(); paint();
  if (b.map.id === 1 && save.taught < 4 && !b.wave) hint = 'spot'; else hint = '';
  if (location.hash !== '#play') history.pushState(null, '', '#play');
}
const fit = () => (g && stage ? stage.fit(foesOf(g.map, g.endless, g.level), HERO_IDS.filter(available), save.wear.flag, save.wear.cushion) : undefined);
function clearPick() { spot = -1; pick = null; branch = null; moving = selling = false; spell = null; at = null; info = ''; }
/** Remembers the last quiet moment, so leaving or losing never costs more than one wave. */
function remember() { if (g && !g.over && idle() && (g.wave || g.heroes.length)) { save.battle = S.pack(g); keep(); } }
function banner(html: string, ms = 1900) { const b = $('#banner'); if (!b) return; b.innerHTML = html; b.hidden = false; b.classList.remove('in'); void b.offsetWidth; b.classList.add('in'); clearTimeout(Number(b.dataset.t)); b.dataset.t = String(setTimeout(() => { b.hidden = true; }, ms)); }
function start() {
  if (!g) return; remember(); const bonus = S.earlyBonus(g);
  if (!S.startWave(g)) return; reports.note(`wave ${JSON.stringify(S.pack(g))}`); play('wave'); clearPick(); if (hint === 'wave') hint = 'more';
  const opens = g.map.opens?.some(n => n && n === g!.wave - 1);
  const boss = g.queue.find(q => FOES[q.foe].boss);
  banner(boss ? `<b>${[...new Set(g.queue.filter(q => FOES[q.foe].boss).map(q => FOES[q.foe].name))].join(', ').replace(/, (?=[^,]*$)/, ' and ')}!</b><span>${FOES[boss.foe].trait}</span>` : `<b>Wave ${g.wave}</b>${opens ? '<span>Another gate is open!</span>' : ''}${bonus ? `<span>+${bonus} for being early</span>` : ''}`, boss ? 3000 : 1400);
}
const groups = (text: string) => { const m = new Map<FoeId, number>(); for (const p of text.split(/[ +]/)) if (p) m.set(LETTER[p[0]], (m.get(LETTER[p[0]]) ?? 0) + Number(p.slice(1))); return [...m]; };

/** The panel under the map. It never covers the map, and is only rebuilt when something in it changes. */
function paint(force = false) {
  if (!g || (pressing && !force)) return;
  const h = heroHere(), cash = (n: number) => (n <= g!.coins ? 1 : 0), next = waveText(g.map, g.wave, g.endless, g.level);
  const sig = [spot, pick, branch, moving, selling, spell, info, h?.id, h?.level, h ? S.refund(g, h) : 0, h && cash(S.upgradePrice(h)), spot >= 0 && S.buried(g, spot) ? 'snow' + cash(S.DIG) : '', pick && cash(S.price(g, pick)), spot >= 0 && !h ? HERO_IDS.map(c => cash(S.price(g!, c)) + ':' + S.price(g!, c)).join() : '', g.wave, S.canStart(g), idle(), g.over, hint].join('|');
  if (sig === drawn) return;
  const kind = spell ? 'aim' : moving ? 'move' : h ? `hero${h.id}` : spot >= 0 ? 'shop' : 'idle', panel = $('#panel'); if (panel.dataset.kind !== kind) guard = performance.now() + 260; // a second tap meant for the old buttons must not buy anything
  panel.dataset.kind = kind; drawn = sig;
  const close = `<button class="round" data-do="done" aria-label="Close">${ICON.close}</button>`;
  if (spell) panel.innerHTML = `<div class="head"><i>${ICON[spell]}</i><p><b>${SPELLS[spell].name}</b>${SPELLS[spell].blurb}</p>${close}</div>`;
  else if (moving && h) panel.innerHTML = `<div class="head"><i>${heroFace(h.cls)}</i><p><b>Move ${HEROES[h.cls].cat}</b>Tap a free cushion. Moving costs nothing.</p>${close}</div>`;
  else if (h) panel.innerHTML = heroPanel(h, close);
  else if (spot >= 0 && S.buried(g, spot)) { const k = S.spotKind(g.map, spot); panel.innerHTML = `<div class="head"><i>${ICON.dig}</i><p><b>Something soft is under here</b>${k === 'plain' ? 'A cushion, by the look of it.' : `${SPOT_INFO[k].name}. ${SPOT_INFO[k].text}`}</p>${close}</div><p class="info">Dig it out, and a cat can sit here for the rest of this battle.</p><div class="acts"><button class="go start" data-do="dig" ${cash(S.DIG) ? '' : 'disabled'}>Dig it out<small>${coins(S.DIG)}</small></button></div>`; }
  else if (spot >= 0) {
    const kindOf = S.spotKind(g.map, spot), p = pick && HEROES[pick], cost = pick ? S.price(g, pick) : 0;
    panel.innerHTML = `<div class="head">${p ? `<p><b>${p.cat}, ${p.job}</b>${S.lowReach(g, pick!, spot) ? '<span class="far">Low reach here: barely touches the path.</span>' : p.short}</p><button class="go" data-do="place" ${cash(cost) ? '' : 'disabled'}>Place<small>${coins(cost)}</small></button>` : `<p><b>${SPOT_INFO[kindOf].name}</b>${kindOf === 'plain' ? 'Who sits here? Tap a cat to see its reach.' : SPOT_INFO[kindOf].text}</p>`}${close}</div>
      <div class="shop${onOffer().length > 10 ? ' six' : ''}">${onOffer().map(id => (available(id) ? `<button data-do="pick" data-id="${id}" class="${pick === id ? 'on' : ''}${cash(S.price(g!, id)) ? '' : ' poor'}${S.lowReach(g!, id, spot) ? ' low' : ''}" aria-label="${jobOf(id)}, ${S.price(g!, id)} biscuits${S.lowReach(g!, id, spot) ? ', low reach here' : ''}">${heroFace(id)}<b>${S.price(g!, id)}</b>${S.lowReach(g!, id, spot) ? '<small>Low reach</small>' : ''}</button>` : `<button disabled aria-label="${HEROES[id].job}, joins on map ${HEROES[id].from}"><em>${ICON.lock}</em><b>Map ${HEROES[id].from}</b></button>`)).join('')}</div>`;
  } else {
    const can = S.canStart(g), last = g.wave >= S.totalWaves(g);
    panel.innerHTML = `<div class="coming"><span>${last ? 'Last wave!' : `Wave ${g.wave + 1}`}</span>${groups(next).map(([f, n]) => `<button data-do="who" data-id="${f}" aria-label="${n} ${FOES[f].name}">${foePicture(f)}<b>${FOES[f].boss ? '!' : '×' + n}</b></button>`).join('')}</div>
      <p class="info">${info ? `<b>${FOES[info as FoeId].name}:</b> ${FOES[info as FoeId].trait}.` : last ? 'Hold on, they are nearly all gone.' : idle() ? 'Build while it is quiet. Tap a cat to level it up.' : 'Tap a cushion or a cat to build.'}</p>
      <div class="acts">${(['storm', 'yawn'] as const).map(k => `<button class="spell" data-do="spell" data-id="${k}" aria-label="${SPELLS[k].name}">${ICON[k]}<small>${SPELLS[k].name}</small><span class="wait" id="w-${k}"></span></button>`).join('')}
      <button class="go start${hint === 'wave' ? ' pulse' : ''}" data-do="start" ${can ? '' : 'disabled'}>${last ? 'Final wave' : can ? (idle() ? `Start wave ${g.wave + 1}` : 'Next wave early') : 'Here they come'}<small id="bonus"></small></button></div>`;
  }
}
function heroPanel(h: HeroUnit, close: string) {
  const info = HEROES[h.cls], st = S.stats(h), cost = S.upgradePrice(h), ok = cost <= g!.coins, title = h.level > 3 ? info.specs[h.branch === 1 ? 1 : 0].name : `${info.job}, level ${h.level}`;
  const top = `<div class="head"><i>${heroFace(h.cls)}</i><p><b>${info.cat}, ${title}</b>${facts(h.cls, st).slice(0, 4).map(([k, v]) => `${k} ${v}`).join(' · ')}</p>${close}</div>`;
  const side = `<button data-do="move">Move</button><button data-do="sell" class="${selling ? 'sure' : ''}">${selling ? 'Tap again' : 'Sell'}<small>${coins('+' + S.refund(g!, h))}</small></button>`;
  if (h.level === 3) return `<div class="head"><i>${heroFace(h.cls)}</i><p><b>${info.cat} is ready to specialise</b>${ok ? 'Choose one. It is for good.' : 'Not enough biscuits yet.'}</p>${close}</div><div class="specs">${info.specs.map((s, i) => `<button data-do="spec" data-id="${i}" class="s${i}${branch === i ? ' on' : ''}" ${ok ? '' : 'disabled'} aria-label="${s.name}, ${cost} biscuits. ${s.blurb}"><b>${s.name}${coins(cost)}</b><span>${branch === i && ok ? 'Tap again to choose' : s.blurb}</span></button>`).join('')}</div><div class="acts slim">${side}</div>`;
  if (h.level < 3) return top + `<p class="info">Next: ${gains(h.cls, st, info.levels[h.level])}</p><div class="acts"><button class="go start" data-do="up" ${ok ? '' : 'disabled'}>Level ${h.level + 1}<small>${coins(cost)}</small></button>${side}</div>`;
  return top + `<p class="info">Fully trained. Sent ${h.beaten} home so far.</p><div class="acts">${side}</div>`;
}
/** Small numbers that change all the time. */
function hud() {
  if (!g) return;
  const put = (q: string, v: string) => { const e = document.querySelector(q); if (e && e.textContent !== v) e.textContent = v; };
  put('#lives b', String(g.lives)); put('#coins b', String(g.coins)); put('#wave b', g.endless ? `Wave ${g.wave}` : `${g.wave}/${g.map.waves.length}`);
  const sp = $('#speed'), pa = $('#pause'); if (sp.textContent !== `×${save.speed}`) sp.textContent = `×${save.speed}`;
  if (pa.dataset.on !== String(paused)) { pa.dataset.on = String(paused); pa.innerHTML = paused ? ICON.play : ICON.pause; pa.setAttribute('aria-label', paused ? 'Play' : 'Pause'); $('#stage').classList.toggle('paused', paused); }
  for (const k of ['storm', 'yawn'] as const) { const w = document.getElementById(`w-${k}`); if (w) { const left = g.spells[k]; w.style.height = `${left / SPELLS[k].wait * 100}%`; put(`#w-${k}`, left > 0 ? String(Math.ceil(left)) : ''); w.parentElement!.classList.toggle('cold', left > 0); } }
  const bonus = S.earlyBonus(g); put('#bonus', bonus && !idle() ? `+${bonus} biscuits` : bonus ? `+${bonus} if you go now` : '');
  const boss = g.foes.filter(f => f.foe.boss).sort((a, b) => b.s - a.s)[0], bb = $('#boss'); bb.hidden = !boss || !$('#banner').hidden; if (boss) { put('#boss b', boss.foe.name); ($('#boss u')).style.width = `${Math.max(0, boss.hp / boss.max * 100)}%`; }
}
const HINTS: Record<string, string> = { spot: 'Tap the cushion with the arrow', pick: 'Pick Midna the Wizard, then tap Place', wave: 'Now start the first wave', more: 'Biscuits! Tap another cushion and add Toby', up: 'Tap a cat on the map to level it up' };
function guide() {
  if (!g) return;
  if (hint === 'spot' && spot >= 0) hint = 'pick'; if (hint === 'pick' && spot < 0) hint = g.heroes.length ? 'wave' : 'spot';
  if (hint === 'wave' && g.wave) hint = 'more'; if (hint === 'more' && g.heroes.length > 1) hint = 'up'; if (hint === 'up' && (g.heroes.some(h => h.level > 1) || g.wave > 3)) { hint = ''; save.taught = 4; keep(); }
  const el = $('#hint'), late = hint === 'more' && g.coins < 70 || hint === 'up' && g.coins < 70, text = hint && !late && spot < 0 || hint === 'pick' ? HINTS[hint] : ''; if (el.textContent !== text) el.textContent = text; el.hidden = !text || !$('#banner').hidden;
}

// ---- Touch on the map ----
function listen(canvas: HTMLCanvasElement) {
  let finger = -1;
  canvas.addEventListener('pointerdown', e => {
    if (!g || !stage || finger !== -1 && e.pointerId !== finger) return; finger = e.pointerId; wake(); try { canvas.setPointerCapture(e.pointerId); } catch { /* fine without */ }
    if (spell === 'storm') at = stage.toMap(e.clientX, e.clientY); e.preventDefault();
  });
  canvas.addEventListener('pointermove', e => { if (e.pointerId === finger && spell === 'storm' && stage) at = stage.toMap(e.clientX, e.clientY); });
  const cancel = (e: PointerEvent) => { if (e.pointerId === finger) { finger = -1; at = null; } };
  canvas.addEventListener('pointercancel', cancel);
  canvas.addEventListener('pointerup', e => {
    if (e.pointerId !== finger || !g || !stage) return; finger = -1; const box = canvas.getBoundingClientRect(), p = stage.toMap(e.clientX, e.clientY);
    if (spell === 'storm') { // letting go outside the map changes nothing
      if (e.clientY > box.bottom || e.clientY < box.top) { at = null; return; }
      if (S.cast(g, 'storm', p.x, p.y)) play('burst'); clearPick(); paint(); return;
    }
    if (g.over) return;
    const s = stage.spotAt(g, p.x, p.y), h = heroHere();
    if (moving && h) { if (s >= 0 && S.move(g, h, s)) { play('place'); clearPick(); remember(); } else if (s === spot || s < 0) moving = false; else play('no'); paint(); return; }
    if (s === spot && s >= 0) return;
    const had = pick; clearPick(); if (s >= 0) { spot = s; if (!S.heroAt(g, s) && had) pick = had; play('tap'); } paint();
  });
}

// ---- Buttons ----
function act(what: string, id: string) {
  const b = g; reports.note(`${what} ${id}${spot >= 0 ? ` at ${spot}` : ''}${b ? `, ${b.coins} coins, ${b.t.toFixed(1)} s` : ''}`);
  switch (what) {
    case 'close': shut(); return; case 'how': how(); return; case 'progress': progress(); return; case 'book': if (app.className !== 'book') history.pushState(null, '', '#heroes'); book(); return; case 'foes': book('foes'); return;
    case 'hero': heroPage(id as HeroId); return; case 'foe': foePage(id as FoeId); return; case 'map': if (g) home(); brief(Number(id)); return;
    case 'sound': case 'sound2': save.sound = !save.sound; keep(); if (save.sound) { wake(); setTimeout(() => play('place'), 60); } if (what === 'sound') home(); else menu(); return;
    case 'play': case 'endless': shut(); save.battle = null; keep(); { const [map, lv] = id.split(':').map(Number); if (lv >= 0) save.level = lv; keep(); begin(S.newBattle(map, 1 + Math.floor(Math.random() * 1e6), what === 'endless', save.level)); } return;
    case 'level': { const [map, lv] = id.split(':').map(Number); if (levelOpen(map, lv)) { save.level = lv; keep(); play('tap'); brief(map); } return; }
    case 'treasures': if (g) home(); treasures(); return;
    case 'wear': { const [slot, n] = id.split(':'); save.wear[slot as Slot] = Number(n); wear(); keep(); play('place'); const y = sheet.scrollTop; home(); treasures(); sheet.scrollTop = y; return; }
    case 'resume': case 'rewind': { const was = S.unpack(save.battle); if (was) begin(was); else { save.battle = null; keep(); home(); } return; }
    case 'back': shut(); if (location.hash) history.back(); else home(); return;
  }
  if (!b) return;
  if (['place', 'up', 'spec', 'sell', 'start', 'spell', 'dig'].includes(what) && performance.now() < guard) return;
  const h = heroHere();
  switch (what) {
    case 'menu': menu(); break; case 'again': shut(); save.battle = null; keep(); begin(S.newBattle(b.map.id, 1 + Math.floor(Math.random() * 1e6), b.endless, b.level)); return;
    case 'speed': save.speed = save.speed % 3 + 1; keep(); play('tap'); break; case 'pause': paused = !paused; play('tap'); if (paused) banner('<b>Paused</b><span>You can still build</span>', 1500); break;
    case 'done': if (moving) moving = false; else clearPick(); play('tap'); break;
    case 'start': start(); break; case 'who': info = info === id ? '' : id; play('tap'); break;
    case 'dig': if (S.dig(b, spot)) { play('dig'); hear(); remember(); } else play('no'); break;
    case 'pick': pick = id as HeroId; play('tap'); break;
    case 'place': if (pick) { const n = S.place(b, spot, pick); if (n) { play('place'); stage?.sparkle(n.x, n.y); stage?.say(n, HEROES[n.cls].lines[0]); clearPick(); remember(); } else play('no'); } break;
    case 'up': if (h && S.upgrade(b, h)) { play('upgrade'); stage?.sparkle(h.cls === 'fighter' ? h.px : h.x, h.cls === 'fighter' ? h.py : h.y); selling = false; guard = performance.now() + 300; remember(); } else play('no'); break;
    case 'spec': if (h && S.upgradePrice(h) <= b.coins) { const k = Number(id) as 0 | 1; if (branch !== k) { branch = k; play('tap'); guard = performance.now() + 250; } else if (S.upgrade(b, h, k)) { play('special'); stage?.sparkle(h.x, h.y); stage?.say(h, `Call me ${HEROES[h.cls].specs[k].name}.`); branch = null; remember(); } else play('no'); } break;
    case 'move': moving = true; selling = false; play('tap'); break;
    case 'sell': if (h) { if (selling) { S.sell(b, h); play('sell'); clearPick(); remember(); } else { selling = true; guard = performance.now() + 250; play('tap'); } } break;
    case 'spell': if (b.spells[id as SpellId] > 0) play('no'); else if (id === 'yawn') { if (!b.foes.length) play('no'); else if (S.cast(b, 'yawn')) play('yawn'); } else { clearPick(); spell = 'storm'; play('tap'); } break;
  }
  paint(true); hud();
}
document.addEventListener('click', e => { const b = (e.target as Element).closest?.<HTMLElement>('[data-do]'); if (!b || (b as HTMLButtonElement).disabled) { if (e.target === sheet && !g?.over) shut(); return; } wake(); pressing = false; act(b.dataset.do!, b.dataset.id ?? ''); });
document.addEventListener('pointerdown', e => { wake(); pressing = !!(e.target as Element).closest?.('#panel'); });
for (const k of ['pointerup', 'pointercancel']) document.addEventListener(k, () => setTimeout(() => { pressing = false; }, 0));
sheet.addEventListener('cancel', e => { if (g?.over) e.preventDefault(); });
addEventListener('popstate', () => { shut(); if (location.hash === '#play' || location.hash === '#heroes') return; home(); });
document.addEventListener('visibilitychange', () => { if (document.hidden) { if (g && !idle()) paused = true; remember(); hush(); } });
addEventListener('keydown', e => { if (!g || sheet.open) return; if (e.key === ' ') { e.preventDefault(); act('pause', ''); } if (e.key === 'Escape') act('done', ''); });
let sizing = 0; addEventListener('resize', () => { clearTimeout(sizing); sizing = window.setTimeout(() => void fit(), 150); });
document.addEventListener('contextmenu', e => { if (g) e.preventDefault(); });
document.addEventListener('dblclick', e => { if (g) e.preventDefault(); });
for (const k of ['gesturestart', 'touchmove']) document.addEventListener(k, e => { if (g && !sheet.open) e.preventDefault(); }, { passive: false });

// ---- The loop ----
const SOUND: Partial<Record<S.Event['k'], string>> = { burst: 'burst', zap: 'zap', push: 'push', spin: 'spin', leak: 'leak', bark: 'bark', nap: 'nap', clear: 'clear', life: 'upgrade', lull: 'nap', call: 'bark', zoom: 'zoom', cold: 'cold', ink: 'splash', splash: 'splash', foam: 'nap', ring: 'ring', squawk: 'squawk', guard: 'crit', bake: 'coin' };
function hear() {
  if (!g || !stage) return;
  for (const e of g.events) {
    stage.show(e);
    if (e.k === 'hit' && e.crit) play('crit'); else if (e.k === 'attack') play(e.h.cls === 'ranger' ? 'arrow' : HEROES[e.h.cls].kind === 'magic' ? 'magic' : 'claw'); else if (e.k === 'beat') play('coin'); else if (SOUND[e.k]) play(SOUND[e.k]!);
    if (e.k === 'leak' || e.k === 'won' || e.k === 'lost') reports.note(`${e.k}${e.k === 'leak' ? ' ' + e.e.foe.id : ''}, ${g.lives} lives, ${g.t.toFixed(1)} s`);
    if (e.k === 'leak') { leaks[e.e.foe.id] = (leaks[e.e.foe.id] ?? 0) + e.lives; const l = $('#lives'); l.classList.remove('bump'); void l.offsetWidth; l.classList.add('bump'); }
    if (e.k === 'clear' && !g.over) { banner(`<b>Path clear</b><span>+${e.coins} biscuits</span>`); if (g.endless) { const k = slotOf(g.map.id, g.level); save.endless[k] = Math.max(save.endless[k] ?? 0, g.wave); keep(); } remember(); }
    if (e.k === 'full') feats.earn('door'); if (e.k === 'cast' && e.spell === 'storm' && e.n >= STRIKE) feats.earn('strike'); if (e.k === 'beat' && e.e.foe.boss && e.e.s < g.paths[e.e.way].len / 2) feats.earn('walkies');
    if (e.k === 'won' || e.k === 'lost') { ended = performance.now(); play(e.k); clearPick(); }
  }
  g.events.length = 0;
}
function tick(now: number) {
  requestAnimationFrame(tick);
  const dt = Math.min(0.1, (now - then) / 1000); then = now; if (!g || !stage || !stage.ready) return;
  const live = !paused && !sheet.open && !reports.open && !g.over;
  if (live) { acc += dt * save.speed; while (acc >= S.DT) { acc -= S.DT; S.step(g); if (g.events.length) hear(); if (g.over) break; } }
  const h = heroHere(); stage.clock(g.t);
  const aim: Aim | null = spell ? { spot: -1, spell: at ?? undefined } : spot >= 0 ? { spot, cls: !h && pick ? pick : undefined, hero: h, branch: branch ?? undefined, moving } : hint === 'spot' ? { spot: -1, hint: 1 } : null;
  stage.frame(g, dt, aim, live); hud(); guide(); paint();
  if (ended && now - ended > 1100) { ended = 0; result(g.over === 'won'); }
}
const wear = () => { dress(save.wear.neck); rebuild(save.wear.keep); };
const updates = startUpdates(import.meta.env.VITE_BUILD, () => (g && !g.over && !idle() ? (save.battle ? ' Updating goes back to the start of this wave.' : ' Updating ends this battle.') : ''));
const reports = startReports({ game: 'paws-and-parapets', version: import.meta.env.VITE_BUILD, read: () => JSON.stringify(save), apply: text => { Object.assign(save, read(text)); keep(); wear(); home(); } });
// Optional sign-in. Before the address is tidied, because coming back from Google uses it too.
const saves = startSaves({
  game: 'paws-and-parapets', merge: paws, own: ['sound', 'speed', 'level', 'wear'],
  started: s => !!s.battle || Object.keys(s.stars ?? {}).length > 0,
  read: () => JSON.stringify(save),
  busy: () => !!g || (sheet.open && !$('#saves')),
  apply: text => { const here = sheet.open; Object.assign(save, read(text)); keep(); wear(); if (app.className === 'home') { home(); if (here) progress(); } },
});
const feats = startFeats(FEATS, () => save, keep);
after.keep = () => { saves.changed(); feats.check(); };
if (location.hash) history.replaceState(null, '', location.pathname + location.search);
wear(); home(); feats.check(); requestAnimationFrame(tick);

if (import.meta.env.DEV) (window as unknown as { qa: unknown }).qa = {
  go: (id: number, endless = false, level = 1) => { shut(); begin(S.newBattle(id, 7, endless, level)); }, brief, progress, home, treasures, state: () => (g ? { map: g.map.id, level: g.level, wave: g.wave, lives: g.lives, coins: g.coins, foes: g.foes.length, heroes: g.heroes.map(h => [h.cls, h.spot, h.level, h.branch]), over: g.over, spot, pick, spell, moving, paused, hint } : null),
  battle: () => g, sim: S, coins: (n = 9999) => { if (g) g.coins = n; }, win: () => { if (g) { g.over = 'won'; result(true); } }, lose: () => { if (g) { g.over = 'lost'; result(false); } },
  unlock: (n = 27) => { for (let i = 1; i <= n; i++) save.stars[i] = 1 + i % 3; save.taught = 4; keep(); if (!g) home(); }, put: (list: [HeroId, number, number, (0 | 1)?][], left = 500) => { if (!g) return; g.coins = 1e6; for (const [c, s, l, b] of list) { const h = S.place(g, s, c); if (h) while (h.level < l) S.upgrade(g, h, b ?? 0); } g.coins = left; },
  wave: (n: number) => { if (g) { g.wave = n; start(); } }, skip: (sec: number) => { if (g) for (let i = 0; i < sec * 60 && !g.over; i++) { S.step(g); if (i < sec * 60 - 30) g.events.length = 0; } }, screen: (x: number, y: number) => { const r = $('#stage canvas').getBoundingClientRect(); return { x: r.left + stage!.ox + x * stage!.s, y: r.top + stage!.oy + y * stage!.s }; }, save,
};
