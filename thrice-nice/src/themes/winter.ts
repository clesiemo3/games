import type { Theme } from './theme.ts';
import { box, chance, clipped, dot, down, glow, mirrored, ring, shape, shine, stroke, TAU } from './kit.ts';
const MITTEN = 'M-22 24 C-30 4 -30 -40 0 -40 C22 -40 26 -18 25 -6 C30 -20 45 -20 45 -5 C45 10 32 16 24 22 L22 26Z';
const CONE = 'M0 -30 C22 -30 36 -12 34 6 C32 26 14 44 0 44 C-14 44 -32 26 -34 6 C-36 -12 -22 -30 0 -30Z';
const MAN = 'M0 -44 C12 -44 17 -36 15 -27 C14 -22 11 -19 9 -17 C20 -16 34 -20 40 -14 C47 -5 40 4 32 3 L17 1 C16 8 18 14 24 22 C34 34 30 43 21 43 C13 43 8 30 0 24 C-8 30 -13 43 -21 43 C-30 43 -34 34 -24 22 C-18 14 -16 8 -17 1 L-32 3 C-40 4 -47 -5 -40 -14 C-34 -20 -20 -16 -9 -17 C-11 -19 -14 -22 -15 -27 C-17 -36 -12 -44 0 -44Z';
const FIR = 'M0 -45 L20 -20 H11 L30 3 H19 L41 29 H8 V42 H-8 V29 H-41 L-19 3 H-30 L-11 -20 H-20Z';
const arms = (r: number) => Array.from({ length: 6 }, (_, i) => { const a = i / 6 * TAU, at = (b: number, d: number) => `${(Math.sin(b) * d).toFixed(1)} ${(-Math.cos(b) * d).toFixed(1)}`; return `M0 0 L${at(a, r)} M${at(a - 0.3, r * 0.82)} L${at(a, r * 0.55)} L${at(a + 0.3, r * 0.82)}`; }).join('');

