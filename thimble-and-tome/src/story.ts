// The story: who comes in, what they ask for, what gets restored, and what is said. All original.
import { units, type Kind, type Chain } from './items.ts';
import { PART2 } from './story2.ts';
export type Who = 'odile' | 'bram' | 'noor' | 'fenn' | 'juno' | 'marta' | 'priya' | 'tomas' | 'wilf' | 'ines' | 'roz';
export type Gift = [Kind, number];
export type Want = [Chain, number];
export type Ask = { who: Who; wants: Want[]; line: string; thanks: string; gift?: Gift; /** A big order: the player picks one of two. */ pick?: [Gift, Gift]; /** The last chapter, counted from 0, in which this still makes sense. */ until?: number };
export type Task = { id: string; name: string; share: number; says: [Who, string][]; gift?: [Kind, number]; shelf?: boolean };
export type Chapter = { title: string; intro: [Who, string][]; asks: Ask[]; tasks: Task[] };

/** The first chapter of the second part, in the Lamp House. */
export const LAMP = 5;
/** The request for the last square of the sampler: the sampler cannot be hung before it is made. */
export const lastSquare = () => ASKS.findIndex(a => a.chapter === LAMP) - 1;
export const PEOPLE: Record<Who, { name: string; job: string }> = {
  odile: { name: 'Odile', job: 'librarian' }, bram: { name: 'Bram', job: 'postman' }, noor: { name: 'Noor', job: 'student' },
  fenn: { name: 'Mr. Fenn', job: 'clock mender' }, juno: { name: 'Juno', job: 'age eight' }, marta: { name: 'Marta', job: 'baker' },
  priya: { name: 'Priya', job: 'night nurse' }, tomas: { name: 'Tomas', job: 'ferryman' },
  wilf: { name: 'Wilf', job: 'shepherd' }, ines: { name: 'Ines', job: 'gardener' }, roz: { name: 'Roz', job: 'bookbinder' },
};
/** The chapter in which somebody first turns up. Everybody else is there from the start. */
export const FROM: Partial<Record<Who, number>> = { wilf: 5, ines: 6, roz: 7 };
const ask = (who: Who, wants: string, line: string, thanks: string, gift?: [Kind, number]): Ask =>
  ({ who, wants: wants.split(' ').map(w => { const [k, n] = w.split(':'); return [k as Chain, +n] as Want; }), line, thanks, ...(gift && { gift }) });

