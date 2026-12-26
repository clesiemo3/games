// The cats, what they can do and wear, and who gets on with whom. Numbers and words only, no drawing.
// Names, coats and clothes come from Paws & Parapets; what a cat does down here is its own.
export type HeroId = 'fighter' | 'wizard' | 'cleric' | 'ranger' | 'rogue' | 'barbarian' | 'druid' | 'bard' | 'conjurer' | 'monk' | 'paladin' | 'artificer';
/** Everything that can make a party better. All are shares: 0.2 is 20% more. The last row are special habits of single things to wear. */
export type Stat = 'atk' | 'hp' | 'rate' | 'heal' | 'crit' | 'power' | 'charge' | 'guard' | 'kibble' | 'buttons' | 'finds' | 'dreams'
  | 'lure' | 'late' | 'regen' | 'echo' | 'alone' | 'up' | 'ready';
export type Mods = Partial<Record<Stat, number>>;
export const STAT: Record<Stat, string> = {
  atk: 'attack', hp: 'health', rate: 'speed', heal: 'healing', crit: 'lucky hits', power: 'ability strength', charge: 'ability speed', guard: 'toughness',
  kibble: 'kibble', buttons: 'buttons', finds: 'finds', dreams: 'Dreams',
  lure: 'gets picked on', late: 'attack after a 4-second nap', regen: 'health back each second', echo: 'chance to use an ability twice', alone: 'attack when alone in the row', up: 'gets up again once a room', ready: 'starts with the ability ready',
};
export type Ability = {
  cd: number; hit?: 'one' | 'all' | 'back' | 'some'; dmg?: number; n?: number; stun?: number; slow?: number; dot?: number; mark?: number;
  shield?: number; cover?: number; heal?: number; mend?: number; haste?: number; might?: number; kibble?: number; taunt?: number;
};
export type Trick = { name: string; text: string; does: Partial<Ability> };
export type Habit = { name: string; text: string; mods: Mods };
export type Cat = {
  id: HeroId; cat: string; job: string; from: number; claw: boolean; far: boolean; hp: number; atk: number; rate: number;
  splash?: number; mends?: number; air?: boolean; strongest?: boolean; pierce?: boolean; bonks?: boolean;
  short: string; joins: string; ability: { name: string; text: string; does: Ability }; tricks: [Trick, Trick]; habits: [Habit, Habit]; lines: string[];
};
/** Levels at which a cat picks one of two tricks, and one of two habits. Choices can be changed whenever you like, and outlast a nap. */
export const TRICK_AT = 10, HABIT_AT = 30, BOTH_AT = 60;
/** `from`: the floor that must be reached before the cat joins. `cd` in seconds; damage, shields and healing are times the cat's attack. */
export const CATS: Record<HeroId, Cat> = {
  fighter: { id: 'fighter', cat: 'Toby', job: 'Fighter', from: 1, claw: true, far: false, hp: 130, atk: 5, rate: 0.8,
    short: 'Stands in front and gets hit so nobody else has to.', joins: 'Toby was already wearing his helmet.',
    ability: { name: 'Doormat Stance', text: 'Everyone picks on Toby for 4 seconds, while he sits behind a thick shield.', does: { cd: 10, taunt: 4, shield: 14 } },
    tricks: [{ name: 'Gravy Shield', text: 'A much thicker shield, and a lick of gravy: heals whoever is worst off.', does: { shield: 22, mend: 5 } }, { name: 'Helmet Bonk', text: 'Also bonks the nearest monster, which sees stars for 2 seconds.', does: { hit: 'one', dmg: 5, stun: 2 } }],
    habits: [{ name: 'Big Breakfast', text: '40% more health.', mods: { hp: 0.4 } }, { name: 'Heavy Paws', text: '60% more attack.', mods: { atk: 0.6 } }],
    lines: ['I am the door.', 'Down here smells of old soup. Good.', 'Nobody passes. Pass the gravy.'] },
  wizard: { id: 'wizard', cat: 'Midna', job: 'Wizard', from: 1, claw: false, far: true, hp: 60, atk: 7, rate: 1.3, splash: 0.35,
    short: 'Magic yarn. A little of it always hits everybody.', joins: 'Midna came along to sit on the map. She calls it navigating.',
    ability: { name: 'Ball of Yarn', text: 'A great ball of yarn rolls over every monster.', does: { cd: 9, hit: 'all', dmg: 2.2 } },
    tricks: [{ name: 'Tangle', text: 'The yarn also slows everyone it touches for 4 seconds.', does: { slow: 4 } }, { name: 'One Enormous Ball', text: 'All of the yarn at one monster instead.', does: { hit: 'one', dmg: 8.5 } }],
    habits: [{ name: 'Concentrating Tongue', text: '35% more ability strength.', mods: { power: 0.35 } }, { name: 'Quick Nap Between Spells', text: 'Abilities 25% sooner.', mods: { charge: 0.25 } }],
    lines: ['I cast... yarn!', 'The map is warm now. You are welcome.', 'It says "beware". I say "behold".'] },
  cleric: { id: 'cleric', cat: 'Lene', job: 'Cleric', from: 3, claw: false, far: true, hp: 75, atk: 4, rate: 1.2, mends: 1.3,
    short: 'Every spell also mends whoever is worst off.', joins: 'Lene followed a sunbeam down the stairs. There is no sunbeam down here, so she brought one.',
    ability: { name: 'Sunbeam', text: 'A warm patch of light that heals the whole party.', does: { cd: 10, heal: 6 } },
    tricks: [{ name: 'Warm Spot', text: 'The sunbeam also leaves a small shield on everybody.', does: { cover: 5 } }, { name: 'Blinding Noon', text: 'The light dazzles every monster: they take 30% more for 5 seconds.', does: { mark: 5 } }],
    habits: [{ name: 'Long Sermon', text: '40% more healing.', mods: { heal: 0.4 } }, { name: 'Brisk Sermon', text: 'Abilities 25% sooner.', mods: { charge: 0.25 } }],
    lines: ['Bless this mess.', 'Go to sleep, my child.', 'The sun is only having a nap.'] },
  ranger: { id: 'ranger', cat: 'Triscuit', job: 'Ranger', from: 8, claw: true, far: true, hp: 65, atk: 8, rate: 1.1, air: true,
    short: 'Shoots from the back, flying monsters first and half again as hard.', joins: 'Triscuit heard there were bats. She has packed for a week.',
    ability: { name: 'Bird. BIRD.', text: 'One very good shot.', does: { cd: 8, hit: 'one', dmg: 5 } },
    tricks: [{ name: 'Every Bird at Once', text: 'Five quick arrows, at anybody.', does: { hit: 'some', n: 5, dmg: 1.6 } }, { name: 'Four Years of Patience', text: 'Waits longer, then hits the monster at the back enormously.', does: { hit: 'back', dmg: 11, cd: 12 } }],
    habits: [{ name: 'Keen Eyes', text: '15% more lucky hits.', mods: { crit: 0.15 } }, { name: 'Nibbles While Waiting', text: '30% faster.', mods: { rate: 0.3 } }],
    lines: ['Ek-ek-ek-ek.', 'That is not a bird. Shooting anyway.', 'I have watched this wall for a while.'] },
  rogue: { id: 'rogue', cat: 'Cassian', job: 'Rogue', from: 13, claw: true, far: false, hp: 65, atk: 6, rate: 0.55, strongest: true, pierce: true,
    short: 'Very fast claws. Goes for the biggest one, and armour does not help.', joins: 'Cassian has been with you since the first floor. He says you walk loudly.',
    ability: { name: 'Sneak', text: 'Steps out of the dark for one mighty swipe.', does: { cd: 7, hit: 'one', dmg: 6 } },
    tricks: [{ name: 'Sticky Paws', text: 'Every sneak also comes back with a little kibble.', does: { kibble: 0.12 } }, { name: 'Unplugged', text: 'The monster stands confused for 2.5 seconds.', does: { stun: 2.5 } }],
    habits: [{ name: 'Mostly Shadow', text: '50% tougher.', mods: { guard: 0.5 } }, { name: 'Sharper Claws', text: '35% more attack.', mods: { atk: 0.35 } }],
    lines: ['You did not see me.', 'I only borrowed the treasure.', 'It is dark. I am home.'] },
  barbarian: { id: 'barbarian', cat: 'Chego', job: 'Barbarian', from: 20, claw: true, far: false, hp: 105, atk: 7, rate: 0.9, splash: 0.4,
    short: 'Swings a scratching post. Everyone nearby gets some.', joins: 'Chego ran past the party at full speed. Then he ran back.',
    ability: { name: 'Zoomies', text: 'Three laps of the room, through everybody.', does: { cd: 9, hit: 'all', dmg: 2.6 } },
    tricks: [{ name: '3 a.m.', text: 'Zoomies are catching: the whole party is 25% faster for 4 seconds.', does: { haste: 0.25 } }, { name: 'Knock It off the Shelf', text: 'One monster gets all of it and is stunned.', does: { hit: 'one', dmg: 8, stun: 1.5 } }],
    habits: [{ name: 'Too Busy to Hurt', text: '50% more health.', mods: { hp: 0.5 } }, { name: 'Louder', text: '35% more attack.', mods: { atk: 0.35 } }],
    lines: ['ZOOMIES!', 'Chego knock it off the shelf!', 'What shelf? ANY shelf!'] },
  druid: { id: 'druid', cat: 'Fern', job: 'Druid', from: 30, claw: false, far: true, hp: 85, atk: 5, rate: 1.2, splash: 0.2,
    short: 'Brambles that slow everybody and keep prickling.', joins: 'Fern found mushrooms growing down here, and had already eaten some.',
    ability: { name: 'Brambles', text: 'All monsters are slowed for 4 seconds and prickled all the while.', does: { cd: 10, hit: 'all', dmg: 0.6, slow: 4, dot: 0.6 } },
    tricks: [{ name: 'Snack Garden', text: 'The brambles have berries: heals the party.', does: { heal: 4 } }, { name: 'Thicker Thorns', text: 'Twice the prickling.', does: { dot: 1.3 } }],
    habits: [{ name: 'Compost', text: '40% more ability strength.', mods: { power: 0.4 } }, { name: 'Deep Roots', text: '40% more health, 20% more healing.', mods: { hp: 0.4, heal: 0.2 } }],
    lines: ['Mind the prickles.', 'This moss forgives you. It is lying.', 'Grow, little snack.'] },
  bard: { id: 'bard', cat: 'Waffles', job: 'Bard', from: 40, claw: false, far: true, hp: 75, atk: 5, rate: 1.2,
    short: 'Sings, and everybody hurries to be done before the next verse.', joins: 'Waffles was singing on floor 40 all along. That is what the noise was.',
    ability: { name: 'Breakfast, Verse One', text: 'The whole party is 40% faster for 5 seconds.', does: { cd: 11, haste: 0.4 } },
    tricks: [{ name: 'Verse Two, Louder', text: 'The party also hits 35% harder.', does: { might: 0.35 } }, { name: 'An Actual Lullaby', text: 'Every monster nods off for 1.8 seconds.', does: { hit: 'all', dmg: 0.5, stun: 1.8 } }],
    habits: [{ name: 'All Forty Verses', text: 'Abilities 30% sooner.', mods: { charge: 0.3 } }, { name: 'Sells Tickets', text: '20% more kibble for the party.', mods: { kibble: 0.2 } }],
    lines: ['This one is called Breakfast.', 'Lovely echo in here.', 'Mrrrow, in the key of tuna.'] },
  conjurer: { id: 'conjurer', cat: 'Pudding', job: 'Conjurer', from: 50, claw: false, far: true, hp: 65, atk: 7, rate: 1.2,
    short: 'Toy mice that run at anybody they like.', joins: 'Pudding was carried down on a cushion, and would like the cushion put there. No, there.',
    ability: { name: 'Wind-Up Mice', text: 'Five toy mice charge at whoever they fancy.', does: { cd: 8, hit: 'some', n: 5, dmg: 1.7 } },
    tricks: [{ name: 'Tighter Springs', text: 'Eight mice.', does: { n: 8 } }, { name: 'Squeaky Distraction', text: 'Each mouse makes its monster forget what it was doing.', does: { stun: 1 } }],
    habits: [{ name: 'Spare Keys', text: 'A 25% chance to send the mice twice.', mods: { echo: 0.25 } }, { name: 'Better Mice', text: '40% more ability strength.', mods: { power: 0.4 } }],
    lines: ['Go, my squeaky children!', 'I would help, but I am sitting.', 'Wind, wind, wind...'] },
  monk: { id: 'monk', cat: 'Soba', job: 'Monk', from: 60, claw: true, far: false, hp: 100, atk: 7, rate: 0.8, air: true,
    short: 'Calm paws that reach flying monsters and push things off tables.', joins: 'Soba had been staring at a wall on floor 60 for eleven years. It was a very good wall.',
    ability: { name: 'Off the Table', text: 'Pushes one monster over. It takes 3 seconds to get up.', does: { cd: 8, hit: 'one', dmg: 4, stun: 3 } },
    tricks: [{ name: 'Inner Peace', text: 'Breathing out also heals whoever is worst off.', does: { mend: 10 } }, { name: 'The Whole Table', text: 'Pushes everybody over, for 1.2 seconds.', does: { hit: 'all', dmg: 2.4, stun: 1.2 } }],
    habits: [{ name: 'Be the Wall', text: '60% tougher.', mods: { guard: 0.6 } }, { name: 'Be the Paw', text: '30% faster.', mods: { rate: 0.3 } }],
    lines: ['Breathe in. Push. Breathe out.', 'The vase falls. I only help.', 'Every tomb is also a nap.'] },
  paladin: { id: 'paladin', cat: 'Mochi', job: 'Paladin', from: 70, claw: true, far: false, hp: 125, atk: 8, rate: 1.1, bonks: true,
    short: 'Bonks the big ones twice as hard. A very polite hammer.', joins: 'Mochi swore an oath to guard this landing until somebody came. Somebody came. Mochi would like to sit down.',
    ability: { name: 'Solemn Oath', text: 'A shield for everybody, and Mochi steps in front for 3 seconds.', does: { cd: 11, taunt: 3, cover: 4.5 } },
    tricks: [{ name: 'Thicker Oath', text: 'Better shields for everybody.', does: { cover: 8 } }, { name: 'Boss Bonk', text: 'One great swing, which counts double on the big ones too.', does: { hit: 'one', dmg: 6 } }],
    habits: [{ name: 'Shining Conscience', text: '40% tougher, 20% more healing.', mods: { guard: 0.4, heal: 0.2 } }, { name: 'Bigger Hammer', text: '40% more attack.', mods: { atk: 0.4 } }],
    lines: ['Stand behind me. Behind. There.', 'Fear not! Nap soon!', 'I swore an oath. And a sofa.'] },
  artificer: { id: 'artificer', cat: 'Pickle', job: 'Artificer', from: 82, claw: true, far: true, hp: 70, atk: 13, rate: 2.2, splash: 0.7,
    short: 'Fireworks, from the back. Slow to light, and everybody gets some.', joins: 'Pickle came to fix the draught, and has brought gunpowder.',
    ability: { name: 'Stand Back', text: 'A rocket for every monster in the room.', does: { cd: 12, hit: 'all', dmg: 2.4 } },
    tricks: [{ name: 'Further Back', text: 'Bigger rockets, and the bang stuns everyone for a second.', does: { dmg: 2.8, stun: 1 } }, { name: 'Bit More', text: 'All the rockets tied together, for one monster.', does: { hit: 'one', dmg: 9 } }],
    habits: [{ name: 'Shorter Fuses', text: '30% faster.', mods: { rate: 0.3 } }, { name: 'On Fire on Purpose', text: '45% more ability strength.', mods: { power: 0.45 } }],
    lines: ['Is this wall important?', 'I am not THAT kind of Pickle.', 'It is only on fire on purpose.'] },
};
export const CAT_IDS = Object.keys(CATS) as HeroId[];

