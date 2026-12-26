// Things to wear, earned with stars. They change how the game looks and nothing else.
export type Slot = 'cushion' | 'flag' | 'neck' | 'keep';
export type Reward = { slot: Slot; id: number; at: number; name: string };
export const REWARDS: Reward[] = [
  { slot: 'flag', id: 1, at: 6, name: 'Fish flag' }, { slot: 'cushion', id: 1, at: 15, name: 'Strawberry cushions' }, { slot: 'neck', id: 1, at: 28, name: 'Bow ties' },
  { slot: 'flag', id: 2, at: 42, name: 'Rainbow flag' }, { slot: 'cushion', id: 2, at: 58, name: 'Starry cushions' }, { slot: 'neck', id: 2, at: 76, name: 'Bell collars' },
  { slot: 'flag', id: 3, at: 96, name: 'Tiger flag' }, { slot: 'cushion', id: 3, at: 118, name: 'Golden cushions' }, { slot: 'neck', id: 3, at: 140, name: "Keeper's medals" },
  // more maps, more stars: 324 in all, and the last look leaves some room
  { slot: 'keep', id: 1, at: 160, name: 'Gingerbread keep' }, { slot: 'flag', id: 4, at: 178, name: 'Frosty flag' }, { slot: 'cushion', id: 4, at: 196, name: 'Snowflake cushions' }, { slot: 'neck', id: 4, at: 214, name: 'Warm scarves' },
  { slot: 'keep', id: 2, at: 232, name: 'Sandcastle keep' }, { slot: 'cushion', id: 5, at: 250, name: 'Rainbow cushions' }, { slot: 'neck', id: 5, at: 268, name: 'Flower garlands' }, { slot: 'flag', id: 5, at: 286, name: 'Moon flag' }, { slot: 'keep', id: 3, at: 306, name: 'Starlight keep' },
];
export const PLAIN: Record<Slot, string> = { keep: 'Cardboard keep', flag: 'Red flag', cushion: 'Plain cushions', neck: 'Nothing extra' };
