// To add a theme: copy one of these files, change it, and add it here.
import { bakery } from './bakery.ts';
import { garden } from './garden.ts';
import { tide } from './tide.ts';
import { winter } from './winter.ts';
export type { Theme } from './theme.ts';
export const THEMES = [bakery, garden, tide, winter];
