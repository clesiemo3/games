// The numbers of the game: weapons, enemies, bosses, upgrades. No drawing in here.
export const ROAD = 5;        // half the width of the road
export const SPEED = 7;       // how fast the road comes at you, units a second
export const STEP = 1 / 60;
export const SIGHT = 60;      // things appear this far ahead
export const MAX_SQUAD = 400;

export type WeaponId = 'pea' | 'rattle' | 'fan' | 'rocket' | 'pencil';
export type Weapon = { name: string; rate: number; dmg: number; shots: number; angle: number; pierce: number; splash: number; speed: number; range: number };
export const WEAPONS: Record<WeaponId, Weapon> = {
  pea: { name: 'Pea Popper', rate: 5, dmg: 0.6, shots: 1, angle: 0, pierce: 0, splash: 0, speed: 44, range: 38 },
  rattle: { name: 'Button Rattler', rate: 7.5, dmg: 0.62, shots: 1, angle: 0, pierce: 0, splash: 0, speed: 50, range: 38 },
  fan: { name: 'Confetti Fan', rate: 4.5, dmg: 0.42, shots: 3, angle: 0.085, pierce: 0, splash: 0, speed: 42, range: 34 },
  rocket: { name: 'Bottle Rockets', rate: 1.8, dmg: 1.75, shots: 1, angle: 0, pierce: 0, splash: 2.1, speed: 34, range: 42 },
  pencil: { name: 'Pencil Launcher', rate: 3.6, dmg: 0.86, shots: 1, angle: 0, pierce: 3, splash: 0, speed: 52, range: 44 },
};
/** Picking up the weapon you already hold makes it better instead. */
export const LEVEL_BOOST = [1, 1.35, 1.7, 2];

/** Short-lived powers: bubbles on the road. Everything else picked up lasts for the whole run. */
export type PowerId = 'double' | 'shield' | 'freeze' | 'coins';
export const POWERS: Record<PowerId, { name: string; seconds: number }> = {
  double: { name: 'Double fire', seconds: 6 }, shield: { name: 'Shield', seconds: 6 }, freeze: { name: 'Freeze', seconds: 4 }, coins: { name: 'Coin rush', seconds: 7 },
};
export const POWER_IDS = Object.keys(POWERS) as PowerId[];

export type EnemyId = 'walker' | 'runner' | 'zig' | 'brute' | 'shield' | 'splitter' | 'mini' | 'jack' | 'fuse' | 'tinker' | 'thief' | 'roller';
export type EnemyKind = { hp: number; r: number; speed: number; bite: number; armour: number; zig: number };
export const ENEMIES: Record<EnemyId, EnemyKind> = {
  walker: { hp: 1, r: 0.42, speed: 2, bite: 1, armour: 0, zig: 0 },
  runner: { hp: 0.7, r: 0.38, speed: 6, bite: 1, armour: 0, zig: 0 },
  zig: { hp: 0.8, r: 0.38, speed: 3, bite: 1, armour: 0, zig: 1 },
  brute: { hp: 16, r: 1.05, speed: 0.7, bite: 9, armour: 0, zig: 0 },
  shield: { hp: 1, r: 0.46, speed: 1.6, bite: 1, armour: 2, zig: 0 },
  splitter: { hp: 2.2, r: 0.62, speed: 1.5, bite: 2, armour: 0, zig: 0 },
  mini: { hp: 0.5, r: 0.3, speed: 3, bite: 1, armour: 0, zig: 0 },
  jack: { hp: 7, r: 0.7, speed: 0, bite: 3, armour: 0, zig: 0 },
  fuse: { hp: 1.5, r: 0.5, speed: 1.9, bite: 5, armour: 0, zig: 0 },   // goes off when popped and takes its neighbours along
  tinker: { hp: 3, r: 0.5, speed: 1.4, bite: 2, armour: 0, zig: 0 },   // hands out pot lids to those around it
  thief: { hp: 5, r: 0.55, speed: 0, bite: 1, armour: 0, zig: 0 },     // carries coins; comes near, then runs away
  roller: { hp: 5, r: 0.7, speed: 1.2, bite: 5, armour: 0, zig: 0 },   // grows until it is shot
};
export const ENEMY_IDS = Object.keys(ENEMIES) as EnemyId[];

