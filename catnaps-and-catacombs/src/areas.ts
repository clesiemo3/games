// The eight parts of the catacombs, who lives there, and the story. `who` is a cat or a monster.
import { AREA, LAST } from './data.ts';
export type Line = [who: string, says: string];
export type Area = { name: string; text: string; pool: string[]; boss: string; enter: Line[]; middle: Line[]; meet: Line[]; after: Line[] };
export const AREAS: Area[] = [
  { name: 'The Under-Cellar', text: 'Jars, roots, and somebody else’s crumbs', pool: ['rat', 'goblin', 'kobold', 'bat'], boss: 'gristle',
    enter: [['fighter', 'Every night, treats go missing from the castle. Tonight there was a trail of crumbs. It goes under the rug.'], ['wizard', 'There is a hatch under the rug. There are stairs under the hatch.'], ['fighter', 'And there is a smell of gravy under the stairs. Helmets on.']],
    middle: [['goblin', 'Shh! Do you know what time it is?'], ['wizard', 'No. Do you?'], ['goblin', 'No! Nobody down here has slept in nine hundred years. What even IS time?']],
    meet: [['gristle', 'Halt! I am King Gristle, and this is my royal hat.'], ['fighter', 'That is our saucepan.'], ['gristle', 'It is a VERY royal saucepan.']],
    after: [['gristle', 'I feel strange. My eyes keep closing. Is it magic?'], ['cleric', 'It is bedtime. You are having one.'], ['gristle', 'The treats go down... they all go down... zzz.']] },
  { name: 'The Rattling Larder', text: 'Cold shelves and thin residents', pool: ['skeleton', 'ghost', 'toadstool', 'rat'], boss: 'marge',
    enter: [['ranger', 'Something is rattling.'], ['skeleton', 'Sorry. That is me. It is the draught. I have no middle.']],
    middle: [['ghost', 'Boo. Sorry. Have you seen a lullaby? We used to have one. It went on every night, and then one night it did not.'], ['cleric', 'What happened to it?'], ['ghost', 'I was asleep at the time. It was the last thing I did.']],
    meet: [['marge', 'You are thin. ALL of you are thin. Sit.'], ['fighter', 'I like her.'], ['marge', 'Soup first. Then fighting. No, together. Saves washing up.']],
    after: [['marge', 'Off your feet, Marge, they never say. Nobody ever says it.'], ['fighter', 'Off your feet, Marge.'], ['marge', 'Oh, you good cat. Try the library. If the lullaby was written down, it is there.']] },
  { name: 'The Cobweb Library', text: 'Quiet, please. Something is reading', pool: ['spider', 'armour', 'bookworm', 'skeleton'], boss: 'theodore',
    enter: [['wizard', 'Books! Thousands of books!'], ['ranger', 'Midna is already asleep on one.'], ['wizard', 'I am READING it.']],
    middle: [['bookworm', 'Lullabies? Third shelf. Delicious. I left the last page.'], ['rogue', 'It says: "Sung each night by the one with the warmest voice, at the very bottom."'], ['bookworm', 'The rest was mostly glue. Very good glue.']],
    meet: [['theodore', 'Hello! Are you the way out?'], ['rogue', 'We are cats.'], ['theodore', 'Everybody says that. I have been round eleven hundred times. Mind yourselves, I cannot steer.']],
    after: [['theodore', 'Oh. Lying down. I never tried lying down.'], ['barbarian', 'It is just running, but flat!'], ['theodore', 'The caves are left, left, and then the way it drips. Good night, little doors.']] },
  { name: 'The Dripping Caves', text: 'Bring a second pair of socks', pool: ['jelly', 'mimic', 'troll', 'toadstool', 'bat'], boss: 'hydra',
    enter: [['cleric', 'My paws are wet.'], ['ranger', 'All paws are wet.'], ['rogue', 'There is a treasure chest over there. It has a tongue. I am going anyway.']],
    middle: [['troll', 'One biscuit to cross.'], ['druid', 'Cross what?'], ['troll', 'I know. I KNOW. The stream moved. Everybody used to sleep at night and nobody touched the stream.']],
    meet: [['hydra', 'We say soup. She says stew. SHE says stew IS soup.'], ['fighter', 'It depends on the lumps.'], ['hydra', 'Do not start. Now all five of us are cross with you.']],
    after: [['hydra', 'We agree on something. It is bed.'], ['hydra', 'The one with the warmest voice? That was the old dragon. We could hear her even up here.'], ['druid', 'A dragon sang you to sleep?'], ['hydra', 'Every night. Until it got cold.']] },
  { name: 'The Statue Garden', text: 'Everyone here was told to hold still', pool: ['gargoyle', 'harpy', 'basilisk', 'griffon'], boss: 'gorgon',
    enter: [['ranger', 'Bird.'], ['ranger', 'BIRD.'], ['ranger', 'It has the back of a LION. This is the best day of my life.']],
    middle: [['gargoyle', 'Cold comes up from below these days. Used to be warm stone, all the way down.'], ['bard', 'When did it change?'], ['gargoyle', 'The night the great door was left open. Lets the draught in. Nobody can shut it but a thing with hands.'], ['fighter', 'We have none of those.']],
    meet: [['gorgon', 'Sit! You are late, and just LOOK at that fur.'], ['rogue', 'This is my good fur.'], ['gorgon', 'Look at ME, darling. No, everyone does regret it.']],
    after: [['gorgon', 'Nine hundred years of standing. My feet, darlings. My poor snakes.'], ['cleric', 'Let the curlers out. Lie down.'], ['gorgon', 'Tell Mortimer I said he looks dreadful. He is two doors down. He will be up.']] },
  { name: 'The Sunken Tombs', text: 'Sand in everything', pool: ['mummy', 'scarab', 'jackal', 'ghost'], boss: 'sphinx',
    enter: [['barbarian', 'Biggest litter tray in the WORLD!'], ['wizard', 'Chego, no. That is somebody’s tomb.'], ['mummy', 'It is all right. You get used to it.']],
    middle: [['jackal', 'I buried the key to the great door. Then I buried where I buried it.'], ['conjurer', 'Where would you bury a thing, if you were you?'], ['jackal', 'Under the cushion. Everyone looks under the... oh.']],
    meet: [['sphinx', 'What sleeps all morning, sleeps all noon, and in the evening sleeps?'], ['fighter', 'Me.'], ['sphinx', 'The answer was "a sphinx". But I see where you are going.']],
    after: [['sphinx', 'I have a real riddle. What is warm, weighs nothing, and cannot be given to somebody who is alone?'], ['bard', 'Breakfast?'], ['sphinx', 'Take the key. You will work it out at the bottom.']] },
  { name: 'The Midnight Observatory', text: 'The lights are always on', pool: ['imp', 'wisp', 'broom', 'armour'], boss: 'lich',
    enter: [['conjurer', 'A broom. There is a BROOM.'], ['fighter', 'Behind me. Everybody behind me. I am behind Chego.']],
    middle: [['wisp', 'He walks up and down all night. Up and down. In slippers.'], ['wizard', 'Who does?'], ['wisp', 'Mortimer. He lent the dragon his blanket, you know. The night the door blew open. It was only big enough for one toe.']],
    meet: [['lich', 'Nine hundred years, two months and a Thursday. I have counted every star. I have counted them ALPHABETICALLY.'], ['cleric', 'Have you tried a cat?'], ['lich', 'I beg your pardon?']],
    after: [['lich', 'There is a cat on my chest. I cannot move. It is purring.'], ['cleric', 'That is how it works.'], ['lich', 'Oh. Oh, I see. Please... go down to her. She is so cold. She only took the treats because... because...'], ['wizard', 'He is asleep.']] },
  { name: 'The Dragon’s Bedroom', text: 'A very large room, and a very cold draught', pool: ['salamander', 'hatchling', 'imp', 'gargoyle'], boss: 'cinder',
    enter: [['monk', 'The draught comes from here. The door is as high as a hill.'], ['barbarian', 'Chego push it!'], ['monk', 'Later. All of us. First, somebody is awake in there.']],
    middle: [['hatchling', 'Shh. Mum has not slept. She used to sing, but her teeth chatter now.'], ['bard', 'And the treats?'], ['hatchling', 'She thought if she had a big enough pile to lie on, it would be warm. It is not. It is just crunchy.']],
    meet: [['cinder', 'WHO is on my stairs at this hour?'], ['fighter', 'Cats. We have come about the biscuits.'], ['cinder', 'THEN YOU MAY COME AND... and... oh dear. Excuse me. I am going to yawn.']],
    after: [['monk', 'Now. Everybody. Push.'], ['fighter', 'The great door is shut. The draught has stopped.'], ['cinder', 'It is still so cold.'], ['cleric', 'Lie still. Midna, on the left paw. Chego, the tail. Toby, the big warm bit in the middle.'],
      ['cinder', 'You are very small. There are so many of you. You are all... purring.'], ['wizard', 'That was the riddle. Warm, weighs nothing, and you cannot have it alone.'],
      ['cinder', 'I remember how it goes now...'], ['bard', 'And the oldest dragon in the world sang one verse, and every candle in the catacombs went out by itself.'], ['fighter', 'We will take the biscuits up tomorrow. Nobody move. She is asleep.']] },
];
/** Below the last floor the rooms are other people's dreams, two places mixed at a time. */
export const DEPTHS: Line[] = [['cinder', 'Still here, little ones? There is a stair behind my pillow. I have never found the end of it.'], ['ranger', 'What is down there?'], ['cinder', 'Dreams, I think. Everybody’s, now that everybody has them again. They are a bit bigger than we are.']];
const mix = (n: number) => ((n * 2654435761) >>> 7) % 8;
export function placeOf(floor: number) {
  if (floor <= LAST) { const a = Math.floor((floor - 1) / AREA); return { area: a, art: a, name: AREAS[a].name, pool: AREAS[a].pool, boss: AREAS[a].boss }; }
  const block = Math.floor((floor - 1) / AREA), a = mix(block), b = (a + 1 + mix(block + 77) % 7) % 8;
  return { area: 8, art: a, name: 'The Dreaming Depths', pool: [...AREAS[a].pool, ...AREAS[b].pool], boss: AREAS[mix(block + 9)].boss };
}
export const isBoss = (floor: number) => floor % AREA === 0;
/** Moments of the story, by floor and by when they happen. `ending` is the last one. */
export type Moment = { id: string; at: number; when: 'enter' | 'after'; title: string; lines: Line[] };
export const STORY: Moment[] = [
  ...AREAS.flatMap((a, i): Moment[] => { const f = i * AREA; return [
    { id: `${i}e`, at: f + 1, when: 'enter', title: a.name, lines: a.enter }, { id: `${i}m`, at: f + 7, when: 'enter', title: a.name, lines: a.middle },
    { id: `${i}b`, at: f + 12, when: 'enter', title: a.name, lines: a.meet }, { id: `${i}a`, at: f + 12, when: 'after', title: i === 7 ? 'The Lullaby' : 'Good night', lines: a.after }]; }),
  { id: 'depths', at: LAST + 1, when: 'enter', title: 'The Dreaming Depths', lines: DEPTHS },
];
