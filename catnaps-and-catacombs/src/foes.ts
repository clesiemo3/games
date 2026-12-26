// The monster book: everybody who lives in the catacombs, with numbers, jokes, and what they do for you as a friend.
// All of them come from folklore or plain fantasy. Nobody is hurt: at the end of a fight they fall asleep, go for a snack or pop into fluff.
import type { Mods } from './data.ts';
export type Trait = 'armour' | 'ghostly' | 'proof' | 'flying' | 'sneaky' | 'mends' | 'stare' | 'greedy' | 'heavy';
export const TRAIT: Record<Trait, { name: string; text: string }> = {
  armour: { name: 'Armoured', text: 'claws do 45% less, except Cassian’s' }, ghostly: { name: 'Ghostly', text: 'claws half miss, magic does 25% more' },
  proof: { name: 'Magic-proof', text: 'magic does 45% less' }, flying: { name: 'Flying', text: 'short claws do 40% less, Triscuit 50% more' },
  sneaky: { name: 'Sneaky', text: 'goes for the back row' }, mends: { name: 'Mends', text: 'gets its health back slowly' },
  stare: { name: 'Stares', text: 'now and then a cat freezes on the spot' }, greedy: { name: 'Full pockets', text: 'drops twice the kibble' }, heavy: { name: 'Heavy', text: 'slow, enormous hits' },
};
/** What the big ones do every few seconds. */
export type Big = { does: 'call' | 'smash' | 'charge' | 'heads' | 'stare' | 'riddle' | 'raise' | 'breath'; every: number; calls?: string; name: string; text: string };
export type Foe = {
  id: string; name: string; area: number; size: number; rate: number; traits: Trait[]; end: 'nap' | 'snack' | 'fluff'; big?: Big; claws?: boolean;
  lines: [string, string]; friend: { name: string; text: string; mods: Mods };
};
/** Bedtimes needed for a friend, and for a best friend (twice the help). */
export const FRIEND = 40, BEST = 500, BIG_FRIEND = 1, BIG_BEST = 12;
const F = (id: string, name: string, area: number, size: number, rate: number, traits: Trait[], end: Foe['end'], lines: [string, string], friend: Foe['friend'], big?: Big): Foe => ({ id, name, area, size, rate, traits, end, lines, friend, big });
export const FOES: Record<string, Foe> = Object.fromEntries([
  F('rat', 'Giant Rat', 0, 0.6, 0.9, [], 'snack', ['Giant for a rat. Medium for a loaf of bread.', 'Has seen the cats. Has decided to be brave about it.'], { name: 'Crumb', text: '15% more kibble', mods: { kibble: 0.15 } }),
  F('goblin', 'Goblin', 0, 1, 1.3, ['greedy'], 'nap', ['Its pockets are full of your things.', 'Goblins count one, two, many, mine.'], { name: 'Nib', text: '20% more buttons', mods: { buttons: 0.2 } }),
  F('kobold', 'Kobold', 0, 0.9, 1.2, [], 'nap', ['A house spirit who moved into the cellar for the quiet.', 'Leaves your shoes tidy and slightly damp.'], { name: 'Wick', text: '8% more attack', mods: { atk: 0.08 } }),
  F('bat', 'Bat Swarm', 0, 0.6, 0.7, ['flying'], 'fluff', ['Six bats, one plan. It is not a good plan.', 'They all think one of the others is steering.'], { name: 'The Committee', text: '8% faster', mods: { rate: 0.08 } }),
  F('gristle', 'King Gristle', 0, 5.6, 1.5, ['greedy'], 'nap', ['King of the crate. The crown is a saucepan. The saucepan is yours.', 'His decrees are all about sandwiches.'], { name: 'King Gristle', text: '25% more kibble', mods: { kibble: 0.25 } },
    { does: 'call', every: 11, calls: 'goblin', name: 'Royal Whistle', text: 'whistles for another goblin' }),
  F('skeleton', 'Skeleton', 1, 1, 1.2, [], 'nap', ['Sleeps badly. The slats dig in, and the slats are him.', 'Would love a dog. Is worried about it.'], { name: 'Rattles', text: '8% more attack', mods: { atk: 0.08 } }),
  F('ghost', 'Ghost', 1, 0.9, 1.4, ['ghostly'], 'fluff', ['A sheet with somebody in it. Or just a sheet.', 'Says boo, then says sorry.'], { name: 'Pillowcase', text: '12% stronger abilities', mods: { power: 0.12 } }),
  F('toadstool', 'Toadstool Grump', 1, 1, 1.6, ['mends'], 'snack', ['Grew here overnight and has complained since morning.', 'Fern is not allowed near them.'], { name: 'Morel', text: '15% more healing', mods: { heal: 0.15 } }),
  F('marge', 'Big Marge', 1, 6, 2.6, ['heavy'], 'snack', ['An ogre, and the only good cook below ground.', 'If you do not finish the soup, the ladle comes out.'], { name: 'Big Marge', text: '15% more health', mods: { hp: 0.15 } },
    { does: 'smash', every: 9, name: 'Ladle', text: 'brings a huge ladle down on somebody in front' }),
  F('spider', 'Cobweb Spider', 2, 0.9, 1, ['sneaky'], 'nap', ['Eight slippers. Never a matching pair.', 'Only wants to knit. Has been very misunderstood.'], { name: 'Bobbin', text: '30% more buttons', mods: { buttons: 0.3 } }),
  F('armour', 'Living Armour', 2, 1.2, 1.7, ['armour'], 'nap', ['There is nobody inside. It gets quite offended if you check.', 'Squeaks at the left knee.'], { name: 'Sir Nobody', text: '12% tougher', mods: { guard: 0.12 } }),
  F('bookworm', 'Bookworm', 2, 1, 1.4, ['proof'], 'snack', ['Has eaten four hundred books and finished none.', 'Will tell you how it ends.'], { name: 'Footnote', text: 'abilities 10% sooner', mods: { charge: 0.1 } }),
  F('theodore', 'Theodore', 2, 6, 2, ['heavy'], 'nap', ['A minotaur. It is his own maze and he is lost in it.', 'Has left string everywhere. The spiders keep tidying it up.'], { name: 'Theodore', text: '12% more attack', mods: { atk: 0.12 } },
    { does: 'charge', every: 10, name: 'Wrong Turn', text: 'charges straight through to the back row' }),
  F('jelly', 'Wobbling Cube', 3, 1.5, 1.8, [], 'snack', ['Lime. Somebody has already had a spoonful.', 'Everything it ever met is still in there, looking out.'], { name: 'Lime', text: '12% more health', mods: { hp: 0.12 } }),
  F('mimic', 'Mimic', 3, 1.2, 1.5, ['greedy', 'sneaky'], 'nap', ['Pretends to be a chest. Its dream is to be a wardrobe.', 'The tongue is the giveaway.'], { name: 'Drawers', text: '25% more finds', mods: { finds: 0.25 } }),
  F('troll', 'Bridge Troll', 3, 1.7, 2.3, ['mends', 'heavy'], 'nap', ['Has no bridge down here and does not want to talk about it.', 'The toll is one biscuit. It was always one biscuit.'], { name: 'Toll', text: '15% more health', mods: { hp: 0.15 } }),
  F('hydra', 'The Five Sisters', 3, 6, 1.6, ['mends'], 'snack', ['One hydra, five heads, nine opinions about dinner.', 'The middle one is the eldest. She will tell you.'], { name: 'The Five Sisters', text: '15% faster', mods: { rate: 0.15 } },
    { does: 'heads', every: 12, name: 'Another Opinion', text: 'one more head joins in, and she gets faster' }),
  F('gargoyle', 'Gargoyle', 4, 1.3, 1.9, ['armour', 'flying'], 'nap', ['Has held up the same gutter for six hundred years. Nobody asked.', 'Pigeons sit on it. It has feelings about this.'], { name: 'Gutter', text: '15% tougher', mods: { guard: 0.15 } }),
  F('harpy', 'Harpy', 4, 0.9, 1, ['flying'], 'snack', ['Sings beautifully, about you, behind your back.', 'Steals picnics, but only the good parts.'], { name: 'Gale', text: '10% faster', mods: { rate: 0.1 } }),
  F('basilisk', 'Basilisk', 4, 1.2, 1.7, ['stare'], 'nap', ['Half rooster, half lizard, entirely sure of itself.', 'One look and you freeze. It is mostly the outfit.'], { name: 'Glare', text: '5% more lucky hits', mods: { crit: 0.05 } }),
  F('griffon', 'Griffon', 4, 1.5, 1.6, ['flying', 'proof'], 'nap', ['The front half is a bird and the back half chases it.', 'Triscuit has not blinked since we met one.'], { name: 'Both Ends', text: '12% more attack', mods: { atk: 0.12 } }),
  F('gorgon', 'Madame Coil', 4, 6, 1.5, ['stare'], 'nap', ['A gorgon in curlers. The snakes need them too.', 'Everyone in her garden sat very still for their portrait.'], { name: 'Madame Coil', text: 'abilities 20% sooner', mods: { charge: 0.2 } },
    { does: 'stare', every: 8, name: 'Look at Me', text: 'freezes two cats at once' }),
  F('mummy', 'Mummy', 5, 1.2, 1.8, ['mends'], 'nap', ['Wrapped up warm for four thousand years and still has cold feet.', 'Do not pull the loose end. Chego pulled the loose end.'], { name: 'Tucked-In', text: '20% more healing', mods: { heal: 0.2 } }),
  F('scarab', 'Scarabs', 5, 0.6, 0.7, ['armour'], 'snack', ['They roll the sun across the sky. This one is a meatball.', 'Very polite. Always in a line.'], { name: 'The Queue', text: '20% more kibble', mods: { kibble: 0.2 } }),
  F('jackal', 'Tomb Jackal', 5, 1, 1.2, ['sneaky'], 'nap', ['Guards the tomb. Buries things in it. It is the same job.', 'Technically a dog. Nobody has told the cats.'], { name: 'Digger', text: '30% more finds', mods: { finds: 0.3 } }),
  F('sphinx', 'The Sphinx', 5, 4, 1.6, [], 'nap', ['Asks riddles. The answer is always "a sphinx".', 'Part cat. Finds the rest of you underdressed.'], { name: 'The Sphinx', text: '20% stronger abilities', mods: { power: 0.2 } },
    { does: 'riddle', every: 8, name: 'Riddle', text: 'waves away claws, then magic, then claws again' }),
  F('imp', 'Imp', 6, 0.8, 0.9, ['sneaky'], 'fluff', ['Swaps the salt and the sugar, everywhere, every night.', 'Four inches of pure Tuesday.'], { name: 'Pinch', text: '10% stronger abilities', mods: { power: 0.1 } }),
  F('wisp', 'Will-o’-the-Wisp', 6, 0.8, 1.1, ['ghostly', 'flying'], 'fluff', ['Leads travellers into the marsh. There is no marsh. It is working on that.', 'The best night-light money cannot buy.'], { name: 'Glimmer', text: 'abilities 12% sooner', mods: { charge: 0.12 } }),
  F('broom', 'Enchanted Broom', 6, 1.1, 1.2, ['proof'], 'nap', ['Swept one floor in 1204 and has not been told to stop.', 'The natural enemy of all cats.'], { name: 'Bristle', text: '40% more buttons', mods: { buttons: 0.4 } }),
  F('lich', 'Mortimer the Unrested', 6, 4.8, 1.6, ['proof'], 'nap', ['A lich in a dressing gown. Has been awake for nine hundred years.', 'Has tried warm milk. Has tried counting sheep. Has met the sheep.'], { name: 'Mortimer', text: '20% more Dreams from a nap', mods: { dreams: 0.2 } },
    { does: 'raise', every: 11, calls: 'skeleton', name: 'Is Anyone Else Up?', text: 'wakes a skeleton for company' }),
  F('salamander', 'Salamander', 7, 1.1, 1.2, ['proof'], 'nap', ['Lives in the fire. Finds it a bit draughty.', 'Leaves warm footprints, which the cats then sit on.'], { name: 'Ember', text: '12% more attack', mods: { atk: 0.12 } }),
  F('hatchling', 'Hatchling', 7, 1.4, 1.5, ['flying', 'heavy'], 'nap', ['A very small dragon. Has one flame and is saving it.', 'Still wearing some of the egg.'], { name: 'Yolk', text: '15% more health', mods: { hp: 0.15 } }),
  F('cinder', 'Old Cinder', 7, 6, 1.9, ['armour'], 'nap', ['A dragon as big as a cathedral, on a bed as hard as one.', 'Every treat that ever went missing is under there somewhere.'], { name: 'Old Cinder', text: '20% more attack and health', mods: { atk: 0.2, hp: 0.2 } },
    { does: 'breath', every: 10, name: 'Yawn', text: 'yawns fire over the whole party' }),
].map(f => [f.id, f]));
export const FOE_IDS = Object.keys(FOES);
export const needs = (id: string): [friend: number, best: number] => (FOES[id].big ? [BIG_FRIEND, BIG_BEST] : [FRIEND, BEST]);
/** 0 unknown, 1 met, 2 friend, 3 best friend. */
export const standing = (id: string, slept = 0) => { const [a, b] = needs(id); return slept >= b ? 3 : slept >= a ? 2 : slept > 0 ? 1 : 0; };
