// The style guide page. Colours, buttons, lines and sounds are read from the games themselves, so they cannot drift.
import catnapCss from '../catnap-quilt/src/style.css?raw';
import pawsCss from '../paws-and-parapets/src/style.css?raw';
import thimbleCss from '../thimble-and-tome/src/style.css?raw';
import thriceCss from '../thrice-nice/src/style.css?raw';
import voidCss from '../pocket-void/src/style.css?raw';
import adsCss from '../as-advertised/src/style.css?raw';
import catnapsCss from '../catnaps-and-catacombs/src/style.css?raw';
import fetchCss from '../good-fetch/src/style.css?raw';
import pillowCss from '../pillow-fort/src/style.css?raw';
import couchCss from '../off-the-couch/src/style.css?raw';
import seatCss from '../window-seat/src/style.css?raw';
import stitchCss from '../stitch-in-nine/src/style.css?raw';
import { draw } from './draw.ts';

const esc = (s: string) => s.replace(/[&<>"]/g, c => `&#${c.charCodeAt(0)};`);
type Sample = [css: string, cls: string, label: string];
const GAMES: { name: string; css: string; page: string; samples: Sample[]; sound: string; hear: () => Promise<void> }[] = [
  { name: 'Catnap Quilt', css: catnapCss, page: 'var(--room)', samples: [['daily', '', 'Daily quilt'], ['wide', '', 'Album']],
    sound: 'Soft triangle-wave chirps: a rising two-note for a cat, a tick for a cross. Generated lullaby.', hear: async () => (await import('../catnap-quilt/src/sound.ts')).play('cat') },
  { name: 'Paws & Parapets', css: pawsCss, page: 'var(--paper)', samples: [['go', '', 'Start'], ['', '', 'Sell']],
    sound: 'Short arcade notes and puffs, with a meow when a hero is placed.', hear: async () => { const s = await import('../paws-and-parapets/src/sound.ts'); s.wake(); setTimeout(() => s.play('place'), 100); } },
  { name: 'Thimble & Tome', css: thimbleCss, page: 'var(--plum)', samples: [['main', '', 'Play'], ['soft', '', 'Later']],
    sound: 'Felt, wood and little bells on a pentatonic scale from G.', hear: async () => (await import('../thimble-and-tome/src/sound.ts')).play('merge', 3) },
  { name: 'Thrice Nice', css: thriceCss, page: '#f7d9c4', samples: [['btn', '', 'Play']],
    sound: 'Each look has its own voice: wave, key, scale and echo, set in its theme file.', hear: async () => { const s = await import('../thrice-nice/src/sound.ts'), t = await import('../thrice-nice/src/themes/index.ts'); s.setVoice(t.THEMES[0].sound); s.wake(); setTimeout(() => s.play('make'), 100); } },
  { name: 'Pocket Void', css: voidCss, page: 'var(--cream)', samples: [['big', '', 'Play']],
    sound: 'Bites in quick succession climb a scale; big things sound lower.', hear: async () => (await import('../pocket-void/src/sound.ts')).play('grow') },
  { name: 'As Advertised', css: adsCss, page: 'var(--teal)', samples: [['big', '', 'Play'], ['mid', '', 'Shop']],
    sound: 'Toy pops and rattles; each sound has a shortest gap so a crowd never roars.', hear: async () => { const s = await import('../as-advertised/src/sound.ts'); s.wake(); setTimeout(() => s.play('weapon'), 100); } },
  { name: 'Catnaps & Catacombs', css: catnapsCss, page: 'var(--night)', samples: [['go', '', 'Play'], ['', '', 'Later']],
    sound: 'Soft taps, spells and boops, with a purr.', hear: async () => { const s = await import('../catnaps-and-catacombs/src/sound.ts'); s.wake(); setTimeout(() => s.play('find'), 100); } },
  { name: 'Good Fetch', css: fetchCss, page: 'var(--night)', samples: [['go', '', 'Play'], ['', '', 'Postcards']],
    sound: 'Tunes played by the lights you hit, with soft throws and bumps.', hear: async () => { const s = await import('../good-fetch/src/sound.ts'); s.wake(); setTimeout(() => s.bulb(3), 100); } },
  { name: 'Pillow Fort', css: pillowCss, page: '#5c4a4a', samples: [['go', '', 'Back to the fort'], ['', '', 'Levels']],
    sound: 'A twang, soft thuds, and a rising tune when every dog has a biscuit.', hear: async () => { const s = await import('../pillow-fort/src/sound.ts'); s.wake(); setTimeout(() => s.wonSound(), 100); } },
  { name: 'Off the Couch', css: couchCss, page: 'var(--night, #3b4a63)', samples: [['go', '', 'Play'], ['', '', 'How to play']],
    sound: 'Paws, bumps and a dinner bell, with a purr.', hear: async () => { const s = await import('../off-the-couch/src/sound.ts'); s.wake(); setTimeout(() => s.play('dinner'), 100); } },
  { name: 'Window Seat', css: seatCss, page: 'var(--night, #3b4a63)', samples: [['go', '', 'Play'], ['', '', 'How to play']],
    sound: 'Soft landings, and a small chord when a line gets up.', hear: async () => { const s = await import('../window-seat/src/sound.ts'); s.wake(); setTimeout(() => s.play('lines'), 100); } },
  { name: 'A Stitch in Nine', css: stitchCss, page: 'var(--night, #3b4a63)', samples: [['go', '', 'Play'], ['', '', 'How to play']],
    sound: 'Tiny thread ticks, and a phrase when a picture is done.', hear: async () => { const s = await import('../stitch-in-nine/src/sound.ts'); s.wake(); setTimeout(() => s.play('done'), 100); } },
];
/** The named colours in a stylesheet's :root, then any other colour it uses most. */
function colours(css: string): [string, string][] {
  const named = [...css.slice(0, css.indexOf('}')).matchAll(/--([\w-]+):\s*(#[0-9a-f]{3,8})\b/gi)].map(m => [m[1], m[2]] as [string, string]);
  if (named.length) return named;
  const n = new Map<string, number>(); for (const [c] of css.matchAll(/#[0-9a-f]{6}\b/gi)) n.set(c.toLowerCase(), (n.get(c.toLowerCase()) ?? 0) + 1);
  return [...n].sort((a, b) => b[1] - a[1]).slice(0, 8).map(([c]) => ['', c]);
}
const swatches = (list: [string, string][]) => `<div class="swatches">${list.map(([n, c]) => `<span><i style="background:${c}"></i>${n}<br>${c}</span>`).join('')}</div>`;
const fontOf = (css: string) => css.match(/font(?:-family)?:[^;{}]*?((?:ui-rounded)[^;{}]*)/)?.[1] ?? '';

const inside = (svg: string, x: number, y: number, w: number) => svg.replace('<svg', `<svg x="${x}" y="${y}" width="${w}" height="${w}"`);
const pic = (body: string, dark = false) => `<svg viewBox="0 0 150 130" role="img"><rect width="150" height="130" rx="10" fill="${dark ? '#0f2b2b' : '#fffaf0'}"/>${body}</svg>`;
const floor = '<path d="M8 108H142" stroke="#8a5a3a" stroke-width="5" stroke-linecap="round"/>';
const bubble = (x: number, y: number) => `<g transform="translate(${x} ${y})"><path d="M4 0H56Q60 0 60 6V22Q60 28 54 28H24L14 38V28H6Q0 28 0 22V6Q0 0 4 0Z" fill="#fff" stroke="#2b2a33" stroke-width="2.5"/><text x="30" y="19" text-anchor="middle" font-size="13" font-weight="800" fill="#2b2a33">Mrrp!</text></g>`;

async function pairs() {
  const dog = (await draw({ t: 'dog', who: 1 })).replace(/<ellipse[^>]*opacity="\.18"\/>/, ''), shadowed = await draw({ t: 'dog', who: 1 });
  const cat = await draw({ t: 'catnap', i: 2, awake: true });
  const edge = '<filter id="edge"><feMorphology in="SourceAlpha" operator="dilate" radius="1.600"/><feFlood flood-color="#fbf3e2"/><feComposite in2="SourceAlpha" operator="in" result="x"/><feMorphology in="SourceAlpha" operator="dilate" radius="1.600" result="a"/><feFlood flood-color="#fbf3e2"/><feComposite in2="a" operator="in" result="o"/><feMerge><feMergeNode in="o"/><feMergeNode in="SourceGraphic"/></feMerge></filter>';
  const list: [string, string, string, string, string][] = [
    ['Nothing floats', pic(floor + inside(dog, 35, 4, 80)), 'Hovering, no shadow.', pic(floor + inside(shadowed, 30, 22, 90)), 'Feet on the floor, shadow under them.'],
    ['Dark on dark', pic(inside(shadowed, 30, 18, 90), true), 'Black dogs vanish.', pic(edge + `<g filter="url(#edge)">${inside(shadowed, 30, 18, 90)}</g>`, true), 'A thin cream edge.'],
    ['Faces stay clear', pic(inside(cat, 30, 24, 90) + bubble(45, 62)), 'A bubble over the face.', pic(inside(cat, 16, 34, 90) + bubble(80, 6)), 'Beside and above it.'],
    ['Room between taps', pic(inside(cat, 24, 30, 68) + inside(cat, 58, 30, 68)), 'Drawings that overlap get mis-tapped.', pic(inside(cat, 6, 30, 66) + inside(cat, 78, 30, 66)), 'A gap; the whole drawing is the tap area.'],
  ];
  return list.map(([title, bad, why, good, how]) => `<div class="box"><h3>${title}</h3><div class="pair"><figure>${bad}<figcaption><b>Don't.</b> ${why}</figcaption></figure><figure>${good}<figcaption><b>Do.</b> ${how}</figcaption></figure></div></div>`).join('');
}

async function voice() {
  const [paws, album, story, ads] = await Promise.all([import('../paws-and-parapets/src/data.ts'), import('../catnap-quilt/src/album-data.ts'), import('../thimble-and-tome/src/story.ts'), import('../as-advertised/src/data.ts')]);
  const lines: [string, string][] = [
    ...album.ALBUM.slice(0, 3).map(c => [`Catnap Quilt, album: ${c.name}`, c.words] as [string, string]),
    ['Catnap Quilt, villain', album.VILLAINS[0]],
    ['Paws, Toby', paws.HEROES.fighter.lines[0]], ['Paws, Chego', paws.HEROES.barbarian.lines[1]], ['Paws, Dust Bunny', paws.FOES.dust.story],
    ['Thimble, Juno', story.CHAPTERS[0].asks[3].line], ['Thimble, Marta', story.CHAPTERS[0].asks[4].thanks], ['As Advertised, boss card', ads.BOSSES.wobble.line],
  ];
  return `<table><tbody>${lines.map(([who, line]) => `<tr><th>${esc(who)}</th><td>${esc(line)}</td></tr>`).join('')}</tbody></table>`;
}

/** A real button, styled by the game's own stylesheet, kept apart from this page. */
function sample(holder: Element, css: string, page: string, samples: Sample[]) {
  const root = holder.attachShadow({ mode: 'open' });
  root.innerHTML = `<style>${css.replaceAll(':root', ':host')}\n.stage{background:${page};padding:14px;border-radius:14px;display:flex;flex-direction:column;gap:12px;position:static;height:auto;--paper2:#fbe9d8}.stage button{position:static;animation:none}.stage .btn{background:#d9466f;color:#fff}</style>
    <div class="stage">${samples.map(([cls, , label]) => `<button class="${cls}">${label}</button>`).join('')}</div>`;
}

const rows = (head: string[], body: string[][]) => `<div class="scroll"><table><thead><tr>${head.map(h => `<th>${h}</th>`).join('')}</tr></thead><tbody>${body.map(r => `<tr>${r.map(c => `<td>${c}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
const figure = (svg: string, words: string) => `<figure>${svg}<figcaption>${words}</figcaption></figure>`;

export async function guide(el: HTMLElement) {
  const themes = (await import('../thrice-nice/src/themes/index.ts')).THEMES;
  el.innerHTML = `<h2>Colours, type and buttons</h2><p>Read live from each game's stylesheet. Each game keeps its own room; only the cast travels.</p>
    <div class="grid">${GAMES.map((g, i) => `<div class="box"><h3>${g.name}</h3>${g.name === 'Thrice Nice' ? '<p><small>Each look has its own colours, below.</small></p>' : swatches(colours(g.css))}<p><small>Type: ${esc(fontOf(g.css))}</small></p><div data-sample="${i}"></div><p><small>${g.sound}</small></p><button data-hear="${i}">Hear it</button></div>`).join('')}
      ${themes.map(t => `<div class="box"><h3>Thrice Nice: ${t.name}</h3>${swatches([...Object.entries(t.css).filter(([, v]) => v.startsWith('#')), ...t.pieces.map(p => [p.name, p.color] as [string, string])])}</div>`).join('')}</div>
    <h2>Buttons and tap sizes</h2>${rows(['Rule', 'Value'], [
      ['Smallest tap target', '44 by 44 px. Main buttons 54 to 70 px tall.'], ['Corners', 'Rounded: 12 to 20 px. Round icon buttons for close and pause.'],
      ['Feel', 'A solid lip under the button (0 3px to 6px) in Paws, Pocket Void, Thimble, As Advertised, Catnaps & Catacombs and Good Fetch. Flat cloth panels in Catnap Quilt.'],
      ['Type', 'Rounded system type: ui-rounded, SF Pro Rounded, Nunito. Weight 800 to 900 for buttons. Georgia only for the Thimble title. Text 16 to 17 px.'],
      ['Every screen', 'An "All games" link on the main menu; safe-area padding for the iPhone notch and bottom bar; long windows open at the top.'],
    ])}
    <h2>How our characters are built</h2><div class="sheet" id="sheet"></div>
    ${rows(['Part', 'Cats and dogs', 'Others'], [
      ['Outline', 'Ink #2b2a33, 3 units in a 100 box, round joins and caps. Paws details 2.2 to 2.6.', 'Thimble: ink #432f3f, 2.2 in a 64 box. Thrice pieces: 6 in a 100 box, each in its own darker tone. 3D toys: no outline.'],
      ['Eyes', 'Asleep: one downward curve, 2.8 wide (cream on dark fur). Awake: coloured circle r 4.6 to 5.2 with a dark pupil.', 'Thimble: tall ink ovals with a white catchlight. Toys: white ball with ink pupil turned a little inward; angry brows for bosses.'],
      ['Face', 'Pink triangle nose #dd7280, soft pink cheeks #e98f98, tongue #f08a9b.', 'People: skin, one shade darker for neck and nose.'],
      ['Proportions', 'Sleeping: seen from above, head over a curled body and tail. Standing: head scaled 1.3, about half the height, small feet.', 'Busts in a 100 box. Enemies face the way they walk.'],
      ['Shadows', 'A flat ellipse under the feet, black at 16 to 20%. Stickers on the games page drop it.', 'Raised when the seat is raised. 3D: a warm sun plus soft sky light.'],
      ['Always', 'Left and right match; check the hair, legs when seated and anything at the neck. Drop small details that look odd.', 'Show one sheet of every pose, front and side, before building scenes.'],
    ])}
    <h2>Voice</h2><p>Warm, short, dry humour. Small household facts told with great seriousness. The joke is never on the player.</p><div id="voice" class="scroll"></div>
    <h2>Words</h2>${rows(['We say', 'We avoid'], [
      ['runs off, nods off, goes up in fluff', 'dies, kills, hurts, blood'], ['each real pet\'s own he or she, as the cast list has it', 'guessing a pet\'s he or she'], ['made for friends, free, no ads', 'buy now, hurry, last chance, do not miss'],
      ['try again, the tide went out, the clouds rolled in', 'you failed, game over in big letters'], ['our own names and generic fantasy words', 'names, creatures or rules from another game'], ['Umbreon, a plain black lab', 'anything from the game character of that name'],
    ])}
    <h2>A new game must include</h2><div class="box"><ul>
      <li>A link preview (1200 by 630), a home screen icon (512), a card on the games page and a line on clesiemo3.com.</li>
      <li>Its own name, characters, art, words, sounds and levels.</li><li>No ads, purchases, tracking, timers that gate play, streaks or nagging.</li>
      <li>Saves that open when old or damaged; shared codes that keep giving the same level.</li><li>"All games", "Report a problem" and "Check for updates"; 500 points of achievements.</li>
      <li>Checked on Android Chrome and iPhone Safari: tools/phone-check, page memory under 400 MB, then a friend's iPhone.</li><li>Music public domain first, and Jimmy listens before release.</li></ul></div>
    <h2>Do and don't</h2><div class="grid" id="pairs"></div>
    ${rows(["Don't", 'Do'], [
      ['Build art and extras first.', 'A plain version of the main action, tried by Jimmy, then art.'], ['Something in a doorway or on a path.', 'Measure the whole drawing against the path edge.'],
      ['Walk off through a wall.', 'Leave through a door or tunnel you can see.'], ['Snow or bubbles over text and buttons.', 'Effects go behind them.'], ['A road that stops at the picture edge.', 'Run it past the edge at every screen size.'],
      ['A tap area that does not match the drawing.', 'What you see is what counts.'], ['Trust passing tests.', 'Look: every level full, at 384x780 and 390x664.'], ['A pause menu that says old news.', 'Check every line at each step and after the ending.'],
    ])}`;
  GAMES.forEach((g, i) => sample(el.querySelector(`[data-sample="${i}"]`)!, g.css, g.page, g.samples));
  el.onclick = e => { const b = (e.target as Element).closest<HTMLElement>('[data-hear]'); if (b) void GAMES[+b.dataset.hear!].hear(); };
  el.querySelector('#sheet')!.innerHTML = (await Promise.all(([
    [{ t: 'catnap', i: 0 }, 'Asleep'], [{ t: 'catnap', i: 0, awake: true, tongue: true }, 'Awake'], [{ t: 'hero', id: 'wizard' }, 'Standing'], [{ t: 'dog', who: 0 }, 'Dog'],
    [{ t: 'foe', id: 'cucumber' }, 'Household foe'], [{ t: 'visitor', id: 'juno' }, 'Person'], [{ t: 'soldier' }, '3D toy'], [{ t: 'piece', name: 'mushroom' }, 'Painted piece'],
  ] as const).map(async ([art, words]) => figure(await draw(art), words)))).join('');
  el.querySelector('#voice')!.innerHTML = await voice();
  el.querySelector('#pairs')!.innerHTML = await pairs();
}