export const winter: Theme = {
  id: 'winter', name: 'Winter Window', blurb: 'Mittens and gingerbread by a frosty pane',
  css: { ink: '#1f3350', soft: '#54688a', paper: '#fbfdff', paper2: '#e3eefa', line: '#b3cbe6', accent: '#b8324a', accentInk: '#ffffff', sky: '#9fb9d8', text: '#1f3350', shade: 'rgba(15,30,60,.32)' },
  board: { edge: '#fbfdff', a: '#dcebf8', b: '#cbdff2', rim: '#6d4a35' },
  pieces: [
    { name: 'mitten', many: 'mittens', color: '#dc3b46', draw(c) {
      shape(c, MITTEN, down(c, -40, 26, '#ff7a72', '#e33c47', '#b5202f'), '#6e1020', 6);
      shape(c, box(-27, 22, 54, 20, 8), '#fff4e4', '#6e1020', 6);
      stroke(c, 'M-17 26 V38 M-6 26 V38 M5 26 V38 M16 26 V38', '#d9c3a8', 3.5);
      stroke(c, 'M-14 -12 L-2 0 L10 -12 M-14 4 L-2 16 L10 4', '#ffe9e0', 4.5);
      shine(c, -14, -26, 4, 8, 0.5, 0.5);
    } },
    { name: 'pine cone', many: 'pine cones', color: '#8a5a34', draw(c) {
      stroke(c, 'M0 -28 Q2 -40 10 -43', '#4a2c14', 8);
      shape(c, CONE, down(c, -30, 44, '#b98252', '#8a5530', '#5f3718'), '#2f1a0a', 6);
      clipped(c, CONE, () => { for (let row = 0; row < 5; row++) for (let n = -3; n <= 3; n++) { const x = n * 17 + (row % 2) * 8.5, y = -20 + row * 14; stroke(c, `M${x - 9} ${y} Q${x} ${y + 13} ${x + 9} ${y}`, '#3d220e', 4); stroke(c, `M${x - 4} ${y + 9} q4 2 8 0`, '#e0b583', 3.5); } });
      mirrored(c, () => shape(c, 'M0 -28 C-10 -42 -28 -40 -34 -30 C-22 -24 -10 -24 0 -28Z', '#3f8a5a', '#1d4a30', 4));
    } },
    { name: 'gingerbread', many: 'gingerbread', color: '#e5a13c', draw(c) {
      shape(c, MAN, down(c, -44, 43, '#ffcb6b', '#e9a23f', '#c97d22'), '#7a4510', 6);
      stroke(c, 'M28 -12 l5 11 M-28 -12 l-5 11 M13 31 l11 -5 M-13 31 l-11 -5', '#fffdf4', 4.5);
      mirrored(c, () => dot(c, -6.5, -31, 3.2, '#4a2408'));
      stroke(c, 'M-6 -23 Q0 -19 6 -23', '#4a2408', 3);
      for (const [y, k] of [[-7, '#d8303f'], [7, '#2f9a5a']] as const) dot(c, 0, y, 5, k, '#fffdf4', 2.5);
    } },
    { name: 'snowflake', many: 'snowflakes', color: '#3f86e0', draw(c) {
      shape(c, ring(6, 33, 44, true, 0), '#d6ebff', '#1c4f9c', 5);
      stroke(c, arms(40), '#1c4f9c', 11); stroke(c, arms(40), '#4f98f0', 5.5);
      dot(c, 0, 0, 9, '#ffffff', '#1c4f9c', 4);
    } },
    { name: 'fir tree', many: 'fir trees', color: '#2f9a5a', draw(c) {
      shape(c, box(-9, 27, 18, 16, 3), '#8a5a34', '#3d220e', 5);
      shape(c, FIR.replace(' H8 V42 H-8 V29', ''), down(c, -45, 29, '#6fd08a', '#2f9a5a', '#1c6e42'), '#0f4529', 6);
      for (const [x, y, k] of [[-5, -19, '#ffdd55'], [9, -3, '#ff6d74'], [-12, 9, '#8fd0ff'], [17, 20, '#ffdd55'], [-23, 22, '#ff6d74'], [1, 20, '#ffffff']] as const) dot(c, x, y, 4.4, k);
      shape(c, ring(5, 5, 11, true), '#ffe06a', '#8a5a10', 3);
      c.save(); c.translate(0, -37); shape(c, ring(5, 5, 11, true), '#ffe06a', '#8a5a10', 3); c.restore();
    } },
    { name: 'bobble hat', many: 'bobble hats', color: '#8f55d6', draw(c) {
      const cap = 'M-34 20 C-36 -12 -18 -26 0 -26 C18 -26 36 -12 34 20Z';
      shape(c, cap, down(c, -26, 20, '#bd8cf5', '#8f55d6', '#6c34b0'), '#361466', 6);
      clipped(c, cap, () => stroke(c, 'M-40 -2 L-27 -10 L-14 -2 L0 -10 L14 -2 L27 -10 L40 -2', '#ffffff', 5.5));
      shape(c, box(-40, 16, 80, 22, 9), '#f4ebff', '#361466', 6);
      stroke(c, 'M-28 21 V33 M-14 21 V33 M0 21 V33 M14 21 V33 M28 21 V33', '#c4a6ea', 4);
      c.save(); c.translate(0, -30); shape(c, ring(11, 12, 16), '#ffffff', '#361466', 4.5); dot(c, 0, 0, 10, '#ffffff'); c.restore();
    } },
  ],
  words: {
    zip: 'Sleigh Run', puff: 'Snow Burst', wild: 'Snow Globe', cover: 'snow', block: 'ice blocks', lock: 'fairy lights', item: 'stocking', items: 'stockings',
    crates: 'hampers', bells: 'sleigh bells', guests: 'robins', spots: 'doilies', belt: 'the toy train',
    uncover: 'Brush away the snow', unblock: 'Break the ice blocks', bring: 'Lower the stockings to the sill', fill: 'Pack the hampers', ring: 'Jingle the sleigh bells', catch: 'Feed the robins', serve: 'Set the doilies',
    chapters: ['First Frost', 'Snow Day', 'Icicle Row', 'Twinkle Lane', 'Midwinter', 'Hamper Hall', 'Parcel Post', 'The Toy Train', 'Signal Box', 'Robin Hedge', 'Frozen Pond', 'Sleigh Yard', 'Doily Table', 'The Longest Night'],
    cheers: ['Cosy!', 'Twinkly!', 'Jolly good!', 'Snow joke!', 'Sparkling!'], mix: 'A flurry blows in', win: 'Warm and snug!', lose: 'The candle burned down',
  },
  zip(c) { // a sled streak
    shape(c, box(-49, -14, 98, 28, 14), down(c, -14, 14, '#ffffff', '#bfe0ff', '#6fb0ee'), '#1c4f9c', 5);
    stroke(c, 'M-40 -4 H40', '#ffffff', 4); stroke(c, 'M-34 6 H-10 M6 6 H34', '#b8324a', 4);
  },
  puff(c) { // a burst of snow
    shape(c, ring(12, 34, 46, true), '#ffffff', '#2e68b8', 5);
    dot(c, 0, 0, 33, glow(c, 0, 0, 34, '#ffffff', '#d6ecff', '#a8d0fa'));
    for (let i = 0; i < 8; i++) { const a = i / 8 * TAU; dot(c, Math.cos(a) * 40, Math.sin(a) * 40, 3.4, '#4f98f0'); }
  },
  wild(c) { // a snow globe, with a ring of every colour
    ['#dc3b46', '#8a5a34', '#e5a13c', '#3f86e0', '#2f9a5a', '#8f55d6'].forEach((k, i) => { const p = new Path2D(); p.arc(0, -6, 37, i / 6 * TAU, (i + 1) / 6 * TAU); c.lineCap = 'butt'; c.strokeStyle = k; c.lineWidth = 11; c.stroke(p); });
    dot(c, 0, -6, 31, glow(c, -9, -18, 46, '#ffffff', '#d3ebff', '#8fbfee'), '#1f3350', 3);
    shape(c, 'M0 -27 L11 -12 H6 L16 2 H9 L19 15 H-19 L-9 2 H-16 L-6 -12 H-11Z', '#2f9a5a', '#0f4529', 3);
    for (const [x, y] of [[-18, -12], [17, -16], [-11, -27], [21, 4], [-22, 6]]) dot(c, x, y, 2.8, '#fff', '#8fbfee', 1.5);
    shape(c, box(-32, 30, 64, 16, 6), down(c, 30, 46, '#a5703f', '#6d4a35'), '#2f1a0a', 5);
  },
  item(c) { // a stocking
    const sock = 'M-16 -34 H20 V4 C20 14 24 18 20 28 C16 40 0 44 -12 40 L-28 34 C-40 28 -36 12 -24 12 C-18 12 -16 8 -16 0Z';
    shape(c, sock, down(c, -34, 42, '#f0545c', '#b8202f'), '#5e0d18', 6);
    clipped(c, sock, () => { dot(c, -32, 30, 14, '#2f9a5a'); dot(c, 20, 30, 12, '#2f9a5a'); stroke(c, 'M-22 -6 H28', '#fff4e4', 5); });
    shape(c, box(-23, -46, 50, 18, 8), '#fff4e4', '#5e0d18', 5);
  },
  lock(c) { // wound about with fairy lights
    for (const d of ['M-48 -26 C-20 -40 10 0 48 -18', 'M-48 24 C-14 2 16 46 48 20']) { stroke(c, d, '#123a2a', 9); stroke(c, d, '#3f8a5a', 3.5); }
    for (const [x, y, k] of [[-30, -28, '#ffdd55'], [-2, -13, '#ff6d74'], [27, -10, '#8fd0ff'], [-28, 17, '#8fd0ff'], [4, 26, '#ffdd55'], [31, 27, '#ff6d74']] as const) { dot(c, x, y, 9, 'rgba(255,240,180,.55)'); dot(c, x, y + 2, 6, k, '#123a2a', 3, 8); }
  },
  block(c, level) { // a block of ice
    shape(c, box(-43, -41, 86, 84, 14), down(c, -41, 43, ...(level > 2 ? ['#8fb0e8', '#3f62b0'] : level > 1 ? ['#c4e4ff', '#6aa8e0'] : ['#e8f8ff', '#a8d8f4'])), '#1c4f7c', 6);
    stroke(c, 'M-30 -28 H6 M-31 -27 V-2', 'rgba(255,255,255,.85)', 6);
    if (level > 1) { shape(c, box(-24, -20, 48, 46, 9), 'rgba(255,255,255,.28)', '#ffffff', 4); stroke(c, 'M10 14 L22 -2', 'rgba(255,255,255,.8)', 5); }
    else stroke(c, 'M-6 -41 L4 -16 L-10 2 L2 18 L-4 43 M4 -16 L24 -6 L43 -10 M-10 2 L-30 12', '#1c4f7c', 4.5);
  },
  cover(c, level) { // snow lying on the sill
    shape(c, box(-48, -48, 96, 96, 14), level > 1 ? '#8db5e4' : '#ffffff', '#7ea6d8', 3);
    if (level > 1) shape(c, ring(9, 37, 43), '#b4d1f2');
    for (const [x, y, r] of [[-34, -35, 6], [35, 34, 7], [34, -37, 4], [-37, 35, 5]]) dot(c, x, y, r, level > 1 ? '#e3f0ff' : '#c9dff7');
    stroke(c, 'M-30 41 q14 -8 30 0 M8 -41 q12 7 24 0', level > 1 ? '#6f98cc' : '#b9d4f2', 4);
  },
  crate(c) { // a wicker hamper
    stroke(c, 'M-24 -36 C-20 -52 20 -52 24 -36', '#7a5224', 7);
    shape(c, box(-45, -36, 90, 79, 11), down(c, -36, 43, '#e8c084', '#b4803f'), '#53330f', 6);
    stroke(c, 'M-40 -23 H40 M-40 29 H40', '#8a5f2a', 4);
    for (const x of [-37, -22, 22, 37]) stroke(c, `M${x} -20 V26`, '#8a5f2a', 4);
  },
  bell(c) { // a sleigh bell on a red strap
    shape(c, box(-13, -46, 26, 22, 6), '#c8303f', '#6e1020', 5);
    dot(c, 0, 4, 34, glow(c, -11, -10, 52, '#fff3b0', '#e9b23a', '#a87212'), '#5a3a0a', 6);
    stroke(c, 'M-33 0 Q0 14 33 0', '#8a5a10', 5);
    stroke(c, 'M-20 24 Q0 12 20 24 M0 18 V36', '#4a2f05', 5.5); shine(c, -14, -14, 7, 10, 0.6, 0.75);
  },
  guest(c) { // a robin, round and hopeful
    stroke(c, 'M-10 34 V46 M10 34 V46', '#7a4a20', 6);
    shape(c, 'M26 6 L47 -8 L42 14 L30 22Z', '#8a6044', '#3b2416', 4);
    dot(c, 0, 4, 34, down(c, -30, 38, '#a87a58', '#7a5238'), '#3b2416', 6);
    dot(c, -3, 11, 23, down(c, -12, 34, '#ff8a48', '#e4502a'), undefined, 0, 22);
    mirrored(c, () => { dot(c, -11, -12, 6, '#fff'); dot(c, -10, -12, 3.5, '#1c100a'); });
    shape(c, 'M-7 -3 L0 9 L7 -3 Q0 -7 -7 -3Z', '#ffc64a', '#8a5a10', 3);
  },
  background(c, w, h) {
    c.fillStyle = down(c, 0, h, '#2c4272', '#5d7cb0', '#a9c4e4', '#cfe0f4'); c.fillRect(0, 0, w, h);
    for (let i = 0; i < 40; i++) dot(c, chance(i) * w, chance(i + 30) * h * 0.4, 0.7 + chance(i + 60) * 1.2, 'rgba(255,255,240,.8)');
    // Roofs and fir trees outside
    for (let i = 0; i * 92 < w + 92; i++) {
      const x = i * 92 + chance(i) * 20, y = h * (0.7 + chance(i + 2) * 0.05), tall = 40 + chance(i + 4) * 36;
      c.fillStyle = '#37507e'; c.fillRect(x - 28, y, 56, h - y);
      const roof = new Path2D(`M${x - 38} ${y + 4} L${x} ${y - tall * 0.6} L${x + 38} ${y + 4}Z`); c.fillStyle = '#f3f8ff'; c.fill(roof);
      c.fillStyle = '#ffd97a'; c.fillRect(x - 14, y + 16, 11, 13); c.fillRect(x + 5, y + 16, 11, 13);
      const t = x + 46; c.fillStyle = '#1f4a52'; c.fill(new Path2D(`M${t} ${y - tall} L${t + 20} ${y + 24} H${t - 20}Z`)); stroke(c, `M${t - 8} ${y - tall * 0.5} L${t} ${y - tall} L${t + 8} ${y - tall * 0.5}`, '#eef6ff', 4);
    }
    // Snow settled, then frost in the corners of the pane
    c.fillStyle = 'rgba(255,255,255,.9)'; const drift = new Path2D(`M0 ${h} V${h * 0.83} C${w * 0.25} ${h * 0.79} ${w * 0.5} ${h * 0.87} ${w} ${h * 0.81} V${h}Z`); c.fill(drift);
    for (const [x, y] of [[0, 0], [w, 0], [0, h - 60], [w, h - 60]]) {
      dot(c, x, y, 150, glow(c, x, y, 150, 'rgba(255,255,255,.55)', 'rgba(255,255,255,0)'));
      for (let i = 0; i < 9; i++) { const a = i * 0.72 + chance(i + x + y), r = 28 + chance(i * 3 + x) * 70; c.save(); c.translate(x + Math.cos(a) * r, y + Math.sin(a) * r); stroke(c, arms(5 + chance(i + y) * 9), 'rgba(255,255,255,.65)', 1.6); c.restore(); }
    }
    // The wooden window frame and sill
    c.fillStyle = '#7a5138'; c.fillRect(0, 0, 8, h); c.fillRect(w - 8, 0, 8, h);
    c.fillStyle = down(c, h - 60, h, '#a9754d', '#6d4530'); c.fillRect(0, h - 56, w, 56); c.fillStyle = '#f7fbff'; c.fillRect(0, h - 62, w, 8);
    for (let i = 0; i < 6; i++) stroke(c, `M${chance(i) * w} ${h - 40 + chance(i + 5) * 32} q40 ${chance(i + 2) * 8 - 4} 90 0`, 'rgba(60,35,20,.35)', 2);
  },
  drift: { count: 18, draw(c, t, n, w, h) { // falling snow
    const y = (chance(n) * h + t * (14 + chance(n + 1) * 20)) % h, x = chance(n + 2) * w + Math.sin(t * 0.6 + n) * 16;
    dot(c, x, y, 1.6 + chance(n + 4) * 2.4, 'rgba(255,255,255,.85)');
  } },
  sound: { wave: 'sine', root: 523.3, scale: [0, 2, 4, 7, 9], length: 0.4, bend: 1, echo: 0.2, noise: 0.25 },
};