export const CHAPTERS: Chapter[] = [
  { title: 'The Front Desk',
    intro: [
      ['odile', 'You came about the curtain? Oh, good. I am Odile. This is Little Selvedge Library.'],
      ['odile', 'It has two front doors and only one room. Nobody can tell me why.'],
      ['odile', 'Mend a few things for our visitors, and they will help us mend the place. The basket is yours.'],
    ],
    asks: [
      ask('odile', 'thread:2', 'That curtain first. Could you wind me some thread?', 'Neatly done. Take the book cart too, it only squeaks a little.', ['cart', 1]),
      ask('bram', 'button:2', 'Two buttons gone, and I have half the hill still to climb.', 'Buttoned up again!'),
      ask('odile', 'book:3', 'This booklet has lost its pages. The cart is full of loose ones.', 'All in order. How restful.'),
      ask('juno', 'ink:2', 'I am writing a book. It is about a crab. I need a proper pen.', 'Chapter one: The Crab.'),
      ask('marta', 'thread:3', 'My apron strings gave up in the middle of the buns.', 'The buns thank you as well.'),
      ask('fenn', 'button:3', 'Waistcoat buttons, please. A matched set, if there is such a thing.', 'Matched! I had stopped hoping.'),
      ask('noor', 'book:4', 'Do you have anything on bridges? The exam is on bridges.', 'Oh, this one has diagrams.', ['parcel', 1]),
      ask('priya', 'notion:3', 'Scissors that cut? Mine only suggest.', 'Snip. Lovely.'),
      ask('tomas', 'thread:4 button:2', 'The ferry flag is in ribbons. Strong thread, lots of it.', 'She will fly straight now.'),
      ask('bram', 'button:3 ink:2', 'A pen for the parcel slips, and buttons. Yes, again.', 'I will stop leaning on gates.'),
      ask('odile', 'book:4 thread:3', 'One good book for the window, and thread to mend its spine.', 'Someone stopped to look in!'),
      ask('marta', 'button:4', 'A jar of buttons for my counter. People like to guess how many.', 'I say two hundred and six.'),
    ],
    tasks: [
      { id: 'window', name: 'Clean the big window', share: 1, says: [['odile', 'Daylight! I had forgotten we faced the sea.']] },
      { id: 'desk', name: 'Repair the front desk', share: 1.4, says: [['fenn', 'That desk was my mother\'s favourite place in town. She said it had two sides, like a good friend.']], gift: ['parcel', 1] },
      { id: 'lamp', name: 'Rewire the reading lamp', share: 1.8, says: [['juno', 'Now you can see the wallpaper. Why is there a door shape in it?']] },
      { id: 'rug', name: 'Lay a new rug', share: 2.2, says: [['odile', 'Juno is right. There is a frame under that paper.'], ['odile', 'And a box of floss was behind the skirting, wrapped in a library card. Here. You will know what to do with it.']], gift: ['flossbox', 1] },
    ] },
  { title: 'Behind the Wallpaper',
    intro: [
      ['odile', 'I asked around. Two friends built this place: Wren Alder, who sewed, and Ida Crane, who lent books.'],
      ['fenn', 'They fell out, people say. One day the door was papered over, and that was that. Sixty years ago.'],
      ['odile', 'I would like to see the other side. Would you?'],
    ],
    asks: [
      ask('juno', 'floss:4', 'Can I have orange floss? The crab needs a flag.', 'He is captain now.'),
      ask('priya', 'floss:4 notion:3', 'I want to learn cross stitch. Something to do with my hands after a long shift.', 'Over, under. I can do that.'),
      ask('noor', 'book:5', 'Two more on bridges. It is a big subject.', 'Did you know some bridges sing?'),
      ask('bram', 'notion:4', 'A sewing tin for the van. I have learned my lesson.', 'Ready for any gate.', ['parcel', 1]),
      ask('tomas', 'thread:5', 'Nets this time. Every colour you have, the fish are not fussy.', 'Prettiest net on the water.'),
      ask('marta', 'fabric:4', 'New tea towels for the bakery. You will want a sewing machine for the cloth.', 'Too nice to dry with!'),
      ask('fenn', 'fabric:3 button:5', 'A soft cloth for polishing, and buttons for my cousin.', 'Both shining.'),
      ask('odile', 'floss:5', 'Start a hoop for the front desk? I want visitors to ask about it.', 'Four people asked already.'),
      ask('juno', 'fabric:3 ink:3', 'The crab book needs a cover. And more ink. There was a spill.', 'It was the crab\'s fault.'),
      ask('priya', 'thread:5 floss:4', 'I finished my first one! It is a wonky star. More, please.', 'The next star will be less wonky.'),
      ask('noor', 'book:6 ink:3', 'Books for revising, ink for panicking.', 'Calm. I am calm.', ['parcel', 1]),
      ask('marta', 'fabric:4', 'A whole bolt, please. Curtains for the bakery.', 'Now the bread has privacy.'),
      ask('bram', 'button:5', 'The post office wants a guessing jar like Marta\'s. A bigger one.', 'It is not a contest. It is a little bit a contest.'),
    ],
    tasks: [
      { id: 'door', name: 'Open the papered door', share: 1, says: [['odile', 'A sewing room. Everything still in its place, and a dust sheet on every chair.'], ['juno', 'It smells like pencils.']], gift: ['basket', 1] },
      { id: 'table', name: 'Restore the cutting table', share: 1.4, says: [['priya', 'Initials, carved underneath: W.A. and I.C. That is not how people carve when they are cross.']], shelf: true },
      { id: 'pegs', name: 'Fill the thread wall', share: 1.8, says: [['fenn', 'Every peg has a label, in two different hands.']], gift: ['parcel', 1] },
      { id: 'form', name: 'Dress the old dress form', share: 2.2, says: [['odile', 'There is a frame behind it. A huge sampler, stitched all round the edge, and full of square holes.'], ['odile', 'Someone cut the squares out, very neatly. And look, a writing box. It must be Ida\'s.']], gift: ['ink', 4] },
    ] },
  { title: 'The Reading Nook',
    intro: [
      ['fenn', 'About those missing squares. My mother left me a bookmark. Cloth, cross stitch, about so big.'],
      ['fenn', 'I tried it in the frame. It fits.'],
      ['odile', 'Then there are more of them out there. Let us give people a warm place to sit and remember.'],
    ],
    asks: [
      ask('fenn', 'floss:6', 'Could you copy the pattern on my square? I should like to keep one.', 'You even kept the crooked stitch.'),
      ask('tomas', 'fabric:5 thread:4', 'A cushion for the ferry bench. Passengers have opinions.', 'Not one complaint today.'),
      ask('juno', 'letter:2 ink:3', 'I want to write to the lady who sewed. Do you have a postcard?', 'I told her about the crab.'),
      ask('marta', 'thread:6 button:5', 'Aprons for the whole bakery. There are three of us. It is a big day.', 'We look like a proper shop.', ['parcel', 1]),
      ask('priya', 'book:6 floss:5', 'A stack for the night ward. Happy endings only.', 'We read one aloud at four in the morning.'),
      ask('bram', 'letter:4', 'Found this in the dead letter drawer: "To Ida". It needs a new envelope.', 'Sixty years late. My worst delivery yet.'),
      ask('noor', 'fabric:5 book:6', 'I am moving my whole desk here. It is warmer, and there is a cat.', 'Lene is sitting on the bridges.'),
      ask('odile', 'floss:6 fabric:4', 'A heart hoop for the nook, please. For whoever needs it that day.', 'Someone needed it by lunchtime.'),
      ask('tomas', 'thread:6 floss:5', 'My aunt sent her square! She wants a rack of thread in return.', 'She cried, in a good way.', ['parcel', 1]),
      ask('fenn', 'letter:3 ink:4', 'I am going to write to my cousin. It has been a while.', 'She wrote back the same day.'),
      ask('priya', 'fabric:5 floss:4', 'A cushion for the ward, and more cloth. I teach the others now.', 'Six wonky stars and counting.'),
      ask('marta', 'button:6 thread:5', 'My gran kept her square in the flour tin! Trade you for buttons.', 'It still smells of cinnamon.'),
      ask('juno', 'book:6 ink:3', 'The crab book is finished. Can it go in a stack with real books?', 'It has a number on the spine!'),
    ],
    tasks: [
      { id: 'chair', name: 'Mend the armchair', share: 1, says: [['priya', 'I sat down for one minute. That was an hour ago.']], gift: ['cart', 1] },
      { id: 'fire', name: 'Light the stove', share: 1.4, says: [['tomas', 'There was a tin in the flue. Notes, dozens of them. They wrote to each other through the wall.']], shelf: true },
      { id: 'curtain', name: 'Hang the window curtains', share: 1.8, says: [['noor', 'Listen to this one. "Ida, the blue is wrong but I love it. W." These are not two people who fell out.']], gift: ['parcel', 1] },
      { id: 'catbed', name: 'Make a bed for the library cat', share: 2.2, says: [['juno', 'Lene likes it! She put one foot in it.'], ['odile', 'Eleven squares are home now. The rest must have been posted further away.']], gift: ['basket', 2] },
    ] },
  { title: 'The Long Stacks',
    intro: [
      ['bram', 'I put a notice in every post office on the coast. "Do you have a square of cross stitch?"'],
      ['bram', 'I have had to borrow a second van.'],
      ['odile', 'Then we need the long stacks open. Letters go on the left. Crab books on the right.'],
    ],
    asks: [
      ask('bram', 'letter:5', 'Help me answer these? A post box should hold them. For today.', 'Only nine sacks left.'),
      ask('noor', 'book:7 ink:4', 'A whole shelf on bridges. I passed, by the way. This is for fun.', 'I am going to build one.', ['parcel', 1]),
      ask('odile', 'fabric:6 button:5', 'Another dress for the form. Wren left a second pattern pinned inside the first.', 'It has pockets. Of course it has pockets.'),
      ask('priya', 'floss:7 thread:5', 'The ward made a flower hoop. We need one to match it.', 'Two gardens, one wall.'),
      ask('tomas', 'button:6 book:6', 'Button drawers for the ferry office, and books for the queue. It is a slow ferry.', 'Now people miss it on purpose.'),
      ask('fenn', 'letter:5 thread:6', 'My cousin is coming to visit! I must tie up her letters nicely.', 'She takes the noon ferry.'),
      ask('juno', 'fabric:6 book:6', 'We have a crab club now. We need a club dress and a stack of books.', 'Rule one: everybody gets a turn.', ['parcel', 1]),
      ask('marta', 'fabric:6 thread:5', 'A Sunday dress, for opening day. You are planning an opening day, yes?', 'I twirled. Do not tell Bram.'),
      ask('noor', 'letter:5 button:5', 'A post box, right here, for notes between readers. Like Ida and Wren.', 'There are three in it already.'),
      ask('odile', 'floss:7 thread:6', 'A flower hoop. There is a drawing of one in Ida\'s notes, marked "for when it is all done".', 'Exactly as she drew it.'),
      ask('priya', 'thread:7 button:6', 'Supplies for stitching night. Fourteen people! On a Tuesday!', 'Somebody brought soup.'),
      ask('bram', 'book:7 ink:4', 'The van needs a shelf. A post office can lend books too, can it not?', 'First loan: a book about crabs.'),
    ],
    tasks: [
      { id: 'shelves', name: 'Raise the tall shelves', share: 1, says: [['noor', 'Every book here has two cards in it. One says who borrowed it. The other says who mended it.']], gift: ['flossbox', 1] },
      { id: 'ladder', name: 'Fix the rolling ladder', share: 1.4, says: [['juno', 'I found the last note! It was right at the top. I was very careful. Mostly.']], gift: ['parcel', 1] },
      { id: 'cards', name: 'Sort the card drawers', share: 1.8, says: [['odile', '"Wren\'s hands hurt too much to sew now. She cut the squares herself, one for each friend, so that nobody would forget to come back."']], gift: ['cart', 2] },
      { id: 'globe', name: 'Polish the old globe', share: 2.2, says: [['odile', '"I have papered the door to keep her room safe, until somebody comes who can finish it. Ida."'], ['fenn', 'So it was never a quarrel. It was a promise.']], gift: ['parcel', 1] },
    ] },
  { title: 'Opening Day',
    intro: [
      ['odile', 'Every square but one is home. The last is the middle, and it was never made. Ida left it blank on purpose.'],
      ['juno', 'We should have a party. With flags.'],
      ['odile', 'The attic hall, then. Both front doors open. Will you help us finish it?'],
    ],
    asks: [
      ask('juno', 'fabric:6 thread:6', 'Flags! I need cloth and I need string. The crab club is ready.', 'We made ninety. Is ninety enough?'),
      ask('marta', 'button:6 floss:6', 'Button biscuits, in honour of the day. I need something to copy.', 'You may have the broken ones.', ['parcel', 1]),
      ask('bram', 'letter:6 ink:4', 'Invitations! A full satchel, and I will carry every one myself.', 'I only leaned on one gate.'),
      ask('noor', 'thread:7 button:6', 'All the colours in one cabinet. I want people to see it from the ferry.', 'It looks like a bridge. A rainbow one.'),
      ask('priya', 'floss:7 fabric:6', 'A flower hoop from the night ward, to hang by the stairs.', 'We signed the back.'),
      ask('fenn', 'letter:6 book:7', 'My cousin and I would like to put our squares in together.', 'There. Side by side.', ['parcel', 1]),
      ask('tomas', 'fabric:7', 'A quilt for the ferry, so everybody arrives warm.', 'I may have to live aboard.'),
      ask('odile', 'book:8 thread:7', 'One grand bookcase for the hall: half books, half thread. The way they had it.', 'Now it is one room again.'),
      ask('juno', 'floss:8', 'You have to make the last square. We voted. It was everybody.', 'It is the best one.'),
    ],
    tasks: [
      { id: 'bunting', name: 'String up the bunting', share: 1, says: [['juno', 'Ninety flags. One has a crab. See if you can find it.']], gift: ['flossbox', 2] },
      { id: 'tea', name: 'Lay the tea table', share: 1.4, says: [['marta', 'Nobody touches the big cake until Odile has done her speech. Bram. Nobody.']], gift: ['parcel', 1] },
      { id: 'sign', name: 'Paint the new sign', share: 1.8, says: [['tomas', '"Thimble & Tome. Sewing on the left, stories on the right." You can read it from the water.']] },
      { id: 'sampler', name: 'Hang the finished sampler', share: 2.2, says: [
        ['odile', 'Around the edge it says: "Take what you need. Mend what you can. Bring it back."'],
        ['fenn', 'And in the middle, sixty years on, one small new square. Yours.'],
        ['odile', 'You only came about the curtain. I do hope you will stay.'],
        ['juno', 'We are starting another one! A long one! Every visitor adds a picture!']], gift: ['wheel', 1] },
    ] },
  ...PART2,
];
export const TASKS = CHAPTERS.flatMap((c, chapter) => c.tasks.map(t => ({ ...t, chapter })));
export const ASKS = CHAPTERS.flatMap((c, chapter) => c.asks.map(a => ({ ...a, chapter })));

