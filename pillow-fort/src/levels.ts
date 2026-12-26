// The forts. Each piece is dropped from above in this order, onto whatever is under it, so nothing can overlap or float.
export type CatId = 'toby' | 'chego' | 'midna' | 'cassian';
export type DogId = 'winston' | 'umbreon' | 'buster';
export type Kind = 'box' | 'small' | 'tall' | 'pillow' | 'cushion' | 'book' | 'novel' | 'blanket' | 'throw' | 'bolster' | 'stool' | 'table' | 'crate' | 'plank' | 'atlas' | 'parcel' | 'duvet' | 'bed' | 'shelf' | 'vac' | DogId;
export type Size = { w?: number; h?: number; r?: number; density: number; mu: number; e?: number };
export const PIECES: Record<Kind, Size> = {
  box: { w: 46, h: 46, density: 0.3, mu: 0.6 }, small: { w: 30, h: 30, density: 0.35, mu: 0.6 }, tall: { w: 26, h: 62, density: 0.35, mu: 0.6 },
  pillow: { w: 62, h: 22, density: 0.3, mu: 0.9 }, cushion: { w: 34, h: 34, density: 0.3, mu: 0.9 },
  book: { w: 58, h: 12, density: 1.1, mu: 0.5 }, novel: { w: 14, h: 54, density: 1, mu: 0.5 },
  blanket: { w: 116, h: 9, density: 0.45, mu: 0.8 }, throw: { w: 84, h: 9, density: 0.45, mu: 0.8 }, bolster: { r: 16, density: 0.3, mu: 0.9, e: 0.1 },
  stool: { w: 84, h: 44, density: 0, mu: 0.7 }, table: { w: 150, h: 62, density: 0, mu: 0.6 },
  crate: { w: 46, h: 46, density: 3.5, mu: 0.7 }, plank: { w: 122, h: 11, density: 0.8, mu: 0.6 }, atlas: { w: 60, h: 26, density: 3.5, mu: 0.7 },
  parcel: { w: 46, h: 46, density: 3.5, mu: 0.7 }, duvet: { w: 46, h: 46, density: 3.5, mu: 0.9 },
  bed: { w: 124, h: 34, density: 0, mu: 0.5, e: 0.8 }, shelf: { w: 116, h: 10, density: 0, mu: 0.7 },
  vac: { w: 108, h: 20, density: 0, mu: 1.2 },
  winston: { w: 42, h: 42, density: 0.6, mu: 0.8 }, umbreon: { w: 40, h: 50, density: 0.6, mu: 0.8 }, buster: { w: 40, h: 50, density: 0.6, mu: 0.8 },
};
/** `least`: the weakest push that hurts, well above what a fort's own weight does. `hp`: how much it takes in all. `points`: for breaking it. Pushes in thousands. */
export type Stuff = { least: number; hp: number; points: number };
export const TOUGH: Record<Exclude<Kind, DogId>, Stuff> = {
  pillow: { least: 80, hp: 90, points: 20 }, cushion: { least: 80, hp: 80, points: 20 }, bolster: { least: 80, hp: 60, points: 20 },
  throw: { least: 90, hp: 130, points: 25 }, blanket: { least: 90, hp: 190, points: 25 },
  small: { least: 90, hp: 170, points: 30 }, tall: { least: 90, hp: 230, points: 30 }, box: { least: 90, hp: 300, points: 30 },
  novel: { least: 110, hp: 420, points: 40 }, book: { least: 110, hp: 600, points: 40 }, stool: { least: 200, hp: 1500, points: 100 }, table: { least: 200, hp: 2400, points: 120 },
  crate: { least: 200, hp: 950, points: 60 }, plank: { least: 150, hp: 700, points: 50 }, atlas: { least: 200, hp: 950, points: 60 },
  parcel: { least: 200, hp: 950, points: 60 }, duvet: { least: 200, hp: 950, points: 60 },
  bed: { least: 0, hp: Infinity, points: 0 }, shelf: { least: 0, hp: Infinity, points: 0 }, vac: { least: 0, hp: Infinity, points: 0 },
};
/** What a thing is made of. Each cat is good against one of the four. */
export type Matter = 'soft' | 'card' | 'paper' | 'hard';
export const MATTER: Record<Exclude<Kind, DogId>, Matter> = { pillow: 'soft', cushion: 'soft', bolster: 'soft', throw: 'soft', blanket: 'soft', small: 'card', tall: 'card', box: 'card', novel: 'paper', book: 'paper', atlas: 'paper', stool: 'hard', table: 'hard', crate: 'hard', plank: 'hard', parcel: 'card', duvet: 'soft', bed: 'soft', shelf: 'hard', vac: 'hard' };
/** What a dog may wear in later levels. Only this is ever hit, not the dog. */
export type Armor = 'pan' | 'vest' | 'news' | 'pad';
export const ARMOR: Record<Armor, Stuff & { matter: Matter; name: string }> = {
  pan: { least: 120, hp: 400, points: 60, matter: 'hard', name: 'saucepan' }, vest: { least: 120, hp: 400, points: 60, matter: 'card', name: 'cardboard box' },
  news: { least: 120, hp: 400, points: 60, matter: 'paper', name: 'newspaper' }, pad: { least: 120, hp: 400, points: 60, matter: 'soft', name: 'cushion' },
};
/** Heavy, tough things: one good knock from the right cat, about ten from any other, and nobody just pushes them aside. */
export const HEAVY: readonly string[] = ['crate', 'parcel', 'atlas', 'duvet'];
/** How much of a cat's own knock counts. `tough`: armour or a heavy thing. */
export const strength = (cat: CatId, m: Matter, tough = false) => CATS[cat].good === m ? 4 : tough ? 0.1 : m === 'hard' ? 0.2 : m === 'paper' ? 0.35 : m === 'card' ? 0.7 : 1;
export const isDog = (k: string): k is DogId => k === 'winston' || k === 'umbreon' || k === 'buster';
export const DOG_NAME = { winston: 'Winston', umbreon: 'Umbreon', buster: 'Buster' };
export type Cat = { id: CatId; name: string; trick: string; short: string; good: Matter; against: string };
export const CATS: Record<CatId, Cat> = {
  toby: { id: 'toby', name: 'Toby', trick: 'Belly flop', short: 'Tap in the air: he drops like a sack of potatoes.', good: 'hard', against: 'wood and pans' },
  chego: { id: 'chego', name: 'Chego', trick: 'Zoomies', short: 'Tap in the air: he shoots ahead, straight as a train.', good: 'card', against: 'cardboard and parcels' },
  midna: { id: 'midna', name: 'Midna', trick: 'Second thoughts', short: 'Tap in the air: she turns round. Good for getting behind things.', good: 'paper', against: 'books and newspaper' },
  cassian: { id: 'cassian', name: 'Cassian', trick: 'Full fluff', short: 'Tap any time, even inside a fort: he puffs up and shoves.', good: 'soft', against: 'pillows and duvets' },
};
export type Room = 'living' | 'kitchen' | 'bedroom' | 'attic' | 'hall';
export const ROOMS: { id: Room; name: string }[] = [{ id: 'living', name: 'Living room' }, { id: 'kitchen', name: 'Kitchen' }, { id: 'bedroom', name: 'Bedroom' }, { id: 'attic', name: 'Attic' }, { id: 'hall', name: 'Hallway' }];
/** Moving air between two places, pushing a cat in flight: [from x, to x, push right, push down]. */
export type Wind = [from: number, to: number, x: number, y: number];
/** The robot vacuum's round: its middle goes [from x, to x], and there and back takes this many steps of 1/120 s. */
export type Round = [from: number, to: number, steps: number];
export type Level = {
  /** Never changes: saves are kept under it. */ id: string; room: Room; name: string; cats: CatId[]; put: [kind: Kind, x: number, height?: number][];
  /** Armour, for the dogs in the order they are put. */ wear?: (Armor | null)[]; wind?: Wind; vac?: Round; /** Something new to say about this level. */ note?: string;
  /** Points for two and three stars, from `npm run stars`. */ stars: [number, number];
};
type More = { wear?: string; wind?: Wind; vac?: Round; note?: string };
/** `3*box@400` is a pile of three at x 400, `shelf@400^90` hangs at height 90. Everything else drops onto what is below it. */
export const level = (id: string, room: Room, name: string, cats: string, fort: string, stars: [number, number], more: More = {}): Level => ({
  id, room, name, stars, cats: cats.split(' ') as CatId[], wind: more.wind, vac: more.vac, note: more.note, wear: more.wear?.split(' ').map(a => a === '-' ? null : a as Armor),
  put: fort.split(' ').flatMap(t => { const [, n, kind, x, h] = /^(?:(\d)\*)?([a-z]+)@(\d+)(?:\^(\d+))?$/.exec(t)!; return Array.from({ length: Number(n ?? 1) }, (_, i): [Kind, number, number?] => [kind as Kind, Number(x) + (kind === 'book' ? [0, 4, -3, 2][i % 4] : 0), h ? Number(h) : undefined]); }),
});
export const LEVELS: Level[] = [
  level('one-dog-one-pillow', 'living', 'One dog, one pillow', 'toby toby toby', 'small@390 pillow@390 winston@450 box@512 cushion@512', [1300, 1550]),
  level('first-roof', 'living', 'The first roof', 'toby toby toby', 'tall@500 tall@580 winston@540 throw@540 pillow@540', [1280, 1570]),
  level('cardboard-street', 'living', 'Cardboard street', 'chego chego toby', '2*box@380 small@430 umbreon@475 2*box@525 pillow@525', [1550, 1610]),
  level('a-bolster-on-top', 'living', 'A bolster on top', 'toby chego toby', 'box@335 pillow@335 cushion@335 2*box@410 2*box@520 buster@465 blanket@465 cushion@430 cushion@500 bolster@465', [1380, 1670]),
  level('back-door', 'living', 'Back door', 'midna midna toby', '5*book@400 novel@440 winston@490', [1290, 1620]),
  level('two-houses', 'living', 'Two houses', 'cassian toby cassian', 'tall@340 tall@420 winston@380 throw@380 pillow@380 tall@520 tall@600 buster@560 throw@560', [2290, 2570]),
  level('who-goes-first', 'living', 'Who goes first?', 'toby chego midna', '6*book@385 umbreon@445 2*box@540 winston@590', [2280, 2560], { note: 'Tap a face to choose who goes next. The little sign shows what each cat is good against.' }),
  level('toy-crates', 'living', 'Toy crates', 'chego toby toby', '2*crate@390 winston@450 crate@510 cushion@510', [1370, 1620], { note: 'Crates are solid wood. That wants somebody heavy: Toby.' }),
  level('upstairs-downstairs', 'living', 'Upstairs, downstairs', 'toby midna chego', '5*book@385 tall@482 umbreon@440 blanket@440 tall@400 winston@440 tall@480 blanket@440', [2290, 2640]),
  level('whole-living-room', 'living', 'The whole living room', 'chego cassian toby midna', '3*box@325 5*book@385 umbreon@440 5*book@495 blanket@440 pillow@440 cushion@440 stool@575 novel@542 novel@608 buster@575 throw@575 2*book@575 winston@645', [3410, 3670]),
  level('saucepan', 'kitchen', 'The saucepan', 'chego toby midna', 'small@380 winston@440 pillow@510', [1110, 1360], { wear: 'pan', note: 'Winston has found a saucepan. A light touch will not do: knock it off him first.' }),
  level('morning-paper', 'kitchen', 'The morning paper', 'chego toby midna', '3*crate@394 buster@440 shelf@440^170', [1240, 1490], { wear: 'news', note: 'Heavy doors from here on: wood, parcels, big books, rolled duvets. Look at the door, then at the little signs on the cats.' }),
  level('queue-for-dinner', 'kitchen', 'Queue for dinner', 'cassian toby midna chego cassian midna toby', '2*duvet@334 winston@380 shelf@380^124 3*crate@514 umbreon@560 box@606 shelf@560^170', [2800, 3110], { wear: 'news -' }),
  level('hats-and-coats', 'kitchen', 'Hats and coats', 'cassian midna toby chego midna cassian toby', '2*crate@344 winston@390 box@436 shelf@390^124 umbreon@520 box@570 buster@620', [3430, 3740], { wear: 'news vest -' }),
  level('spice-shelf', 'kitchen', 'The spice shelf', 'cassian chego chego midna toby toby', 'shelf@465^60 2*duvet@419 winston@465 shelf@465^194', [1620, 2180], { wear: 'vest' }),
  level('dressed-for-lunch', 'kitchen', 'Dressed for lunch', 'chego midna chego cassian chego', '2*parcel@319 winston@365 box@411 shelf@365^124 box@489 umbreon@535 bolster@577', [2480, 2570], { wear: 'pad vest' }),
  level('pantry', 'kitchen', 'The pantry', 'chego cassian toby midna cassian', 'crate@354 umbreon@400 small@438 shelf@400^82 2*parcel@354 winston@400 shelf@400^216 pillow@400', [2680, 2740], { wear: 'pad -' }),
  level('well-padded', 'kitchen', 'Well padded', 'cassian toby chego midna chego cassian chego', '2*duvet@324 umbreon@370 small@408 shelf@370^124 3*parcel@484 buster@530 small@568 shelf@530^170', [2700, 3110], { wear: 'vest pad' }),
  level('on-kitchen-table', 'kitchen', 'On the kitchen table', 'midna cassian chego toby chego toby', 'table@450 2*parcel@404 umbreon@450 small@488 shelf@450^186 2*crate@584 winston@630 shelf@630^124', [2800, 2920], { wear: '- vest' }),
  level('royal-kitchen', 'kitchen', 'The royal kitchen', 'midna toby cassian chego chego cassian toby', '2*crate@329 umbreon@375 small@413 shelf@375^124 cushion@339 buster@385 3*parcel@504 winston@550 shelf@550^170', [3880, 4080], { wear: '- - pan' }),
  level('jump-on-bed', 'bedroom', 'Jump on the bed', 'chego cassian toby midna midna', 'bed@335 3*parcel@499 buster@545 shelf@545^170', [1930, 2240], { wear: 'pad', note: 'Cats bounce on a bed, and may still do their trick after it.' }),
  level('behind-headboard', 'bedroom', 'Behind the headboard', 'toby toby cassian chego toby midna', 'bed@345 3*parcel@439 umbreon@485 box@531 shelf@485^170 bolster@485', [1990, 2210], { wear: 'news' }),
  level('wardrobe', 'bedroom', 'The wardrobe', 'midna midna chego cassian midna chego', 'bed@340 2*atlas@478 buster@530 small@568 shelf@530^82 4*atlas@478 winston@530 shelf@530^228', [2610, 3050], { wear: '- vest' }),
  level('reading-corner', 'bedroom', 'The reading corner', 'toby cassian midna midna chego', 'bed@325 4*atlas@468 umbreon@520 box@566 shelf@520^136 pillow@520', [1550, 1740], { wear: 'pad' }),
  level('two-beds', 'bedroom', 'Two beds', 'midna toby cassian chego toby midna cassian', 'bed@325 3*parcel@424 winston@470 shelf@470^170 bed@560^0 umbreon@645', [2490, 2990], { wear: 'news pad' }),
  level('top-bunk', 'bedroom', 'The top bunk', 'chego midna toby cassian cassian midna', 'bed@380 shelf@485^110 2*duvet@439 umbreon@485 shelf@485^244', [1680, 2370], { wear: 'news' }),
  level('high-and-low', 'bedroom', 'High and low', 'toby chego cassian cassian chego chego', 'bed@350 duvet@509 buster@555 shelf@555^82 shelf@555^125 crate@509 winston@555 shelf@555^217', [2310, 2810]),
  level('blanket-cave', 'bedroom', 'Blanket cave', 'cassian midna toby', 'bed@330 3*duvet@429 umbreon@475 3*duvet@521 shelf@475^170 throw@475 cushion@455 cushion@495', [1370, 1680], { wear: 'pan' }),
  level('under-bunk', 'bedroom', 'Under the bunk', 'toby midna chego chego toby cassian', 'bed@330 2*parcel@509 umbreon@555 shelf@555^124 cushion@523 winston@575', [2510, 3010], { wear: 'news vest' }),
  level('sleepover', 'bedroom', 'The sleepover', 'midna cassian chego midna midna cassian', 'bed@325 4*atlas@423 winston@475 shelf@475^136 parcel@429 umbreon@475 shelf@475^228 5*atlas@578 buster@630 shelf@630^162', [3860, 4170]),
  level('a-draught', 'attic', 'A draught', 'toby chego midna toby chego', '3*parcel@379 winston@425 box@471 shelf@425^170', [1740, 1990], { wind: [180, 420, -900, 0], wear: 'pan', note: 'A window is open. The air pushes back, and the dots show it: throw harder, or let Chego go.' }),
  level('warm-air', 'attic', 'Warm air', 'chego cassian chego toby cassian', '2*parcel@454 winston@500 shelf@500^124 bolster@500', [1680, 2180], { wind: [240, 350, 0, -1700], wear: 'pan', note: 'Warm air rises here, and cats rise with it.' }),
  level('tail-wind', 'attic', 'Tail wind', 'midna cassian toby', '5*atlas@388 umbreon@440 small@478 shelf@440^162', [1550, 1800], { wind: [180, 460, 900, 0], wear: 'pad', note: 'Now it blows from behind. Midna turns round all the same.' }),
  level('trunk', 'attic', 'The trunk', 'midna toby midna cassian', '2*crate@444 winston@490 2*crate@536 shelf@490^124 plank@490 pillow@490', [1430, 1680], { wind: [200, 380, 700, -500], wear: 'pad' }),
  level('storm-coats', 'attic', 'Storm coats', 'chego midna chego chego midna toby', '2*parcel@339 winston@385 shelf@385^124 3*parcel@514 umbreon@560 shelf@560^170', [2610, 3170], { wind: [180, 520, -300, 0], wear: 'news news' }),
  level('tower', 'attic', 'The tower', 'chego cassian toby midna toby cassian midna', 'duvet@449 winston@495 small@533 shelf@495^82 2*atlas@443 umbreon@495 shelf@495^174 small@455 buster@495', [3360, 3580], { wind: [180, 340, 800, 0], wear: 'pan - vest' }),
  level('press-down', 'attic', 'Press down', 'toby chego chego midna cassian chego', 'table@430 2*crate@384 buster@430 small@468 shelf@430^186 2*parcel@569 winston@615 shelf@615^124', [2670, 3010], { wind: [200, 420, 0, 900], wear: 'vest pad' }),
  level('old-boxes', 'attic', 'Old boxes', 'chego cassian cassian midna toby toby midna', '2*parcel@354 winston@400 box@446 shelf@400^124 5*atlas@508 umbreon@560 shelf@560^162', [2860, 2950], { wind: [180, 300, 0, -900], wear: 'pad -' }),
  level('up-in-beams', 'attic', 'Up in the beams', 'toby chego chego midna chego midna toby', 'shelf@390^40 2*crate@344 winston@390 shelf@390^174 3*crate@484 umbreon@530 box@576 shelf@530^170', [2460, 3020], { wind: [180, 380, -450, 0], wear: 'vest -' }),
  level('fort-under-roof', 'attic', 'The fort under the roof', 'chego midna midna cassian midna cassian midna', '4*atlas@353 buster@405 shelf@405^136 2*atlas@353 winston@405 shelf@405^228 4*atlas@533 umbreon@585 small@623 shelf@585^136', [3950, 4670], { wind: [180, 300, 0, -1200], wear: '- - vest' }),
  level('round-and-round', 'hall', 'Round and round', 'toby cassian chego midna toby toby', 'vac@430 2*crate@399 umbreon@447', [1680, 2120], { vac: [430, 570, 960], wear: 'pad', note: 'The vacuum keeps its round, taped to the floor. When you let go matters now. It waits while you read.' }),
  level('under-coat-shelf', 'hall', 'Under the coat shelf', 'cassian midna chego', 'vac@385 umbreon@385 shelf@530^100', [1310, 1560], { vac: [385, 515, 1200], wear: 'vest', note: 'Out in the open, then under the shelf. Just wait: she always comes round again.' }),
  level('special-delivery', 'hall', 'Special delivery', 'toby midna midna toby chego', 'vac@425 2*parcel@394 buster@442', [1620, 2180], { vac: [425, 530, 840], wear: 'pan' }),
  level('long-way-round', 'hall', 'The long way round', 'cassian chego chego toby chego cassian', 'vac@335 buster@335 shelf@460^130 parcel@425 winston@478', [2680, 2930], { vac: [335, 615, 960], wear: 'vest pad' }),
  level('two-saucepans', 'hall', 'Two saucepans', 'midna midna toby chego toby chego toby', 'vac@360 umbreon@360 5*atlas@553 winston@605 small@643 shelf@605^162', [3050, 3300], { vac: [360, 440, 1200], wear: 'pan pan' }),
  level('three-will-do', 'hall', 'Three will do', 'cassian midna chego', 'vac@340 winston@340 4*atlas@578 umbreon@630 small@668 shelf@630^136', [2310, 2430], { vac: [340, 450, 840], wear: 'vest -' }),
  level('post-comes-twice', 'hall', 'The post comes twice', 'midna toby chego chego toby midna chego', 'vac@325 2*parcel@325 parcel@564 umbreon@610 shelf@610^82 shelf@430^150 buster@430', [2740, 3240], { vac: [325, 480, 960], wear: 'news vest' }),
  level('parcel-tower', 'hall', 'The parcel tower', 'chego toby cassian cassian midna cassian', 'vac@340 3*parcel@309 winston@357 shelf@600^55 2*atlas@548 umbreon@600 shelf@600^172', [2620, 3050], { vac: [340, 430, 840], wear: 'pan -' }),
  level('laundry-day', 'hall', 'Laundry day', 'midna cassian toby midna cassian toby', 'vac@335 2*duvet@304 buster@352 shelf@540^115 2*atlas@488 winston@540 shelf@540^207', [2680, 2990], { vac: [335, 575, 1200], wear: 'pan -' }),
  level('last-fort', 'hall', 'The last fort', 'toby midna midna chego cassian toby midna', 'vac@345 winston@345 2*atlas@568 umbreon@620 shelf@620^82 shelf@440^170 buster@440', [3430, 4120], { vac: [345, 475, 960], wear: 'pan - news', note: 'The last fort, and everybody came. Take your time.' }),
];
export const starsFor = (level: Level, total: number) => total >= level.stars[1] ? 3 : total >= level.stars[0] ? 2 : 1;
/** Stars a save has for a level. One that was won before points were kept counts as one star. */
export const starsIn = (save: { done: string[]; best: Record<string, number> }, l: Level) => !save.done.includes(l.id) ? 0 : save.best[l.id] ? starsFor(l, save.best[l.id]) : 1;
/** The first visit: three small rooms, one new thing in each. The last one is level 1 itself. */
export const LESSONS: Level[] = [level('learning-to-fly', 'living', 'Learning to fly', 'toby', 'winston@420', [0, 0]), level('learning-to-drop', 'living', 'Learning to drop', 'toby', '2*box@390 umbreon@450 2*box@510', [0, 0]), LEVELS[0]];

/** The order of the first version with 40 levels. Its saves know levels by number; this list turns those into ids, and must never change. */
export const FIRST_ORDER: readonly string[] = ['one-dog-one-pillow', 'first-roof', 'cardboard-street', 'a-bolster-on-top', 'back-door', 'two-houses', 'who-goes-first', 'toy-crates', 'upstairs-downstairs', 'whole-living-room', 'saucepan', 'spice-shelf', 'queue-for-dinner', 'morning-paper', 'pantry', 'dressed-for-lunch', 'well-padded', 'on-kitchen-table', 'hats-and-coats', 'royal-kitchen', 'jump-on-bed', 'behind-headboard', 'reading-corner', 'high-and-low', 'wardrobe', 'top-bunk', 'two-beds', 'blanket-cave', 'under-bunk', 'sleepover', 'a-draught', 'warm-air', 'tail-wind', 'trunk', 'old-boxes', 'storm-coats', 'press-down', 'tower', 'up-in-beams', 'fort-under-roof'];
