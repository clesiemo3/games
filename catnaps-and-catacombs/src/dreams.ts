// What Dreams buy, for good, and the odd dreams. Words and numbers only.
import type { Mods } from './data.ts';
export type Node = { id: string; branch: 0 | 1 | 2 | 3; name: string; text: string; max: number; cost: number; grow: number; mods?: Mods; needs?: [id: string, level: number]; after?: boolean };
export const BRANCHES = ['Warm', 'Full', 'Far', 'Odd'];
/** `mods` are for each level. The others are read by name in sim.ts. */
export const TREE: Node[] = [
  { id: 'paws', branch: 0, name: 'Warm Paws', text: '+25% attack', max: 12, cost: 2, grow: 1.5, mods: { atk: 0.25 } },
  { id: 'blanket', branch: 0, name: 'Thick Blanket', text: '+25% health', max: 12, cost: 2, grow: 1.5, mods: { hp: 0.25 } },
  { id: 'breath', branch: 0, name: 'Deep Breath', text: 'Abilities 10% sooner', max: 5, cost: 6, grow: 1.7, mods: { charge: 0.1 }, needs: ['paws', 2] },
  { id: 'whisker', branch: 0, name: 'Lucky Whisker', text: '+4% lucky hits', max: 5, cost: 8, grow: 1.7, mods: { crit: 0.04 }, needs: ['paws', 3] },
  { id: 'wind', branch: 0, name: 'Second Wind', text: 'The first cat to lie down in a room gets up again', max: 1, cost: 40, grow: 1, needs: ['blanket', 4] },
  { id: 'snack', branch: 1, name: 'Midnight Snack', text: '+35% kibble', max: 10, cost: 2, grow: 1.5, mods: { kibble: 0.35 } },
  { id: 'jar', branch: 1, name: 'Button Jar', text: '+30% buttons', max: 5, cost: 4, grow: 1.6, mods: { buttons: 0.3 } },
  { id: 'nose', branch: 1, name: 'Good Nose', text: '+25% finds', max: 5, cost: 5, grow: 1.6, mods: { finds: 0.25 }, needs: ['jar', 1] },
  { id: 'bulk', branch: 1, name: 'Bulk Buying', text: 'Training costs 8% less', max: 5, cost: 6, grow: 1.7, needs: ['snack', 2] },
  { id: 'long', branch: 2, name: 'Long Nap', text: '+10% earned while you are away', max: 4, cost: 3, grow: 1.7 },
  { id: 'train', branch: 2, name: 'Sleep Training', text: 'Cats can train themselves, even while you are away', max: 1, cost: 8, grow: 1 },
  { id: 'short', branch: 2, name: 'Short Cut', text: 'Start 6 floors further down', max: 10, cost: 5, grow: 1.45, needs: ['long', 1] },
  { id: 'feet', branch: 2, name: 'Light Feet', text: 'One room fewer on every floor', max: 1, cost: 25, grow: 1, needs: ['short', 2] },
  { id: 'fire', branch: 3, name: 'Bigger Campfire', text: 'One more seat by the fire', max: 2, cost: 10, grow: 3 },
  { id: 'purr', branch: 3, name: 'Everything Purrs', text: '+1% attack and health for every friend you have made', max: 3, cost: 8, grow: 2, needs: ['fire', 1] },
  { id: 'vivid', branch: 3, name: 'Vivid Dreams', text: '+15% Dreams from every nap', max: 5, cost: 7, grow: 1.8, mods: { dreams: 0.15 } },
  { id: 'mouse', branch: 3, name: 'A Second Mouse', text: 'The toy mouse runs by twice as often', max: 1, cost: 6, grow: 1 },
  { id: 'chair', branch: 3, name: 'The Comfy Chair', text: 'A quarter more attack and health, every time. It has no end', max: 300, cost: 50, grow: 1.22, after: true },
];
export const nodeOf = (id: string) => TREE.find(n => n.id === id)!;
export const nodeCost = (n: Node, level: number) => Math.round(n.cost * n.grow ** level);
export const spentOn = (tree: Record<string, number>) => TREE.reduce((sum, n) => { let t = 0; for (let i = 0; i < Math.min(tree[n.id] ?? 0, n.max); i++) t += nodeCost(n, i); return sum + t; }, 0);
/** The first floor from which a nap brings Dreams, and how many. */
export const NAP_AT = 24;
export const dreamsFor = (floor: number) => (floor < NAP_AT ? 0 : Math.floor(5 * (floor / NAP_AT) ** 2.5));

/** A nap with a strange rule. Reach `goal` before the next nap and keep the prize. */
export type Odd = { id: string; name: string; text: string; goal: number; prize: string; mods: Mods; after?: boolean };
export const ODDS: Odd[] = [
  { id: 'three', name: 'The Small Basket', text: 'Only three cats fit.', goal: 36, prize: '+25% attack and health', mods: { atk: 0.25, hp: 0.25 } },
  { id: 'claws', name: 'No Spells After Bedtime', text: 'Cats who use magic stay at home.', goal: 40, prize: '+20% speed', mods: { rate: 0.2 } },
  { id: 'bare', name: 'All the Washing Is Wet', text: 'Nothing to wear.', goal: 42, prize: '+40% health', mods: { hp: 0.4 } },
  { id: 'quick', name: 'Too Much Sugar', text: 'Monsters attack twice as fast.', goal: 48, prize: '+30% toughness', mods: { guard: 0.3 } },
  { id: 'dry', name: 'No Sunbeams', text: 'Nothing heals during a fight.', goal: 54, prize: 'Abilities 25% sooner', mods: { charge: 0.25 } },
  { id: 'hungry', name: 'Half Rations', text: 'Half the kibble.', goal: 60, prize: '+75% kibble', mods: { kibble: 0.75 } },
  { id: 'alone', name: 'One Cat, One Candle', text: 'One cat. That is all.', goal: 60, prize: '+30% Dreams', mods: { dreams: 0.3 }, after: true },
  { id: 'back', name: 'Everything Back to Front', text: 'Monsters start with the back row.', goal: 84, prize: '+15% lucky hits', mods: { crit: 0.15 }, after: true },
];
export const oddOf = (id: string | null) => ODDS.find(o => o.id === id);
