// Things to wear, earned with stars. They change how the game looks and nothing else.
export type Slot = 'cushion' | 'flag' | 'neck';
export type Reward = { slot: Slot; id: number; at: number; name: string };
export const REWARDS: Reward[] = [
  { slot: 'flag', id: 1, at: 6, name: 'Fish flag' }, { slot: 'cushion', id: 1, at: 15, name: 'Strawberry cushions' }, { slot: 'neck', id: 1, at: 28, name: 'Bow ties' },
  { slot: 'flag', id: 2, at: 42, name: 'Rainbow flag' }, { slot: 'cushion', id: 2, at: 58, name: 'Starry cushions' }, { slot: 'neck', id: 2, at: 76, name: 'Bell collars' },
  { slot: 'flag', id: 3, at: 96, name: 'Tiger flag' }, { slot: 'cushion', id: 3, at: 118, name: 'Golden cushions' }, { slot: 'neck', id: 3, at: 140, name: "Keeper's medals" },
];
export const PLAIN: Record<Slot, string> = { flag: 'Red flag', cushion: 'Plain cushions', neck: 'Nothing extra' };
