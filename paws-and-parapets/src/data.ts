// Every hero, troublemaker and ability, with its numbers. No drawing here.
export type HeroId = 'fighter' | 'wizard' | 'ranger' | 'rogue' | 'cleric' | 'barbarian' | 'druid' | 'bard' | 'conjurer' | 'monk';
export type Stats = {
  dmg: number; rate: number; range: number;          // rate = seconds between attacks
  splash?: number; chain?: number; shots?: number;   // hits an area, jumps between, or fires several
  hold?: number; stamina?: number;                   // blocking the path
  heal?: number; mark?: number; lives?: number;      // cleric
  haste?: number; might?: number; lull?: number;     // bard: faster friends, stronger friends, seconds of sleep
  slow?: number; root?: number;                      // druid
  mice?: number; mouse?: number; bump?: number;      // conjurer: how many, how strong, seconds of stun
  push?: number; stun?: number; coins?: number; backstab?: number; strongest?: boolean;
};
export type Spec = { name: string; blurb: string; stats: Stats };
export type Hero = {
  id: HeroId; cat: string; job: string; cost: number; kind: 'claw' | 'magic'; air: boolean; pierce?: boolean; sees?: boolean;
  short: string; story: string; lines: string[]; levels: [Stats, Stats, Stats]; specs: [Spec, Spec]; from: number; color: string;
};
export const HEROES: Record<HeroId, Hero> = {
  fighter: { id: 'fighter', cat: 'Toby', job: 'Fighter', cost: 70, kind: 'claw', air: false, from: 1, color: '#5d86b8',
    short: 'Stands on the path and holds enemies back.',
    story: 'Toby found the helmet under the sink and has not taken it off since. Nothing gets past Toby, unless it is wearing gravy.',
    lines: ['None shall pass. Except dinner.', 'I am the door.', 'Is this helmet a bowl?'],
    levels: [{ dmg: 9, rate: 0.8, range: 62, hold: 2, stamina: 85 }, { dmg: 16, rate: 0.8, range: 62, hold: 3, stamina: 160 }, { dmg: 26, rate: 0.75, range: 62, hold: 3, stamina: 270 }],
    specs: [{ name: 'Big Shield', blurb: 'Holds 6 at once and hardly ever needs a nap.', stats: { dmg: 34, rate: 0.75, range: 62, hold: 6, stamina: 760 } },
      { name: 'Champion', blurb: 'Holds 3 and hits very hard.', stats: { dmg: 80, rate: 0.6, range: 62, hold: 3, stamina: 400 } }] },
  wizard: { id: 'wizard', cat: 'Midna', job: 'Wizard', cost: 100, kind: 'magic', air: true, from: 1, color: '#7a5cc0',
    short: 'Throws balls of magic yarn that burst over a group.',
    story: 'Midna reads spell books by sitting on them. Magic takes concentration, which is why that tongue is nearly always out.',
    lines: ['I cast... yarn!', 'It is not a mess, it is a spell.', 'I put on my hat, so I am wise.'],
    levels: [{ dmg: 15, rate: 1.6, range: 92, splash: 34 }, { dmg: 26, rate: 1.6, range: 98, splash: 37 }, { dmg: 43, rate: 1.55, range: 104, splash: 40 }],
    specs: [{ name: 'Yarnstorm', blurb: 'Enormous bursts that cover a whole crowd.', stats: { dmg: 76, rate: 1.6, range: 108, splash: 62 } },
      { name: 'Static Fur', blurb: 'A spark that jumps to 6 enemies, one after another.', stats: { dmg: 96, rate: 1.0, range: 122, chain: 6 } }] },
  ranger: { id: 'ranger', cat: 'Triscuit', job: 'Ranger', cost: 75, kind: 'claw', air: true, sees: true, from: 1, color: '#4f8f55',
    short: 'Shoots very far, goes for flyers first and spots sneaks.',
    story: 'Triscuit has watched the same bird feeder for four years. Shots missed: none. Birds caught: also none.',
    lines: ['I see you, squirrel.', 'Bird. BIRD.', 'Ek-ek-ek-ek.'],
    levels: [{ dmg: 9, rate: 0.95, range: 128 }, { dmg: 15, rate: 0.9, range: 134 }, { dmg: 23, rate: 0.85, range: 140 }],
    specs: [{ name: 'Window Watcher', blurb: 'One huge shot at the toughest enemy, from almost anywhere.', stats: { dmg: 170, rate: 2.3, range: 225, strongest: true } },
      { name: 'Triple Twang', blurb: 'Three arrows at once at three different enemies.', stats: { dmg: 32, rate: 0.8, range: 150, shots: 3 } }] },
  rogue: { id: 'rogue', cat: 'Cassian', job: 'Rogue', cost: 80, kind: 'claw', air: false, pierce: true, from: 2, color: '#a8455f',
    short: 'Fast claws for one enemy. Armour is no help at all.',
    story: 'Cassian is so black and so fluffy that he is mostly a rumour. Things vanish when Cassian is near: hair ties, sausages, vacuum cords.',
    lines: ['You did not see me.', 'I only borrowed it.', 'Unplugged. You are welcome.'],
    levels: [{ dmg: 16, rate: 0.55, range: 64, backstab: 1.5 }, { dmg: 28, rate: 0.52, range: 66, backstab: 1.5 }, { dmg: 45, rate: 0.5, range: 68, backstab: 1.5 }],
    specs: [{ name: 'Shadow', blurb: 'Triple damage to anyone held, slowed or asleep.', stats: { dmg: 66, rate: 0.45, range: 74, backstab: 3 } },
      { name: 'Pickpocket', blurb: 'Every enemy beaten nearby drops 60% more biscuits.', stats: { dmg: 76, rate: 0.45, range: 80, backstab: 1.5, coins: 0.6 } }] },
  cleric: { id: 'cleric', cat: 'Lene', job: 'Cleric', cost: 90, kind: 'magic', air: true, from: 3, color: '#e0b04a',
    short: 'Marks enemies so everyone hurts them more. Tends tired blockers.',
    story: 'Lene believes in the Great Sunbeam, which visits the rug every day at two. Do not ask about it unless you have an hour.',
    lines: ['Go into the sunbeam, my child.', 'You are forgiven. Now shoo.', 'Bless this mess.'],
    levels: [{ dmg: 7, rate: 0.9, range: 96, mark: 0.25, heal: 9 }, { dmg: 12, rate: 0.85, range: 102, mark: 0.32, heal: 16 }, { dmg: 19, rate: 0.8, range: 108, mark: 0.4, heal: 26 }],
    specs: [{ name: 'Sunbeam Saint', blurb: 'Wins back one lost life every second wave and heals far more.', stats: { dmg: 30, rate: 0.7, range: 118, mark: 0.45, heal: 70, lives: 1 } },
      { name: 'Oracle', blurb: 'Marks 4 enemies at once, for 70% more damage from everyone.', stats: { dmg: 26, rate: 0.7, range: 124, mark: 0.7, heal: 26, shots: 4 } }] },
  barbarian: { id: 'barbarian', cat: 'Chego', job: 'Barbarian', cost: 85, kind: 'claw', air: false, from: 4, color: '#c8703a',
    short: 'Spins and hits everyone close by. Bigger crowd, faster spin.',
    story: 'Chego fights with a scratching post, because it was the biggest thing in the room. Zoomies begin at three each morning.',
    lines: ['ZOOMIES!', 'Chego knock it off the shelf!', 'Why is everyone running?'],
    levels: [{ dmg: 20, rate: 1.0, range: 66 }, { dmg: 34, rate: 0.95, range: 69 }, { dmg: 54, rate: 0.9, range: 72 }],
    specs: [{ name: 'Full Zoomies', blurb: 'Spins almost without stopping.', stats: { dmg: 72, rate: 0.55, range: 76 } },
      { name: 'Earthshaker', blurb: 'Heavy thumps that stun everyone in reach.', stats: { dmg: 130, rate: 1.4, range: 84, stun: 0.55 } }] },
  druid: { id: 'druid', cat: 'Fern', job: 'Druid', cost: 80, kind: 'magic', air: false, from: 5, color: '#7d9a3f',
    short: 'Grows brambles on the path that slow and prickle.',
    story: 'Fern eats the houseplants, then apologises to them, then eats them again. The forest calls this balance.',
    lines: ['Grow, little snack.', 'The fern forgives you. I am Fern.', 'Mind the prickles.'],
    levels: [{ dmg: 9, rate: 2.4, range: 88, slow: 0.36, splash: 34 }, { dmg: 16, rate: 2.3, range: 94, slow: 0.44, splash: 38 }, { dmg: 26, rate: 2.2, range: 100, slow: 0.5, splash: 42 }],
    specs: [{ name: 'Deep Roots', blurb: 'Brambles also grab each enemy and stop it for a moment.', stats: { dmg: 32, rate: 2.0, range: 110, slow: 0.6, splash: 46, root: 1.1 } },
      { name: 'Itchy Ivy', blurb: 'Far pricklier brambles that hurt a lot.', stats: { dmg: 95, rate: 2.0, range: 110, slow: 0.5, splash: 44 } }] },
  bard: { id: 'bard', cat: 'Waffles', job: 'Bard', cost: 95, kind: 'magic', air: true, from: 6, color: '#4a9aa8',
    short: 'Sings to nearby heroes, and they all attack faster.',
    story: 'Waffles knows one song. It starts at four in the morning, it is about breakfast, and it has forty verses.',
    lines: ['This one is called Breakfast.', 'Mrrrow, in the key of tuna.', 'Second verse!'],
    levels: [{ dmg: 8, rate: 1.2, range: 92, haste: 0.3 }, { dmg: 14, rate: 1.15, range: 98, haste: 0.4 }, { dmg: 22, rate: 1.1, range: 104, haste: 0.5 }],
    specs: [{ name: 'Battle Hymn', blurb: 'Friends also hit 40% harder.', stats: { dmg: 32, rate: 1.0, range: 112, haste: 0.6, might: 0.4 } },
      { name: 'Lullaby', blurb: 'Every few seconds, enemies nearby fall asleep.', stats: { dmg: 32, rate: 1.0, range: 116, haste: 0.6, lull: 1.6 } }] },
  conjurer: { id: 'conjurer', cat: 'Pudding', job: 'Conjurer', cost: 90, kind: 'magic', air: false, from: 7, color: '#b85a9a',
    short: 'Winds up toy mice that charge down the path at enemies.',
    story: 'Pudding was too comfortable to chase mice, so she built mice that chase things for her. This is called magic.',
    lines: ['Go, my squeaky children!', 'I would help, but I am sitting.', 'Wind, wind, wind...'],
    levels: [{ dmg: 0, rate: 3.0, range: 100, mice: 1, mouse: 54 }, { dmg: 0, rate: 2.8, range: 106, mice: 1, mouse: 96 }, { dmg: 0, rate: 2.6, range: 112, mice: 2, mouse: 84 }],
    specs: [{ name: 'The Big Cheese', blurb: 'One giant mouse that ploughs through and knocks everyone dizzy.', stats: { dmg: 0, rate: 3.2, range: 120, mice: 1, mouse: 480, bump: 0.8 } },
      { name: 'Mouse Parade', blurb: 'Five mice at a time, all drumming.', stats: { dmg: 0, rate: 2.6, range: 120, mice: 5, mouse: 80 } }] },
  monk: { id: 'monk', cat: 'Soba', job: 'Monk', cost: 85, kind: 'claw', air: true, from: 8, color: '#d98a3c',
    short: 'Calm paws that push enemies back where they came from.',
    story: 'Soba once stared at a wall for nine hours. The wall blinked first. She now pushes things off tables with perfect inner peace.',
    lines: ['The glass falls. I only help.', 'Breathe in. Push. Breathe out.', 'Be the wall.'],
    levels: [{ dmg: 18, rate: 1.3, range: 70, push: 28 }, { dmg: 31, rate: 1.2, range: 73, push: 34 }, { dmg: 50, rate: 1.1, range: 76, push: 40 }],
    specs: [{ name: 'Gale Paw', blurb: 'Pushes a whole group back at once.', stats: { dmg: 70, rate: 1.3, range: 88, push: 54, splash: 44 } },
      { name: 'Thousand Taps', blurb: 'Tap tap tap tap tap tap tap.', stats: { dmg: 34, rate: 0.2, range: 82, push: 24 } }] },
};
export const HERO_IDS = Object.keys(HEROES) as HeroId[];
/** Prices of level 2, level 3 and the specialty, as a share of the first price. */
export const UP = [0.7, 1.1, 1.8];
/** Each extra hero of the same class costs this much more. */
export const CROWD = 0.25;