/** Good company. `who` needs all of them; `magic`, `claw` and `mix` count kinds. */
export type Bond = { id: string; name: string; text: string; who?: HeroId[]; claw?: number; magic?: number; mods: Mods };
export const BONDS: Bond[] = [
  { id: 'claws', name: 'A Band of Claws', text: 'Three cats who use claws', claw: 3, mods: { rate: 0.2 } },
  { id: 'spells', name: 'The Yarn Circle', text: 'Three cats who use magic', magic: 3, mods: { charge: 0.3 } },
  { id: 'mix', name: 'A Bit of Everything', text: 'Two cats with claws and two with magic', claw: 2, magic: 2, mods: { atk: 0.1, hp: 0.15 } },
  { id: 'door', name: 'Door and Sunbeam', text: 'Toby and Lene', who: ['fighter', 'cleric'], mods: { heal: 0.25, guard: 0.15 } },
  { id: 'lost', name: 'Things That Go Missing', text: 'Cassian and Triscuit', who: ['rogue', 'ranger'], mods: { buttons: 0.3, finds: 0.3 } },
  { id: 'loud', name: 'Nobody Is Asleep Now', text: 'Chego and Waffles', who: ['barbarian', 'bard'], mods: { rate: 0.2, atk: 0.1 } },
  { id: 'craft', name: 'Arts and Crafts', text: 'Midna and Pudding', who: ['wizard', 'conjurer'], mods: { power: 0.35 } },
  { id: 'calm', name: 'Balance', text: 'Fern and Soba', who: ['druid', 'monk'], mods: { guard: 0.3, hp: 0.15 } },
  { id: 'watch', name: 'Two at the Window', text: 'Midna and Triscuit', who: ['wizard', 'ranger'], mods: { crit: 0.1 } },
  { id: 'snack', name: 'Snack Patrol', text: 'Toby and Chego', who: ['fighter', 'barbarian'], mods: { kibble: 0.3 } },
  { id: 'tools', name: 'Hammer and Tongs', text: 'Mochi and Pickle', who: ['paladin', 'artificer'], mods: { atk: 0.2 } },
];

