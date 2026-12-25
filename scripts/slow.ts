// For tests where simulated players go through whole games. They take minutes on GitHub and only change when a game's rules or levels do,
// so GitHub skips them (ESSENTIAL in the workflow) and scripts/hooks/pre-push runs them on the way out instead.
import test from 'node:test';
export const slow = process.env.ESSENTIAL ? test.skip : test;