export type FoeId = 'cucumber' | 'dust' | 'laser' | 'vacuum' | 'squirrel' | 'pigeon' | 'spray' | 'box' | 'cone' | 'winston' | 'buster' | 'umbreon';
export type Foe = {
  id: FoeId; name: string; hp: number; speed: number; coins: number; bite: number; size: number; gap: number;
  armour?: number; ward?: number; fly?: boolean; sneaky?: boolean; slippery?: boolean; heals?: number; splits?: number; boss?: boolean;
  trait: string; story: string; exit: 'run' | 'sleep' | 'poof'; from: number;
};
export const FOES: Record<FoeId, Foe> = {
  cucumber: { id: 'cucumber', name: 'Cucumber', hp: 34, speed: 40, coins: 5, bite: 5, size: 40, gap: 1.15, exit: 'run', from: 1,
    trait: 'Ordinary', story: 'It just appears behind you. Nobody knows why.' },
  dust: { id: 'dust', name: 'Dust Bunny', hp: 13, speed: 50, coins: 2, bite: 2, size: 28, gap: 0.38, exit: 'poof', from: 1,
    trait: 'Comes in crowds', story: 'Lives under the sofa with four hundred cousins.' },
  laser: { id: 'laser', name: 'Laser Dot', hp: 22, speed: 92, coins: 5, bite: 3, size: 30, gap: 0.95, slippery: true, exit: 'poof', from: 2,
    trait: 'Very fast, slips past blockers', story: 'Cannot be caught. Has never been caught. Will not be caught.' },
  vacuum: { id: 'vacuum', name: 'Vacuum', hp: 95, speed: 27, coins: 11, bite: 12, size: 50, gap: 2.4, armour: 9, exit: 'sleep', from: 3,
    trait: 'Armoured: small hits bounce off', story: 'The loudest thing in the house. Eats socks.' },
  spray: { id: 'spray', name: 'Spray Bottle', hp: 52, speed: 35, coins: 10, bite: 4, size: 42, gap: 2.6, heals: 7, exit: 'sleep', from: 4,
    trait: 'Freshens up the enemies around it', story: 'Psst. Psst psst. Everyone knows that sound.' },
  squirrel: { id: 'squirrel', name: 'Sneaky Squirrel', hp: 42, speed: 52, coins: 7, bite: 5, size: 42, gap: 1.3, sneaky: true, exit: 'run', from: 5,
    trait: 'Hidden: only a Ranger, or a hero right beside it, notices', story: 'Believes one leaf is an excellent disguise.' },
  pigeon: { id: 'pigeon', name: 'Pigeon', hp: 36, speed: 47, coins: 7, bite: 0, size: 42, gap: 1.1, fly: true, exit: 'run', from: 6,
    trait: 'Flies over blockers, brambles and mice', story: 'Walks everywhere on days off. Flies only to annoy.' },
  box: { id: 'box', name: 'Cardboard Box', hp: 78, speed: 32, coins: 6, bite: 5, size: 46, gap: 2.2, splits: 4, exit: 'poof', from: 7,
    trait: 'Four dust bunnies hide inside', story: 'So tempting. It is a trap. It is still so tempting.' },
  cone: { id: 'cone', name: 'Cone of Shame', hp: 80, speed: 38, coins: 9, bite: 6, size: 44, gap: 1.6, ward: 0.7, exit: 'sleep', from: 9,
    trait: 'Magic mostly bounces off', story: 'It came from the vet. It wants to go home with you.' },
  winston: { id: 'winston', name: 'Winston', hp: 950, speed: 23, coins: 90, bite: 26, size: 74, gap: 3, boss: true, armour: 3, exit: 'run', from: 4,
    trait: 'Barks, and startles the heroes nearby', story: 'A Scottish terrier with a big voice and a bigger beard. Wants the treats. Would settle for a ball.' },
  buster: { id: 'buster', name: 'Buster', hp: 1500, speed: 24, coins: 110, bite: 28, size: 80, gap: 3, boss: true, exit: 'sleep', from: 8,
    trait: 'Sprints, and snacks to feel better', story: 'A black lab who has never met a bad snack or an uncomfortable sofa.' },
  umbreon: { id: 'umbreon', name: 'Umbreon', hp: 1700, speed: 25, coins: 120, bite: 28, size: 80, gap: 3, boss: true, exit: 'run', from: 12,
    trait: 'Hard to see at night: slips out of sight', story: 'A black lab in the dark is just two eyes and a wagging sound. A very good dog on a very bad mission.' },
};
export const FOE_IDS = Object.keys(FOES) as FoeId[];