/** Things to wear. Each exists once, so only one cat has it. A second find mends the first: one level more. `from` is the first area it turns up in. */
export type Item = { id: string; slot: 0 | 1; name: string; from: number; mods: Mods; text: string };
export const ITEM_MAX = 20;
/** Good sides grow with each level; drawbacks and habits stay as they are. */
export const itemGrow = (level: number) => 1 + 0.18 * (level - 1);
const FIXED = new Set<Stat>(['lure', 'late', 'echo', 'up', 'ready', 'regen', 'crit']);
export const itemMods = (it: Item, level: number): Mods => Object.fromEntries(Object.entries(it.mods).map(([k, v]) => [k, v > 0 && !FIXED.has(k as Stat) ? v * itemGrow(level) : v > 0 && k === 'crit' ? v * (1 + 0.04 * (level - 1)) : v]));
export const ITEMS: Item[] = [
  { id: 'lid', slot: 0, name: 'Saucepan Lid', from: 0, mods: { hp: 0.45, rate: -0.1 }, text: 'Still a little soup on it.' },
  { id: 'spoon', slot: 0, name: 'Wooden Spoon', from: 0, mods: { atk: 0.3 }, text: 'For stirring, and for pointing.' },
  { id: 'feather', slot: 0, name: 'Feather on a Stick', from: 0, mods: { rate: 0.3, hp: -0.1 }, text: 'The hardest part is not chasing it.' },
  { id: 'mitts', slot: 0, name: 'Oven Mitts', from: 0, mods: { guard: 0.4, rate: -0.1 }, text: 'Four of them. Somebody planned this.' },
  { id: 'needles', slot: 0, name: 'Knitting Needles', from: 1, mods: { atk: 0.5, guard: -0.15 }, text: 'Do not run with these.' },
  { id: 'cosy', slot: 0, name: 'Tea Cosy', from: 1, mods: { hp: 0.3, power: 0.2 }, text: 'Keeps the ideas warm.' },
  { id: 'bottle', slot: 0, name: 'Hot Water Bottle', from: 1, mods: { heal: 0.5, atk: -0.1 }, text: 'Gurgles when hugged.' },
  { id: 'curtain', slot: 0, name: 'Curtain Cape', from: 2, mods: { charge: 0.25, hp: -0.1 }, text: 'Swooshes. Swooshing is most of magic.' },
  { id: 'colander', slot: 0, name: 'Colander Helmet', from: 2, mods: { crit: 0.12, atk: 0.2 }, text: 'Lets the good thoughts in.' },
  { id: 'hammer', slot: 0, name: 'Squeaky Hammer', from: 3, mods: { power: 0.55, rate: -0.15 }, text: 'SQUEAK.' },
  { id: 'pin', slot: 0, name: 'Rolling Pin', from: 3, mods: { atk: 0.8, rate: -0.2 }, text: 'Has flattened a lot of dough and one goblin.' },
  { id: 'slippers', slot: 0, name: 'Quick Slippers', from: 4, mods: { rate: 0.45, guard: -0.2 }, text: 'One of them always arrives first.' },
  { id: 'candle', slot: 0, name: 'Candle Crown', from: 4, mods: { atk: 0.35, charge: 0.15 }, text: 'Mind the ears.' },
  { id: 'duvet', slot: 0, name: 'Duvet Armour', from: 5, mods: { guard: 0.8, atk: -0.2 }, text: 'Impossible to hurt. Difficult to leave.' },
  { id: 'clock', slot: 0, name: 'Grandfather Clock', from: 5, mods: { hp: 0.9, charge: -0.15 }, text: 'Worn on the back. It strikes at noon.' },
  { id: 'tongs', slot: 0, name: 'Fire Tongs', from: 6, mods: { atk: 0.7, crit: 0.1, heal: -0.3 }, text: 'Snap, snap, says the wearer. Everyone does.' },
  { id: 'sock', slot: 1, name: 'Lucky Sock', from: 2, mods: { crit: 0.2, hp: -0.15 }, text: 'Its twin was very unlucky.' },
  { id: 'toast', slot: 1, name: 'Cold Toast', from: 2, mods: { kibble: 0.3, atk: -0.1 }, text: 'Lands butter side up. Unnerving.' },
  { id: 'bell', slot: 1, name: 'Loud Bell', from: 2, mods: { lure: 1, guard: 0.5 }, text: 'Every monster looks at the wearer. So does everybody else.' },
  { id: 'cap', slot: 1, name: 'Sleeping Cap', from: 3, mods: { late: 0.9 }, text: 'Naps for the first 4 seconds of every room, then wakes up cross.' },
  { id: 'magnet', slot: 1, name: 'Fridge Magnet', from: 3, mods: { buttons: 0.6, rate: -0.1 }, text: 'Shaped like a prawn.' },
  { id: 'lens', slot: 1, name: 'Magnifying Glass', from: 3, mods: { finds: 0.6, atk: -0.1 }, text: 'Makes one eye enormous.' },
  { id: 'sandwich', slot: 1, name: 'Half a Sandwich', from: 4, mods: { regen: 0.015 }, text: 'Always half. Nobody has seen it whole.' },
  { id: 'scarf', slot: 1, name: "Loner's Scarf", from: 4, mods: { alone: 1 }, text: 'For a cat who has the whole row to itself.' },
  { id: 'key', slot: 1, name: 'Wind-Up Key', from: 5, mods: { ready: 1, power: 0.1 }, text: 'Nobody has asked where it goes.' },
  { id: 'cushion', slot: 1, name: 'Second-Best Cushion', from: 5, mods: { up: 1, hp: 0.1 }, text: 'The best one is upstairs. This one still helps.' },
  { id: 'shell', slot: 1, name: 'Echo Shell', from: 6, mods: { echo: 0.35 }, text: 'You can hear yourself in it, but later.' },
  { id: 'lash', slot: 1, name: "Dragon's Eyelash", from: 7, mods: { power: 0.9, guard: -0.35 }, text: 'Longer than the cat.' },
];
export const itemOf = (id: string) => ITEMS.find(i => i.id === id);
/** Buttons to sew an item from `level` to the next. */
export const sewCost = (it: Item, level: number) => Math.round((8 + it.from * 10) * 1.32 ** (level - 1));
export const WHOLE_LEVELS = (L: number) => (1 + 0.1 * (L - 1)) * 1.25 ** Math.floor(L / 10);
export const TRAIN = 1.12;
/** Kibble to train from `L` to the next level. */
export const trainCost = (L: number) => 5 * TRAIN ** (L - 1);

