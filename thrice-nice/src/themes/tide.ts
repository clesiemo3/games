import type { Theme } from './theme.ts';
import { box, chance, clipped, dot, down, glow, mirrored, ring, shape, shine, stroke, TAU } from './kit.ts';
const FAN = 'M-12 33 C-30 26 -46 4 -42 -12 C-40 -22 -31 -21 -29 -25 C-25 -34 -16 -31 -12 -34 C-6 -40 6 -40 12 -34 C16 -31 25 -34 29 -25 C31 -21 40 -22 42 -12 C46 4 30 26 12 33Z';
const FISH = 'M-43 -20 C-32 -17 -27 -10 -22 -6 C-12 -24 6 -29 20 -24 C36 -18 44 -6 44 1 C44 9 34 21 20 26 C6 30 -12 24 -22 9 C-27 13 -32 20 -43 23 C-39 9 -39 -7 -43 -20Z';
const GLASS = 'M-14 -40 C-4 -45 20 -38 31 -28 C41 -19 43 10 37 21 C31 33 8 42 -6 40 C-22 38 -39 24 -41 10 C-43 -6 -27 -34 -14 -40Z';
const star = () => { // a soft five-pointed star
  const p = new Path2D(), at = (a: number, r: number): [number, number] => [Math.sin(a) * r, -Math.cos(a) * r + 3];
  p.moveTo(...at(-0.16, 42));
  for (let i = 0; i < 5; i++) { const a = i / 5 * TAU, b = a + TAU / 10; p.quadraticCurveTo(...at(a, 49), ...at(a + 0.16, 42)); p.quadraticCurveTo(...at(b, 14), ...at(a + TAU / 5 - 0.16, 42)); }
  p.closePath(); return p;
};