export type SpellId = 'storm' | 'yawn';
export const SPELLS: Record<SpellId, { name: string; wait: number; blurb: string }> = {
  storm: { name: 'Yarn Drop', wait: 32, blurb: 'Tap the map to drop a giant ball of yarn.' },
  yawn: { name: 'Big Yawn', wait: 50, blurb: 'Every enemy yawns and stops for 3 seconds.' },
};
export const LIVES = 9;
/** How hard a battle is. `key` goes after the map number in the save; House Cat has none, so older saves count as House Cat. */
export type Level = { name: string; key: string; color: string; hp: number; coins: number; lives: number; stars: [number, number]; /** size of the extra group in each wave */ extra: number; hats?: boolean; zoomies?: boolean; calls?: boolean; shakes?: boolean; blurb: string; detail: string };
export const LEVELS: Level[] = [
  { name: 'Kitten', key: 'k', color: '#8fc3a0', hp: 0.6, coins: 1.3, lives: 9, stars: [8, 5], extra: 0, blurb: 'Softer enemies and extra biscuits.', detail: 'A gentle stroll. Every map can be opened this way.' },
  { name: 'House Cat', key: '', color: '#7fa6dd', hp: 1, coins: 1, lives: 9, stars: [8, 5], extra: 0, blurb: 'The normal game.', detail: 'Nine lives, fair trouble.' },
  { name: 'Alley Cat', key: 'a', color: '#e3a13c', hp: 0.93, coins: 0.95, lives: 7, stars: [6, 4], extra: 1, hats: true, calls: true, blurb: 'Mixed waves, 7 lives, and cardboard hats.', detail: 'Hats stop 4 shots or spells. Close-up claws knock them off at once, and brambles creep under. Dogs call friends.' },
  { name: 'Tiny Tiger', key: 't', color: '#d8604c', hp: 1, coins: 0.9, lives: 5, stars: [4, 3], extra: 1.4, zoomies: true, calls: true, shakes: true, blurb: 'Big mixed waves, 5 lives, and zoomies.', detail: 'Half-beaten enemies sprint and shrug off most damage until somebody holds, slows, pushes or sends them to sleep. Dogs shake that off once.' },
];
export const HAT = 4;
export const starsOn = (lives: number, level: number) => { const [three, two] = LEVELS[level].stars; return lives >= three ? 3 : lives >= two ? 2 : lives > 0 ? 1 : 0; };
export const starsFor = (lives: number) => starsOn(lives, 1);
