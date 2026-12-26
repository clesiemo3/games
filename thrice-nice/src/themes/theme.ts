// What a theme is: plain data and a few drawing functions. Nothing in the rules knows about themes.
// Everything is drawn in a box from -50 to 50, with the middle at 0,0.
export type Draw = (c: CanvasRenderingContext2D) => void;
export type Theme = {
  id: string; name: string; blurb: string;
  css: Record<'ink' | 'soft' | 'paper' | 'paper2' | 'line' | 'accent' | 'accentInk' | 'sky' | 'text' | 'shade', string>;
  board: { edge: string; a: string; b: string; rim: string };
  pieces: { name: string; many: string; color: string; draw: Draw }[]; // six, each its own shape and colour
  words: {
    zip: string; puff: string; wild: string; cover: string; block: string; lock: string; item: string; items: string;
    crates: string; bells: string; guests: string; spots: string; belt: string; // the newer things on a board, several of them
    uncover: string; unblock: string; bring: string; fill: string; ring: string; catch: string; serve: string; // verbs for the goals
    chapters: string[]; cheers: string[]; mix: string; win: string; lose: string;
  };
  zip: Draw; puff: Draw; wild: Draw; item: Draw; lock: Draw;
  block: ((c: CanvasRenderingContext2D, level: number) => void);
  cover: ((c: CanvasRenderingContext2D, level: number) => void);
  crate: Draw; bell: Draw; guest: Draw; // a crate has a window in the middle (about 46 wide) for the piece it wants
  background: (c: CanvasRenderingContext2D, w: number, h: number) => void;
  drift: { count: number; draw: (c: CanvasRenderingContext2D, t: number, seed: number, w: number, h: number) => void };
  sound: { wave: OscillatorType; root: number; scale: number[]; length: number; bend: number; echo: number; noise: number };
};
