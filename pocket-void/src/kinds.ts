// Every thing a stage can hold: its shape for the physics and how big the hole must be. No drawing here.
export type Shape = 'box' | 'can' | 'ball';
export type Kind = { id: string; name: string; many: string; shape: Shape; w: number; h: number; d: number; size: number; xp: number };

/** Hole radius at size 1, 2, 3... */
export const RADII = [0.7, 0.95, 1.25, 1.6, 2.05, 2.6, 3.2];
export const MAX_SIZE = RADII.length;
/** Growth points needed, in total, to reach size 1, 2, 3... */
export const STEPS = [0, 15, 50, 115, 205, 320, 480];
const XP = [0, 1, 2, 5, 11, 24, 40];

const list: [string, string, string, Shape, number, number, number, number][] = [
  // picnic
  ['berry', 'strawberry', 'strawberries', 'can', 0.55, 0.62, 0.55, 1],
  ['cookie', 'cookie', 'cookies', 'can', 0.72, 0.2, 0.72, 1],
  ['cupcake', 'cupcake', 'cupcakes', 'can', 0.72, 0.85, 0.72, 1],
  ['apple', 'apple', 'apples', 'ball', 0.95, 0.95, 0.95, 2],
  ['sandwich', 'sandwich', 'sandwiches', 'box', 1.1, 0.42, 1.1, 2],
  ['juice', 'juice box', 'juice boxes', 'box', 0.8, 1.35, 0.6, 2],
  ['pie', 'pie', 'pies', 'can', 1.75, 0.6, 1.75, 3],
  ['teapot', 'teapot', 'teapots', 'can', 1.5, 1.4, 1.5, 3],
  ['cake', 'layer cake', 'layer cakes', 'can', 2.3, 1.9, 2.3, 4],
  ['melon', 'watermelon', 'watermelons', 'ball', 2.1, 2.1, 2.1, 4],
  ['basket', 'picnic basket', 'picnic baskets', 'box', 2.9, 2.1, 2.1, 5],
  // toy room
  ['marble', 'marble', 'marbles', 'ball', 0.55, 0.55, 0.55, 1],
  ['block', 'building block', 'building blocks', 'box', 0.72, 0.72, 0.72, 1],
  ['domino', 'domino', 'dominoes', 'box', 0.75, 1.3, 0.26, 1],
  ['crayon', 'crayon', 'crayons', 'box', 2.3, 0.4, 0.4, 2],
  ['duck', 'rubber duck', 'rubber ducks', 'can', 1.1, 1.05, 1.1, 2],
  ['racer', 'toy car', 'toy cars', 'box', 1.75, 0.95, 1.05, 3],
  ['beachball', 'beach ball', 'beach balls', 'ball', 1.7, 1.7, 1.7, 3],
  ['robot', 'wind-up robot', 'wind-up robots', 'box', 1.35, 1.9, 1.05, 3],
  ['drum', 'drum', 'drums', 'can', 2.4, 1.5, 2.4, 4],
  ['bear', 'teddy bear', 'teddy bears', 'box', 2.5, 2.9, 2.1, 5],
  ['dollhouse', 'doll house', 'doll houses', 'box', 3.3, 3.5, 2.6, 6],
  // kitchen counter
  ['sugar', 'sugar cube', 'sugar cubes', 'box', 0.5, 0.5, 0.5, 1],
  ['egg', 'egg', 'eggs', 'ball', 0.66, 0.66, 0.66, 1],
  ['muffin', 'muffin', 'muffins', 'can', 0.74, 0.75, 0.74, 1],
  ['mug', 'mug', 'mugs', 'can', 1.1, 1.05, 1.1, 2],
  ['tomato', 'tomato', 'tomatoes', 'ball', 1.0, 1.0, 1.0, 2],
  ['spoon', 'wooden spoon', 'wooden spoons', 'box', 2.6, 0.32, 0.6, 2],
  ['plate', 'plate', 'plates', 'can', 1.9, 0.24, 1.9, 3],
  ['jam', 'jam jar', 'jam jars', 'can', 1.35, 1.6, 1.35, 3],
  ['toaster', 'toaster', 'toasters', 'box', 2.3, 1.6, 1.4, 4],
  ['pot', 'soup pot', 'soup pots', 'can', 2.35, 1.7, 2.35, 4],
  ['mixer', 'stand mixer', 'stand mixers', 'box', 2.8, 2.9, 1.8, 5],
  // harbour
  ['shell', 'seashell', 'seashells', 'can', 0.66, 0.34, 0.66, 1],
  ['fish', 'fish', 'fish', 'box', 0.95, 0.3, 0.45, 1],
  ['buoy', 'buoy', 'buoys', 'can', 1.05, 1.5, 1.05, 2],
  ['rope', 'coil of rope', 'coils of rope', 'can', 1.2, 0.5, 1.2, 2],
  ['crab', 'crab', 'crabs', 'box', 1.25, 0.65, 0.95, 2],
  ['crate', 'crate', 'crates', 'box', 1.45, 1.45, 1.45, 3],
  ['barrel', 'barrel', 'barrels', 'can', 1.4, 1.75, 1.4, 3],
  ['dinghy', 'rowing boat', 'rowing boats', 'box', 3.0, 0.95, 1.5, 4],
  ['container', 'shipping container', 'shipping containers', 'box', 3.5, 1.9, 1.8, 5],
  ['lighthouse', 'lighthouse', 'lighthouses', 'can', 3.4, 5.4, 3.4, 6],
  // night market
  ['dumpling', 'dumpling', 'dumplings', 'can', 0.68, 0.45, 0.68, 1],
  ['teacup', 'teacup', 'teacups', 'can', 0.64, 0.5, 0.64, 1],
  ['skewer', 'skewer', 'skewers', 'box', 2.4, 0.36, 0.42, 2],
  ['lantern', 'paper lantern', 'paper lanterns', 'can', 1.1, 1.35, 1.1, 2],
  ['stool', 'stool', 'stools', 'can', 1.1, 1.0, 1.1, 2],
  ['noodles', 'noodle bowl', 'noodle bowls', 'can', 1.65, 1.0, 1.65, 3],
  ['luckycat', 'lucky cat', 'lucky cats', 'box', 1.4, 1.9, 1.25, 3],
  ['cart', 'food cart', 'food carts', 'box', 2.5, 2.5, 1.6, 4],
  ['stall', 'market stall', 'market stalls', 'box', 3.0, 3.0, 2.2, 5],
  ['arch', 'moon gate', 'moon gates', 'box', 4.2, 4.0, 1.5, 6],
  // lookalikes: the same thing in another colour
  ['redapple', 'red apple', 'red apples', 'ball', 0.95, 0.95, 0.95, 2],
  ['bluemug', 'blue mug', 'blue mugs', 'can', 1.1, 1.05, 1.1, 2],
  ['bluerobot', 'blue robot', 'blue robots', 'box', 1.35, 1.9, 1.05, 3],
  ['goldcat', 'golden cat', 'golden cats', 'box', 1.4, 1.9, 1.25, 3],
  // walled garden
  ['acorn', 'acorn', 'acorns', 'can', 0.52, 0.66, 0.52, 1],
  ['daisy', 'daisy', 'daisies', 'can', 0.66, 0.5, 0.66, 1],
  ['radish', 'radish', 'radishes', 'can', 0.56, 0.72, 0.56, 1],
  ['mushroom', 'mushroom', 'mushrooms', 'can', 1.05, 1.0, 1.05, 2],
  ['flowerpot', 'flower pot', 'flower pots', 'can', 1.05, 1.5, 1.05, 2],
  ['gnome', 'garden gnome', 'garden gnomes', 'can', 0.95, 1.7, 0.95, 2],
  ['reeds', 'clump of reeds', 'clumps of reeds', 'can', 1.1, 2.0, 1.1, 2],
  ['wateringcan', 'watering can', 'watering cans', 'box', 1.8, 1.4, 0.95, 3],
  ['pumpkin', 'pumpkin', 'pumpkins', 'can', 1.75, 1.35, 1.75, 3],
  ['leaves', 'pile of leaves', 'piles of leaves', 'can', 1.9, 1.05, 1.9, 3],
  ['barrow', 'wheelbarrow', 'wheelbarrows', 'box', 2.7, 1.3, 1.4, 4],
  ['rosebush', 'rose bush', 'rose bushes', 'can', 2.2, 2.0, 2.2, 4],
  ['beehive', 'beehive', 'beehives', 'can', 2.5, 2.7, 2.5, 5],
  ['oak', 'little oak', 'little oaks', 'can', 3.4, 4.4, 3.4, 6],
  ['shed', 'garden shed', 'garden sheds', 'box', 3.5, 3.7, 2.8, 6],
  ['fountain', 'fountain', 'fountains', 'can', 4.2, 3.0, 4.2, 7],
  // lost property
  ['button', 'button', 'buttons', 'can', 0.66, 0.2, 0.66, 1],
  ['key', 'brass key', 'brass keys', 'box', 1.0, 0.2, 0.46, 1],
  ['glove', 'odd glove', 'odd gloves', 'box', 0.9, 0.28, 0.72, 1],
  ['mouse', 'wind-up mouse', 'wind-up mice', 'box', 0.72, 0.62, 1.0, 1],
  ['hat', 'bowler hat', 'bowler hats', 'can', 1.15, 0.7, 1.15, 2],
  ['camera', 'old camera', 'old cameras', 'box', 1.15, 0.95, 0.75, 2],
  ['umbrella', 'umbrella', 'umbrellas', 'box', 2.5, 0.42, 0.46, 2],
  ['redcase', 'red suitcase', 'red suitcases', 'box', 1.95, 1.45, 0.8, 3],
  ['bluecase', 'blue suitcase', 'blue suitcases', 'box', 1.95, 1.45, 0.8, 3],
  ['globe', 'globe', 'globes', 'can', 1.45, 1.95, 1.45, 3],
  ['carton', 'cardboard box', 'cardboard boxes', 'box', 1.7, 1.25, 1.5, 3],
  ['gramophone', 'gramophone', 'gramophones', 'box', 1.9, 2.4, 1.7, 4],
  ['trunk', 'travel trunk', 'travel trunks', 'box', 2.8, 1.7, 1.7, 4],
  ['armchair', 'armchair', 'armchairs', 'box', 2.8, 2.6, 2.4, 5],
  ['tallclock', 'grandfather clock', 'grandfather clocks', 'box', 1.7, 4.5, 1.3, 5],
  ['wardrobe', 'wardrobe', 'wardrobes', 'box', 3.4, 4.0, 1.9, 6],
  ['piano', 'piano', 'pianos', 'box', 3.7, 2.7, 2.0, 6],
  // snow village
  ['snowball', 'snowball', 'snowballs', 'ball', 0.6, 0.6, 0.6, 1],
  ['bauble', 'bauble', 'baubles', 'ball', 0.62, 0.62, 0.62, 1],
  ['gingerbread', 'gingerbread star', 'gingerbread stars', 'can', 0.78, 0.2, 0.78, 1],
  ['cocoa', 'cup of cocoa', 'cups of cocoa', 'can', 1.05, 1.1, 1.05, 2],
  ['present', 'present', 'presents', 'box', 1.1, 1.05, 1.1, 2],
  ['skates', 'pair of skates', 'pairs of skates', 'box', 1.2, 0.95, 0.9, 2],
  ['snowman', 'snowman in blue', 'snowmen in blue', 'can', 1.55, 2.3, 1.55, 3],
  ['redsnowman', 'snowman in red', 'snowmen in red', 'can', 1.55, 2.3, 1.55, 3],
  ['drift', 'snow heap', 'snow heaps', 'can', 1.95, 1.0, 1.95, 3],
  ['sledge', 'sledge', 'sledges', 'box', 2.7, 1.0, 1.25, 4],
  ['snowlamp', 'street lamp', 'street lamps', 'can', 1.3, 3.8, 1.3, 4],
  ['fir', 'fir tree', 'fir trees', 'can', 2.7, 4.2, 2.7, 5],
  ['sleigh', 'sleigh', 'sleighs', 'box', 3.4, 2.1, 1.8, 5],
  ['cabin', 'log cabin', 'log cabins', 'box', 3.6, 3.5, 3.0, 6],
  ['bandstand', 'bandstand', 'bandstands', 'can', 4.4, 4.2, 4.4, 7],
  // specials
  ['bomb', 'bomb', 'bombs', 'can', 0.86, 0.86, 0.86, 1],
  ['clock', 'alarm clock', 'alarm clocks', 'can', 0.9, 1.0, 0.7, 1],
  ['magnet', 'magnet', 'magnets', 'box', 0.95, 0.9, 0.45, 1],
];
export const KINDS: Record<string, Kind> = Object.fromEntries(list.map(([id, name, many, shape, w, h, d, size]) =>
  [id, { id, name, many, shape, w, h, d, size, xp: ['bomb', 'clock', 'magnet'].includes(id) ? 0 : XP[size] }]));
/** Things that can hide something else inside. */
export const COVERS = ['leaves', 'carton', 'drift'];
/** Things too long to drop in flat: they have to be taken from one end. */
export const isLong = (k: Kind) => k.shape === 'box' && k.w > RADII[k.size - 1] * 2;