export const tide: Theme = {
  id: 'tide', name: 'Tide Pool', blurb: 'Shells and sea glass in clear water',
  css: { ink: '#0d4257', soft: '#48798a', paper: '#f4fdfb', paper2: '#d5f1ee', line: '#9ed5d5', accent: '#f26b4e', accentInk: '#ffffff', sky: '#7fd9dc', text: '#0b3a4d', shade: 'rgba(5,60,80,.3)' },
  board: { edge: '#e9fbf8', a: '#c3ecec', b: '#aee1e4', rim: '#2b8ea0' },
  pieces: [
    { name: 'scallop', many: 'scallops', color: '#ff7f93', draw(c) {
      shape(c, 'M-20 27 L-17 40 H17 L20 27Z', '#ffb0a8', '#8a2343', 6);
      shape(c, FAN, down(c, -38, 34, '#ffc6c4', '#ff8095', '#e4527a'), '#8a2343', 6);
      clipped(c, FAN, () => stroke(c, 'M-6 34 L-26 -30 M6 34 L26 -30 M0 34 V-40 M-10 32 L-44 -14 M10 32 L44 -14', '#d9486f', 4));
      stroke(c, 'M-34 -9 Q-32 -15 -29 -16 M-17 -25 Q-14 -28 -11 -28', '#fff', 4.5);
    } },
    { name: 'starfish', many: 'starfish', color: '#ff9a2e', draw(c) {
      shape(c, star(), glow(c, 0, 0, 48, '#ffd873', '#ff9f38', '#f0761d'), '#8a3a0c', 6);
      for (let i = 0; i < 5; i++) for (const r of [13, 23, 32]) dot(c, Math.sin(i / 5 * TAU) * r, -Math.cos(i / 5 * TAU) * r + 3, 4.6 - r * 0.06, '#ffeaa8');
      dot(c, -6, 1, 2.4, '#5d2608'); dot(c, 6, 1, 2.4, '#5d2608'); stroke(c, 'M-4 8 Q0 12 4 8', '#5d2608', 2.8);
    } },
    { name: 'sea glass', many: 'sea glass', color: '#2fc07f', draw(c) {
      shape(c, GLASS, down(c, -40, 40, '#b8f7cf', '#45cf92', '#149a6c'), '#0c5b46', 6);
      clipped(c, GLASS, () => { shape(c, 'M-34 -34 L-6 -44 L-28 44 L-52 30Z', 'rgba(255,255,255,.3)'); shape(c, 'M6 -50 L16 -48 L-8 50 L-18 48Z', 'rgba(255,255,255,.22)'); stroke(c, 'M33 -16 C37 8 32 24 4 34', 'rgba(5,95,72,.35)', 7); });
      stroke(c, 'M-28 -9 C-25 -21 -18 -30 -10 -33', '#fff', 5);
    } },
    { name: 'sea urchin', many: 'sea urchins', color: '#8f5be0', draw(c) {
      shape(c, ring(15, 28, 46, true), down(c, -44, 44, '#a06cf0', '#6334b8'), '#331468', 5);
      dot(c, 0, 0, 26, glow(c, -7, -9, 36, '#d2adff', '#9560e6', '#6c3bc2'), '#47208c', 3);
      for (let i = 0; i < 6; i++) for (const r of [11, 19]) dot(c, Math.sin(i / 6 * TAU + r) * r, Math.cos(i / 6 * TAU + r) * r, 2.6, '#ead8ff');
      dot(c, 0, 0, 3.6, '#ead8ff');
    } },
    { name: 'moon snail', many: 'moon snails', color: '#f7e2a8', draw(c) {
      const shell = 'M38 32 C20 42 -8 42 -24 32 C-46 18 -46 -14 -26 -30 C-6 -45 26 -38 34 -16 C38 -4 34 6 28 11 C36 14 43 24 38 32Z';
      shape(c, shell, down(c, -40, 40, '#fffbe4', '#f6dd98', '#d8a95c'), '#6b4424', 6);
      clipped(c, shell, () => { for (const d of ['M-42 -20 L-22 -8', 'M-24 -40 L-12 -20', 'M6 -44 L3 -22', 'M34 -30 L17 -14', 'M-46 12 L-24 8', 'M-30 38 L-15 19']) stroke(c, d, '#c9834a', 6); });
      stroke(c, 'M28 11 C18 26 -12 25 -20 8 C-27 -8 -12 -25 4 -22 C19 -19 21 -1 10 5 C1 10 -9 3 -6 -5 C-4 -10 2 -11 5 -7', '#7a4d29', 5);
      stroke(c, 'M22 31 Q31 32 34 26', '#a8683a', 4);
    } },
    { name: 'little fish', many: 'little fish', color: '#2f8fe8', draw(c) {
      shape(c, 'M-2 -21 C4 -39 20 -40 27 -36 C22 -30 24 -24 22 -20Z', '#1f6fd0', '#0c3270', 6);
      shape(c, FISH, down(c, -28, 28, '#7cc8ff', '#2f8fe8', '#1c62bd'), '#0c3270', 6);
      clipped(c, FISH, () => { stroke(c, 'M-4 -30 Q8 0 -4 30', '#ffe07a', 8); stroke(c, 'M-22 -20 Q-14 0 -22 22', '#ffe07a', 6); });
      stroke(c, 'M8 6 Q2 13 -4 10', '#0c3270', 3.5);
      dot(c, 26, -5, 7, '#fff'); dot(c, 28, -5, 3.8, '#0c2347'); dot(c, 29.5, -6.5, 1.3, '#fff'); stroke(c, 'M37 9 Q33 13 29 11', '#0c3270', 3);
    } },
  ],
  words: {
    zip: 'Swift Current', puff: 'Big Splash', wild: 'Rainbow Pearl', cover: 'sand', block: 'barnacle rocks', lock: 'seaweed', item: 'message bottle', items: 'message bottles',
    crates: 'sand pails', bells: "ship's bells", guests: 'little crabs', spots: 'rock pools', belt: 'the current', fill: 'Fill the sand pails', ring: "Ring the ship's bells", catch: 'Send the crabs home', serve: 'Fill the rock pools',
    uncover: 'Wash away the sand', unblock: 'Break the barnacle rocks', bring: 'Float the bottles down to the beach',
    chapters: ['Low Tide', 'Sandy Shallows', 'Barnacle Point', 'Seaweed Bay', 'High Tide', 'Pail and Spade', 'Boardwalk', 'The Current', 'Long Jetty', 'Crab Cove', 'Kelp Forest', 'Ship Bells', 'Coral Garden', 'The Deep Blue'],
    cheers: ['Splish!', 'Swell!', 'Splendid!', 'Making waves!', 'Sea-sational!'], mix: 'The tide turns', win: 'High tide!', lose: 'The tide went out',
  },
  zip(c) { // a rushing current
    shape(c, 'M-49 0 L-34 -22 Q-17 -12 0 -20 T34 -22 L49 0 L34 22 Q17 12 0 20 T-34 22Z', down(c, -22, 22, '#ffffff', '#8fe6f5', '#35b2d6'), '#0f5d80', 5);
    stroke(c, 'M-30 -11 Q-15 -3 0 -10 T30 -11 M-30 12 Q-15 4 0 11 T30 12', '#fff', 4);
  },
  puff(c) { // foam
    shape(c, ring(8, 36, 45, false, 0.3), down(c, -46, 46, '#ffffff', '#d3f6fb', '#86d9e8'), '#1b7d9c', 5);
    for (const [x, y, r] of [[-31, -25, 6], [32, -23, 5], [30, 28, 7], [-30, 29, 5], [0, -39, 4], [1, 40, 4]]) { dot(c, x, y, r, 'rgba(255,255,255,.9)', '#49b6cf', 2.5); }
  },
  wild(c) { // a pearl in its shell
    shape(c, ring(11, 37, 45), down(c, -45, 45, '#4c5f86', '#273457'), '#131b36', 6);
    dot(c, 0, 0, 32, '#f3e6f2', '#8a9cc4', 3);
    ['#ff7f93', '#ff9a2e', '#f7e2a8', '#2fc07f', '#2f8fe8', '#8f5be0'].forEach((k, i) => { const p = new Path2D(); p.arc(0, 0, 27, i / 6 * TAU, (i + 1) / 6 * TAU); c.lineCap = 'butt'; c.strokeStyle = k; c.lineWidth = 7; c.stroke(p); });
    dot(c, 0, 0, 21, glow(c, -7, -8, 32, '#ffffff', '#f4e4ff', '#a9c8ee'), '#5f6fa0', 2.5); shine(c, -8, -9, 6, 4, -0.7, 1);
  },
  item(c) { // a bottle with a note
    c.rotate(0.32);
    shape(c, box(-8, -47, 16, 15, 4), '#c98d55', '#573418', 5);
    const glass = 'M-9 -35 H9 V-22 C9 -14 23 -12 23 2 V32 Q23 42 13 42 H-13 Q-23 42 -23 32 V2 C-23 -12 -9 -14 -9 -22Z';
    shape(c, glass, 'rgba(190,245,225,.92)', '#125a58', 6);
    c.save(); c.rotate(-0.15); shape(c, box(-13, -3, 26, 36, 4), '#fff2cf', '#a9783f', 3.5); stroke(c, 'M-7 6 H7 M-7 13 H7 M-7 20 H3', '#c08e54', 2.8); c.restore();
    dot(c, 4, 26, 4.5, '#e2435a'); stroke(c, 'M-16 4 V28', 'rgba(255,255,255,.9)', 4.5);
  },
  lock(c) { // wrapped in seaweed
    for (const [d, k] of [['M-46 -30 Q-20 -46 -4 -14 T46 22', '#3f9e4d'], ['M46 -34 Q22 -40 8 -8 T-44 34', '#6cc04a'], ['M-14 48 Q-26 20 0 2 T16 -48', '#2f8748']] as const) { stroke(c, d, '#124a2e', 14); stroke(c, d, k, 9); stroke(c, d, 'rgba(230,255,170,.55)', 2.5); }
    for (const [x, y] of [[-24, -31], [29, 13], [-29, 24], [27, -31]]) dot(c, x, y, 5.5, '#c6e36b', '#124a2e', 3.5);
  },
  block(c, level) { // a rock with barnacles
    const rock = 'M-41 30 C-48 6 -36 -26 -18 -36 C2 -46 30 -38 39 -16 C46 4 46 24 38 33 C24 44 -28 44 -41 30Z';
    shape(c, rock, level > 2 ? '#54607c' : down(c, -40, 40, '#a7b4bd', '#6f8292', '#50616f'), '#22323e', 6);
    stroke(c, 'M-26 -20 Q-14 -31 2 -32', 'rgba(255,255,255,.5)', 5);
    if (level > 1) for (const [x, y, r] of [[-19, 1, 13], [13, -13, 12], [15, 18, 14], [-12, 27, 8]]) { dot(c, x, y, r, '#f6ead4', '#5c4a3a', 4); for (let i = 0; i < 6; i++) { const a = i / 6 * TAU; stroke(c, `M${x + Math.cos(a) * r * 0.5} ${y + Math.sin(a) * r * 0.5} L${x + Math.cos(a) * r * 0.9} ${y + Math.sin(a) * r * 0.9}`, '#bda88a', 2.2); } dot(c, x, y, r * 0.4, '#5c4a3a'); }
    else stroke(c, 'M2 -30 L-4 -12 L8 0 L-3 14 L3 32 M8 0 L25 6 M-4 -12 L-20 -6', '#22323e', 5);
  },
  cover(c, level) {
    shape(c, box(-49, -49, 98, 98, 14), level > 1 ? '#dba552' : '#f3d795');
    for (const y of [-30, 0, 30]) stroke(c, `M-38 ${y} q12 -8 25 0 t25 0 t24 0`, level > 1 ? '#b87f33' : '#e2ba69', level > 1 ? 6 : 4);
    for (let i = 0; i < 8; i++) dot(c, -42 + chance(i) * 84, -42 + chance(i + 20) * 84, 2, level > 1 ? '#f5d694' : '#fff2cb');
  },
  crate(c) { // a sand pail
    stroke(c, 'M-38 -30 C-34 -52 34 -52 38 -30', '#c23c55', 7);
    shape(c, 'M-44 -30 H44 L34 42 Q0 50 -34 42Z', down(c, -30, 46, '#ff9aa6', '#ee5a72'), '#7a1f34', 6);
    shape(c, box(-48, -38, 96, 13, 6), '#ffd1d6', '#7a1f34', 5);
  },
  bell(c) { // a ship's bell
    shape(c, box(-30, -44, 60, 11, 5), '#9a6a3c', '#3f2410', 5);
    stroke(c, 'M0 -34 V-28', '#6d4712', 8);
    shape(c, 'M0 -30 C24 -30 22 -4 27 10 C30 20 40 22 40 31 H-40 C-40 22 -30 20 -27 10 C-22 -4 -24 -30 0 -30Z', down(c, -30, 31, '#ffeeb0', '#e8a93a', '#a96c17'), '#5a3a0a', 6);
    stroke(c, 'M-31 20 H31', '#8a5a10', 4); dot(c, 0, 37, 8, '#c9861a', '#5a3a0a', 4); shine(c, -13, -8, 5, 12, 0.15, 0.7);
  },
  guest(c) { // a little crab
    mirrored(c, () => {
      stroke(c, 'M-24 14 L-42 18 L-44 30 M-20 24 L-32 36 L-30 45 M-24 2 L-40 -4', '#7c1d18', 7);
      shape(c, 'M-24 -14 C-46 -14 -50 -36 -36 -44 L-34 -30 L-24 -42 C-12 -32 -14 -16 -24 -14Z', '#ff6a4d', '#7c1d18', 5);
      dot(c, -10, -18, 8, '#fff', '#7c1d18', 4); dot(c, -9, -18, 4, '#2a0d0a');
    });
    dot(c, 0, 12, 31, down(c, -12, 36, '#ff8e6a', '#e8432f'), '#7c1d18', 6, 24);
    stroke(c, 'M-9 16 Q0 25 9 16', '#5a120e', 4.5);
  },
  background(c, w, h) {
    c.fillStyle = down(c, 0, h, '#c8f5ee', '#74d6dc', '#3bb0c6', '#2b93b4'); c.fillRect(0, 0, w, h);
    c.save(); c.globalAlpha = 0.24; // light through the water
    for (let i = 0; i < 26; i++) { const x = chance(i) * w, y = chance(i + 40) * h * 0.85, r = 26 + chance(i + 80) * 42; stroke(c, `M${x - r} ${y} Q${x - r * 0.4} ${y - r * 0.55} ${x} ${y - r * 0.1} T${x + r} ${y - r * 0.1} Q${x + r * 0.6} ${y + r * 0.5} ${x} ${y + r * 0.42} T${x - r} ${y}Z`, '#ffffff', 3); }
    c.restore();
    const sand = new Path2D(); sand.moveTo(0, h); sand.lineTo(0, h - 74); sand.bezierCurveTo(w * 0.3, h - 108, w * 0.6, h - 34, w, h - 82); sand.lineTo(w, h); sand.closePath();
    c.fillStyle = down(c, h - 100, h, '#fbe6b4', '#e9c67f'); c.fill(sand);
    for (let i = 0; i < 40; i++) dot(c, chance(i + 7) * w, h - chance(i + 17) * 54, 1.4, '#cfa35c');
    for (const [x, r, tone] of [[-8, 60, '#4b7f8f'], [w + 6, 74, '#417385'], [w * 0.86, 36, '#5c93a0']] as const) { dot(c, x, h - 8, r, tone, undefined, 0, r * 0.72); dot(c, x - r * 0.2, h - 8 - r * 0.36, r * 0.4, 'rgba(255,255,255,.14)', undefined, 0, r * 0.16); }
    for (let i = 0; i < 9; i++) { const x = i < 5 ? 6 + i * 11 : w - 6 - (i - 5) * 12, t = 86 + chance(i) * 74; stroke(c, `M${x} ${h + 6} q-12 ${-t * 0.3} 0 ${-t * 0.5} t0 ${-t * 0.5}`, i % 2 ? '#2f9d6c' : '#52b86a', 7); }
  },
  drift: { count: 12, draw(c, t, n, w, h) { // bubbles
    const y = h - (chance(n) * h + t * (14 + chance(n + 1) * 18)) % h, x = chance(n + 2) * w + Math.sin(t * 0.9 + n) * 9, r = 2.5 + chance(n + 3) * 5;
    dot(c, x, y, r, 'rgba(255,255,255,.18)', 'rgba(255,255,255,.55)', 1.4); dot(c, x - r * 0.3, y - r * 0.3, r * 0.25, 'rgba(255,255,255,.9)');
  } },
  sound: { wave: 'sine', root: 440, scale: [0, 2, 4, 7, 9], length: 0.2, bend: 1.7, echo: 0.1, noise: 0.35 },
};