/** Thimbles for a request: more for harder things, but never so many that small ones feel pointless. */
export const pay = (wants: Want[]) => Math.max(1, Math.round(Math.sqrt(wants.reduce((t, w) => t + units(w[1], w[0]), 0)) * 1.2));
/** A chapter's repairs cost about 85% of what its requests pay, so one hard request can always be left for later. */
export const PRICE: Record<string, number> = Object.fromEntries(CHAPTERS.flatMap(c => {
  const budget = c.asks.reduce((t, a) => t + pay(a.wants), 0) * 0.85, shares = c.tasks.reduce((t, x) => t + x.share, 0);
  return c.tasks.map(t => [t.id, Math.max(2, Math.floor(budget * t.share / shares))]);
}));

/** Lines for the everyday requests: in the first part, after the ending, and in the second part (until the secret is out). They must suit any item. */
export const EVERYDAY: Record<Who, [string, string, string]> = {
  odile: ['Something for the display table, when you have a moment.', 'For the display table. It has never looked so full.', 'One of these for the house over the water, when you have a moment.'],
  bram: ['A customer on my round asked for one of these.', 'My whole round wants one now. I blame you.', 'Somebody on the far shore asked for one of these. I did not ask who.'],
  noor: ['Would you have one of these? It is for a study break.', 'For my first bridge. Well, for the opening of it.', 'One of these, please. It is for research. Loosely.'],
  fenn: ['One of these, please, whenever it suits you.', 'My cousin admired yours. May I have one for her?', 'One of these would look well beside a clock.'],
  juno: ['I need this. It is a secret why.', 'It is for the crab club. That is all I can say.', 'This is for the crab club. We are very busy at the moment.'],
  marta: ['A swap? I will bring something warm from the oven.', 'Fresh buns for this one. Fair trade?', 'One of these, for a friend. Never mind which friend.'],
  priya: ['One of these would cheer up the night shift.', 'The night ward sends its love, and a request.', 'Somebody on the ward spotted yours. One more, please?'],
  tomas: ['Found myself needing one of these, out on the water.', 'A passenger saw yours, and now I am on an errand.', 'One of these, and your next crossing is free.'],
  wilf: ['', 'The sheep have hidden the last one. Another, please.', 'One of these, please. The sheep are curious.'],
  ines: ['', 'One of these for the glass garden. The lemon tree asked.', 'I would swap a cutting for one of these.'],
  roz: ['', 'A visitor wants one just like yours. They know good work.', 'One of these, please. Neat corners, if it has corners.'],
};