export type PlaceId = 'room' | 'kitchen' | 'garden' | 'attic' | 'shed' | 'bath' | 'tree';
export type BossId = 'crank' | 'wobble' | 'gnorbert' | 'tock' | 'can' | 'quack' | 'crackle' | 'advert';
/** `march` marks three lanes one after another, `bounce` throws balls that come back off the edges, `guard` lets nothing hurt it for GUARD seconds. */
export type Attack = 'slam' | 'gap' | 'balls' | 'summon' | 'double' | 'march' | 'bounce' | 'guard';
export const GUARD = 3;
export const BOSSES: Record<BossId, { name: string; line: string; moves: Attack[]; sway: number; r: number }> = {
  crank: { name: 'Colonel Crank', line: 'Fully wound and slightly cross', moves: ['slam', 'summon', 'slam', 'balls'], sway: 2, r: 1.9 },
  wobble: { name: 'The Great Wobble', line: 'Sets in four hours. Attacks in two', moves: ['summon', 'slam', 'double', 'summon', 'gap'], sway: 2.6, r: 2 },
  gnorbert: { name: 'Gnorbert', line: 'He was only guarding the tulips', moves: ['balls', 'gap', 'slam', 'balls', 'double'], sway: 3, r: 1.8 },
  tock: { name: 'Grandfather Tock', line: 'It is well past your bedtime', moves: ['double', 'gap', 'summon', 'balls', 'gap', 'slam'], sway: 2.4, r: 1.9 },
  can: { name: 'The Watering Can\'t', line: 'It can, actually', moves: ['march', 'balls', 'slam', 'summon', 'march', 'gap'], sway: 2.8, r: 1.9 },
  quack: { name: 'Admiral Quack', line: 'Do not mention the squeak', moves: ['bounce', 'double', 'summon', 'bounce', 'gap', 'slam'], sway: 3.2, r: 2 },
  crackle: { name: 'Count Crackle', line: 'He has been practising since January', moves: ['march', 'summon', 'gap', 'bounce', 'double'], sway: 2.6, r: 1.8 },
  advert: { name: 'The Ad', line: 'You may skip it when it says so', moves: ['guard', 'bounce', 'gap', 'summon', 'guard', 'double', 'balls'], sway: 2.4, r: 2.1 },
};

export type UpgradeId = 'start' | 'damage' | 'rate' | 'gates';
export type Upgrades = Record<UpgradeId, number>;
export const UPGRADE_LEVELS = 5;
export const UPGRADES: Record<UpgradeId, { name: string; what: (level: number) => string }> = {
  start: { name: 'Bigger box', what: l => `Start with ${1 + l} soldier${l ? 's' : ''}` },
  damage: { name: 'Heavier peas', what: l => `+${l * 8}% damage` },
  rate: { name: 'Tighter springs', what: l => `+${l * 6}% fire rate` },
  gates: { name: 'Generous gates', what: l => (l ? `Every + gate gives ${l} more` : 'Every + gate gives a bit more') },
};
export const UPGRADE_IDS = Object.keys(UPGRADES) as UpgradeId[];
export const upgradeCost = (level: number) => [40, 70, 110, 160, 220][level] ?? Infinity;
export const noUpgrades = (): Upgrades => ({ start: 0, damage: 0, rate: 0, gates: 0 });

// Perks: bought like upgrades, but they only count on the endless road.
export type PerkId = 'ahead' | 'wind' | 'bubbles' | 'redraw' | 'goose' | 'stand' | 'stars' | 'bounty';
export type Perks = Record<PerkId, number>;
/** The first four open after the stages that were once the whole game, so nobody who finished it has to wait. The rest open at the very end. */
export const PERKS: Record<PerkId, { name: string; after: 16 | 40; costs: number[]; what: (level: number) => string }> = {
  ahead: { name: 'Shortcut', after: 16, costs: [150, 250, 400, 600, 850], what: l => `Start ${l * AHEAD} m down the road, with a squad and a popper to match` },
  wind: { name: 'Second wind', after: 16, costs: [200, 450, 900], what: l => `Once a run, when all seems lost, ${l * 12}% of your biggest squad come back` },
  bubbles: { name: 'Thicker bubbles', after: 16, costs: [120, 220, 380, 600], what: l => `Bubbles last ${l * 40}% longer, and one floats by before every boss` },
  redraw: { name: 'Gate stamp', after: 16, costs: [180, 420, 800], what: l => `A button that makes the next gates good ones, ${['', 'once', 'twice', 'three times'][l]} a run` },
  goose: { name: 'Sergeant Honk', after: 40, costs: [600, 1200, 2200], what: l => ['', 'A clockwork goose comes along and picks its own targets', 'The goose lays its eggs faster', 'The goose never stops for breath'][l]! },
  stand: { name: 'Last stand', after: 40, costs: [400, 900, 1600], what: l => `When only a quarter are left, they fire ${['', 'twice', 'three times', 'four times'][l]} as fast and lose half as many` },
  stars: { name: 'Hand-me-downs', after: 40, costs: [600, 1500], what: l => (l > 1 ? 'A new popper keeps all your stars' : 'A new popper keeps your stars, less one') },
  bounty: { name: 'Boss bounty', after: 40, costs: [600, 1200, 2200], what: l => `Beating a boss brings ${l * 15}% more soldiers, a shield, and ${l * 10}% more damage for good` },
};
export const AHEAD = 150; // metres for each level of the shortcut
export const PERK_IDS = Object.keys(PERKS) as PerkId[];
export const perkCost = (id: string, level: number) => PERKS[id as PerkId]?.costs[level] ?? Infinity;
export const noPerks = (): Perks => ({ ahead: 0, wind: 0, bubbles: 0, redraw: 0, goose: 0, stand: 0, stars: 0, bounty: 0 });
