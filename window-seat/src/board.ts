// Draws the window. What stands still is drawn once; cats are kept by id, so their small movements go on while others come and go.
import { BESIDE, BOOKS, CELLS, LINES, PLANT, SIZE, WALL, ahead, squares, type Cat, type Did, type Game, type Piece, shut } from './logic.ts';
import { BIRD, PLANT_ART, U, arrow, bookArt, bowl, glow, walls, curtain, face, longCat, night, outside, skyDefs, onFur, sun, warmed, type Mood } from './art.ts';
export const VIEW = { x: -14, y: -26, w: 508, h: 520 };
const at = (i: number) => `translate(${i % SIZE * U} ${Math.floor(i / SIZE) * U})`, still = matchMedia('(prefers-reduced-motion: reduce)');
const LAYERS = ['sky', 'air', 'panes', 'suns', 'walls', 'cats', 'things', 'sparks', 'cloth', 'marks', 'ends', 'band', 'fx'] as const;
export class Board {
  svg: SVGSVGElement; layer = {} as Record<(typeof LAYERS)[number], SVGGElement>; panes: SVGElement[]; cats = new Map<number, { el: SVGGElement; cat: Cat; awake: number }>(); arrows = ''; hour = 0; suns = ''; lay: number[] = []; timer = 0; next = 0; g: Game; morning: number;
  /** `morning`: the hour outside in a window with a goal. */
  constructor(host: HTMLElement, g: Game, morning = 3) {
    this.g = g; this.morning = morning;
    host.innerHTML = `<svg id="board" viewBox="${VIEW.x} ${VIEW.y} ${VIEW.w} ${VIEW.h}" role="img" aria-label="The window, 8 by 8 squares"><rect x="-14" y="-14" width="508" height="508" rx="16" fill="#8a5a3c"/><rect x="-8" y="-8" width="496" height="496" rx="10" fill="#b98056"/><clipPath id="glass"><rect width="480" height="480" rx="8"/></clipPath>${LAYERS.map(l => `<g data-l="${l}"${l === 'air' || l === 'sky' ? ' clip-path="url(#glass)"' : ''}></g>`).join('')}</svg>`;
    this.svg = host.querySelector('svg')!; for (const l of LAYERS) this.layer[l] = this.svg.querySelector(`[data-l=${l}]`)!;
    this.layer.panes.innerHTML = Array.from({ length: CELLS }, (_, i) => `<rect class="pane" x="${i % SIZE * U + 1}" y="${Math.floor(i / SIZE) * U + 1}" width="58" height="58" rx="9"/>`).join(''); this.panes = [...this.layer.panes.children] as SVGElement[]; this.layer.walls.innerHTML = walls(g.grid.flatMap((v, i) => (v === WALL ? [i] : [])));
    this.show(g); this.timer = window.setInterval(() => this.idle(), 900);
  }
  close() { clearInterval(this.timer); }
  /** Puts everything where the game says. */
  show(g: Game, hour = g.goal ? this.morning : g.hour) {
    this.g = g;
    if (hour !== this.hour) { const id = `sky${hour}`, was = this.layer.sky.querySelector(':scope > g:last-child'), now = document.createElementNS('http://www.w3.org/2000/svg', 'g'); now.innerHTML = `<defs>${skyDefs(hour, id)}</defs>${outside(hour, id)}`; if (was) now.setAttribute('class', 'dawn'); this.layer.sky.append(now); if (was) setTimeout(() => was.remove(), 1300); this.hour = hour; }
    const suns = g.sun.join() + night(hour), old = this.lay; if (suns !== this.suns) { this.suns = suns; this.lay = [...g.sun]; const then = g.walk.length ? ahead(g) : [];
      this.layer.suns.innerHTML = then.map(i => `<g transform="${at(i)}">${glow}</g>`).join('') + g.sun.map((i, n) => { const w = g.walk[n], from = w ? i - w[0] - w[1] * SIZE : i; return `<g transform="${at(i)}"><g${w && old.includes(from) ? ` class="drift" style="--x:${-w[0] * U}px;--y:${-w[1] * U}px"` : ''}>${sun(night(hour))}</g></g>`; }).join('');
      this.arrows = then.map((to, n) => { const i = g.sun[n]; return to === i ? '' : `<g transform="${at(i)}">${arrow([to % SIZE - i % SIZE, Math.floor(to / SIZE) - Math.floor(i / SIZE)])}</g>`; }).join(''); }
    this.layer.marks.innerHTML = (g.goal?.what === 'wake' ? [...g.cats].filter(([id]) => id <= g.goal!.n).map(([, c]) => `<g transform="${at(squares(c, c.x, c.y)[c.cells.length > 1 ? 1 : 0])}">${c.cells.length > 1 ? bowl : `<g transform="translate(9 25) scale(.7)">${bowl}</g>`}</g>`).join('') : '') + (g.sun.length ? this.arrows : '');
    for (const [id, c] of this.cats) if (!g.cats.has(id)) { c.el.remove(); this.cats.delete(id); }
    for (const [id, cat] of g.cats) if (!this.cats.has(id)) { const el = document.createElementNS('http://www.w3.org/2000/svg', 'g'); el.setAttribute('transform', `translate(${cat.x * U} ${cat.y * U})`); el.innerHTML = `<g class="cat">${longCat(cat.kind, cat.cells, cat.naps > 1 ? 'deep' : cat.way === 'static' ? 'static' : '', 'shut')}</g>`; this.layer.cats.append(el); this.cats.set(id, { el, cat, awake: 0 }); }
    this.layer.things.innerHTML = g.grid.map((v, i) => (v < 0 && v !== WALL ? `<g transform="${at(i)}">${v === PLANT ? PLANT_ART : bookArt(v === BOOKS ? 2 : 1)}</g>` : '')).join('');
    this.layer.sparks.innerHTML = g.sun.filter(i => g.grid[i]).map(i => `<g transform="${at(i)}"${[...g.cats.values()].some(c => squares(c, c.x, c.y)[0] === i) ? ' class="soft"' : ''}>${onFur}</g>`).join('');
    const cloth = g.curtain < 0 ? '' : `${g.curtain}`; if (this.layer.cloth.dataset.c !== cloth) { this.layer.cloth.dataset.c = cloth; this.layer.cloth.innerHTML = g.curtain < 0 ? '' : `<g class="cloth">${curtain(g.curtain)}</g>`; }
    this.near();
  }
  /** Marks rows and columns that need one or two more squares: a gold end on the frame at both sides, and the free squares themselves. */
  near() {
    const g = this.g, want = new Set<number>(); let ends = '';
    LINES.forEach((l, n) => { if (shut(g, n)) return; const free = l.filter(i => !g.grid[i]); if (!free.length || free.length > 2) return; free.forEach(i => want.add(i)); const k = n % SIZE * U + 14; for (const e of [-12, 482]) ends += n < SIZE ? `<rect class="end" x="${e}" y="${k}" width="10" height="32" rx="5"/>` : `<rect class="end" x="${k}" y="${e}" width="32" height="10" rx="5"/>`; });
    this.layer.ends.innerHTML = ends; this.panes.forEach((el, i) => el.classList.toggle('want', want.has(i)));
  }
  /** Whole rows and columns, end to end. */
  band(lines: number[][], cls = 'band') { this.layer.band.innerHTML = lines.map(l => { const a = l[0], b = l[SIZE - 1]; return `<rect class="${cls}" x="${a % SIZE * U + 1}" y="${Math.floor(a / SIZE) * U + 1}" width="${(b % SIZE - a % SIZE) * U + 58}" height="${(Math.floor(b / SIZE) - Math.floor(a / SIZE)) * U + 58}" rx="12"/>`; }).join(''); }
  /** The lesson's own marks: the line it is about, and the squares to fill. */
  teach(line: number[], aim: number[]) { this.band(line.length ? [line] : [], 'band teach'); this.panes.forEach((el, i) => el.classList.toggle('here', aim.includes(i))); }
  /** Where the cat in the hand would lie, which lines that fills, and which squares Triscuit avoids. */
  aim(p: Piece | null, spot: { x: number; y: number } | null) {
    const g = this.g, on = new Set(p && spot ? squares(p, spot.x, spot.y) : []), full = p && spot ? LINES.filter((l, n) => !shut(g, n) && l.every(i => g.grid[i] || on.has(i)) && l.some(i => g.grid[i] !== WALL)) : [], lit = new Set(full.flat()), shy = p?.way === 'static';
    this.band(full); this.panes.forEach((el, i) => el.setAttribute('class', 'pane' + (el.classList.contains('want') ? ' want' : '') + (el.classList.contains('here') ? ' here' : '') + (on.has(i) ? ' on' : '') + (lit.has(i) ? ' lit' : '') + (shy && !g.grid[i] && BESIDE[i].some(j => g.grid[j] > 0) ? ' shy' : '')));
    for (const [, c] of this.cats) c.el.classList.toggle('going', squares(c.cat, c.cat.x, c.cat.y).some(i => lit.has(i))); return lit.size > 0;
  }
  mood(id: number, mood: Mood, ms = 0) { const c = this.cats.get(id); if (!c) return; const old = c.el.querySelector('.face'); if (!old) return; const [x, y] = c.cat.cells[0]; const t = document.createElementNS('http://www.w3.org/2000/svg', 'g'); t.innerHTML = face(c.cat.kind, mood).replace('<svg', `<svg class="face" x="${x * U + 3}" y="${y * U + 2}" width="54" height="54"`); old.replaceWith(t.firstElementChild!); if (ms) { clearTimeout(c.awake); c.awake = window.setTimeout(() => this.mood(id, 'shut'), ms); } }
  poke(id: number, cls: string, ms: number) { const el = this.cats.get(id)?.el.querySelector('.cat'); if (!el || still.matches) return; el.classList.add(cls); setTimeout(() => el.classList.remove(cls), ms); }
  /** Small signs of life: a tail, one open eye, a bird going by. */
  idle() {
    if (document.hidden || still.matches || document.querySelector('dialog[open]')) return; const ids = [...this.cats.keys()], id = ids[Math.floor(Math.random() * ids.length)];
    if (id && Math.random() < 0.7) { if (Math.random() < 0.7) this.poke(id, 'flick', 900); else this.mood(id, 'head', 700); }
    if (--this.next < 0) { this.next = 14 + Math.floor(Math.random() * 16); if (night(this.hour)) return; const b = document.createElementNS('http://www.w3.org/2000/svg', 'g'); b.setAttribute('class', 'bird'); b.innerHTML = `<g transform="translate(0 ${60 + Math.random() * 260}) scale(1.500)">${BIRD}</g>`; this.layer.air.append(b); setTimeout(() => b.remove(), 7000); }
  }
  /** After a move: cats get up one after another, lines shine, patches glow. `before`: where they lay. */
  react(did: Did, before: Map<number, Cat>, text: string) {
    const fx = document.createElementNS('http://www.w3.org/2000/svg', 'g'), mid = did.lines.flat(), cx = mid.reduce((a, i) => a + i % SIZE, 0) / (mid.length || 1) * U + 30, cy = mid.reduce((a, i) => a + Math.floor(i / SIZE), 0) / (mid.length || 1) * U + 30, big = did.lines.length;
    const paws = big < 2 ? '' : Array.from({ length: big * 6 }, (_, i) => { const a = i / (big * 6) * 6.283, r = 90 + i % 3 * 45; return `<g transform="translate(${Math.round(cx)} ${Math.round(cy)})"><g class="burst" style="--x:${Math.round(Math.cos(a) * r)}px;--y:${Math.round(Math.sin(a) * r)}px"><path d="M0 9Q-13 0 -7 -7Q-2 -10 0 -4Q2 -10 7 -7Q13 0 0 9Z" fill="${['#ff8fa8', '#ffd23f', '#fffbe6'][i % 3]}" stroke="#2b2a33" stroke-width="2"/></g></g>`; }).join('');
    fx.innerHTML = did.lines.map(l => { const a = l[0], b = l[SIZE - 1]; return `<rect class="shine" x="${a % SIZE * U}" y="${Math.floor(a / SIZE) * U}" width="${(b % SIZE - a % SIZE) * U + U}" height="${(Math.floor(b / SIZE) - Math.floor(a / SIZE)) * U + U}" rx="14" fill="#fff3b8"/>`; }).join('') + did.gone.map((id, n) => { const c = before.get(id)!; return `<g transform="translate(${c.x * U} ${c.y * U})"><g class="leave" style="animation-delay:${n * 60}ms">${longCat(c.kind, c.cells, c.way === 'static' ? 'static' : '', n % 3 ? 'head' : 'blep')}</g></g>`; }).join('')
      + did.warmed.map(i => `<g transform="${at(i)}"><g class="warm">${warmed}</g></g>`).join('') + paws + (text ? `<text class="shout" x="240" y="${Math.max(70, Math.min(420, cy))}" text-anchor="middle">${text}</text>` : '');
    this.layer.fx.append(fx); setTimeout(() => fx.remove(), 1500 + did.gone.length * 60);
    for (const id of did.stirred) { this.poke(id, 'turn', 700); this.mood(id, 'head', 1500); const c = this.cats.get(id); if (c && c.cat.way === 'deep') { const z = c.el.querySelector('.cat'); if (z) z.innerHTML = longCat(c.cat.kind, c.cat.cells, '', 'head'); } }
    if (big > 2) for (const id of this.cats.keys()) { this.mood(id, 'blep', 1600); this.poke(id, 'turn', 700); }
  }
}