/** What opens when: the deepest floor ever reached. Nothing here closes again. */
export type Opens = { at: number; id: string; name: string; text: string; tab?: string };
export const OPENS: Opens[] = [
  { at: 4, id: 'rows', name: 'Front row, back row', text: 'Cats in front hit 20% harder and get picked on. Cats without a long reach do 40% less from the back.', tab: 'cats' },
  { at: 7, id: 'gear', name: 'The dressing-up box', text: 'Rooms and big monsters sometimes leave a thing to wear. Each has a good side and, usually, a silly side.', tab: 'gear' },
  { at: 13, id: 'camp', name: 'The campfire', text: 'Monsters you have put to bed often enough become friends. Let one sit by the fire and it helps the whole party.', tab: 'camp' },
  { at: 15, id: 'bonds', name: 'Good company', text: 'Some cats bring out the best in each other. Look under your party to see who gets on.', tab: 'cats' },
  { at: 18, id: 'sew', name: 'Sewing', text: 'Buttons mend what you have found and make it better. They are yours to keep, naps included.', tab: 'gear' },
  { at: 25, id: 'nap', name: 'A proper nap', text: 'The whole party can go home and sleep properly. You start again at the top of the stairs, with Dreams that make everything easier for good.', tab: 'dreams' },
  { at: 31, id: 'wings', name: 'Three side doors', text: 'The pantry for kibble, the sewing room for buttons, the attic for finds and friends. The stairs will wait.', tab: 'map' },
  { at: 37, id: 'trinkets', name: 'Trinkets', text: 'A second thing to wear for every cat. These are odder.', tab: 'gear' },
  { at: 43, id: 'teams', name: 'Three parties', text: 'Keep three parties ready, each with its own rows and clothes, and swap with one tap.', tab: 'cats' },
  { at: 49, id: 'odd', name: 'Odd dreams', text: 'Naps with a strange rule and a prize for good. Try one from the Dreams page.', tab: 'dreams' },
  { at: 61, id: 'both', name: 'Set in their ways', text: 'From level 60, a cat has both of its habits at once.', tab: 'cats' },
];
/** Party places, by deepest floor. */
export const PLACES = [[1, 2], [3, 3], [8, 4], [20, 5]] as const;
export const places = (deep: number) => PLACES.reduce((n, [at, size]) => (deep >= at ? size : n), 2);
export const AREA = 12, LAST = 96, DEEPEST = 2000;
export const ROOMS = 8;

/** Side doors. Each has a depth of its own and its own kind of trouble. */
export type WingId = 'pantry' | 'sewing' | 'attic';
export type Wing = { id: WingId; name: string; text: string; hint: string; pool: string[]; kibble: number; buttons: number; finds: number; size: number };
export const WINGS: Record<WingId, Wing> = {
  pantry: { id: 'pantry', name: 'The Pantry', text: 'Twice the kibble, no buttons.', hint: 'Crowds of small nibblers: hits that reach everybody work best.', pool: ['rat', 'bat', 'scarab', 'goblin'], kibble: 2, buttons: 0, finds: 0.5, size: 0.75 },
  sewing: { id: 'sewing', name: 'The Sewing Room', text: 'Four times the buttons, a little kibble.', hint: 'Armour and stone: magic works best, or Cassian.', pool: ['armour', 'gargoyle', 'spider', 'mimic'], kibble: 0.4, buttons: 4, finds: 0.5, size: 1 },
  attic: { id: 'attic', name: 'The Attic', text: 'Three times the finds, and everyone counts double towards friendship.', hint: 'Flappers and floaters: bring Triscuit, or magic.', pool: ['ghost', 'harpy', 'wisp', 'imp', 'bat'], kibble: 0.4, buttons: 0.5, finds: 3, size: 1 },
};
export const WING_IDS = Object.keys(WINGS) as WingId[];
