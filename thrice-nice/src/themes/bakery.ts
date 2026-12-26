import type { Theme } from './theme.ts';
import { box, chance, clipped, dot, down, glow, mirrored, ring, shape, shine, stroke, TAU } from './kit.ts';
const HEART = 'M0 38 C-20 24 -42 8 -40 -14 C-38 -36 -10 -38 0 -18 C10 -38 38 -36 40 -14 C42 8 20 24 0 38Z';
const CRESCENT = 'M-43 20 C-46 -14 -24 -35 0 -35 C24 -35 46 -14 43 20 C42 30 31 31 27 22 C22 9 12 4 0 4 C-12 4 -22 9 -27 22 C-31 31 -42 30 -43 20Z';
const SPRINKLES = ['#ffd166', '#7fd8be', '#ff8fab', '#8ecae6', '#ffffff'];

export const bakery: Theme = {
  id: 'bakery', name: 'Bakery Window', blurb: 'Warm pastries on a marble counter',
  css: { ink: '#5a2f2a', soft: '#96655a', paper: '#fffaf1', paper2: '#fbe9d8', line: '#ecc9ae', accent: '#d9466f', accentInk: '#ffffff', sky: '#f7d9c4', text: '#5a2f2a', shade: 'rgba(90,40,30,.28)' },
  board: { edge: '#fffaf1', a: '#fdf1e2', b: '#f8e4d0', rim: '#c98b62' },
  pieces: [
    { name: 'croissant', many: 'croissants', color: '#f0a63c', draw(c) {
      c.translate(0, 3);
      shape(c, CRESCENT, down(c, -36, 28, '#ffd27a', '#f0a03a', '#cf7420'), '#8f4a14', 6);
      clipped(c, CRESCENT, () => {
        for (const d of ['M-15 -38 C-21 -20 -17 -6 -10 8', 'M15 -38 C21 -20 17 -6 10 8', 'M-37 -20 C-34 -6 -28 6 -20 14', 'M37 -20 C34 -6 28 6 20 14']) stroke(c, d, '#b8621b', 4);
        stroke(c, 'M-8 -27 Q0 -30 8 -27', '#fff0c2', 5); stroke(c, 'M-28 -18 Q-25 -22 -22 -24', '#fff0c2', 5); stroke(c, 'M24 -23 Q27 -21 29 -17', '#ffe7ae', 4);
      });
    } },
    { name: 'cupcake', many: 'cupcakes', color: '#f47aa5', draw(c) {
      const cup = 'M-26 8 L26 8 L19 39 Q0 44 -19 39Z', top = 'M-34 12 C-44 2 -36 -13 -25 -12 C-27 -25 -16 -30 -9 -27 C-6 -38 6 -38 9 -27 C17 -30 27 -25 25 -12 C36 -13 44 2 34 12 C24 18 -24 18 -34 12Z';
      c.translate(0, 2);
      shape(c, cup, '#fff3d9', '#8c2f55', 6);
      clipped(c, cup, () => { for (let x = -30; x < 34; x += 12) shape(c, `M${x} 0 h6 L${x * 0.72 + 5} 46 h-5Z`, '#8fd3c8'); });
      shape(c, top, down(c, -36, 16, '#ffc2d8', '#f67fa9', '#dd5488'), '#8c2f55', 6);
      stroke(c, 'M-24 -8 Q0 4 25 -10', '#e0608f', 4); stroke(c, 'M-14 -25 Q0 -16 12 -25', '#e0608f', 3.5);
      shine(c, -22, 0, 7, 3.5);
      dot(c, 1, -37, 7.5, '#e02f3f', '#7d1730', 4); shine(c, -1, -40, 2.4, 1.6, 0, 0.9);
    } },
    { name: 'macaron', many: 'macarons', color: '#5cc9a0', draw(c) {
      const top = 'M-40 -5 C-42 -34 -18 -36 0 -36 C18 -36 42 -34 40 -5 Q0 2 -40 -5Z', low = 'M-40 12 Q0 20 40 12 C41 32 22 36 0 36 C-22 36 -41 32 -40 12Z';
      shape(c, low, down(c, 10, 36, '#6fd3ab', '#36a67c'), '#1d6b53', 6);
      shape(c, box(-37, -6, 74, 20, 9), '#fff6e3', '#1d6b53', 5);
      shape(c, top, down(c, -36, 0, '#b4f0d6', '#5cc9a0', '#3fb288'), '#1d6b53', 6);
      for (let i = 0; i < 9; i++) { dot(c, -34 + i * 8.5, -4 + Math.sin(i / 8 * Math.PI) * 3, 4.4, '#8fe3c2'); dot(c, -33 + i * 8.2, 13 + Math.sin(i / 8 * Math.PI) * 3, 3.6, '#5cc9a0'); }
      shine(c, -17, -25, 12, 4.5, -0.25);
    } },
    { name: 'berry tart', many: 'berry tarts', color: '#5b7be0', draw(c) {
      shape(c, ring(10, 35, 42), down(c, -42, 42, '#f8cf8e', '#d9943f'), '#7a4513', 6);
      dot(c, 0, 0, 31, '#fff2cf', '#c17f33', 3);
      for (const [x, y] of [[0, -18], [17, -5], [11, 15], [-11, 15], [-17, -5], [0, 1]]) {
        dot(c, x, y, 11, glow(c, x - 3, y - 4, 15, '#93adff', '#4d6bd8', '#2f3f9c'), '#27327f', 2.5);
        shine(c, x - 4, y - 5, 3, 2, -0.6, 0.8);
        stroke(c, `M${x - 1} ${y + 2} l4 0 m-2 -2 l0 4`, '#27327f', 1.8);
      }
    } },
    { name: 'jam heart', many: 'jam hearts', color: '#e2344a', draw(c) {
      shape(c, HEART, down(c, -34, 38, '#ffe0a6', '#eab163'), '#8a4a1c', 6);
      c.save(); c.translate(0, -1); c.scale(0.72, 0.72); shape(c, HEART, down(c, -30, 38, '#ff6d74', '#dd2843', '#a80f35'), '#b86a2a', 4); c.restore();
      shine(c, -17, -13, 7, 4, -0.7, 0.75); shine(c, 13, -15, 3.5, 2.4, 0.5, 0.6);
      for (const [x, y] of [[-33, -6], [33, -6], [-22, 20], [22, 20]]) dot(c, x, y, 1.8, '#c4803a');
    } },
    { name: 'doughnut', many: 'doughnuts', color: '#7c4a3a', draw(c) {
      const hole = new Path2D(); hole.arc(0, 0, 41, 0, TAU); hole.arc(0, 0, 11, 0, TAU, true);
      shape(c, hole, down(c, -40, 41, '#f3b765', '#d48936'), '#45211a', 6);
      const ice = new Path2D(ring(9, 33, 36, false, 0.2)); ice.moveTo(15, 0); ice.arc(0, 0, 15, 0, TAU, true);
      c.fillStyle = down(c, -36, 36, '#9a5a48', '#6b3529', '#54261f'); c.fill(ice, 'evenodd');
      for (let i = 0; i < 14; i++) { const a = i * 2.4, r = 20 + (i * 7) % 11; c.save(); c.translate(Math.cos(a) * r, Math.sin(a) * r); c.rotate(a * 3); shape(c, box(-4.5, -1.8, 9, 3.6, 1.8), SPRINKLES[i % 5]); c.restore(); }
      stroke(c, 'M-27 -14 A31 31 0 0 1 -12 -28', 'rgba(255,255,255,.45)', 4);
    } },
  ],
  words: {
    zip: 'Rolling Pin', puff: 'Cream Swirl', wild: 'Party Cake', cover: 'spilt icing', block: 'cookie tins', lock: 'ribbons', item: 'gift box', items: 'gift boxes',
    crates: 'order boxes', bells: 'counter bells', guests: 'mice', spots: 'cake plates', belt: 'the cake trolley', fill: 'Fill the order boxes', ring: 'Ring the counter bells', catch: 'Show the mice out', serve: 'Fill the cake plates',
    uncover: 'Wipe up the icing', unblock: 'Open the cookie tins', bring: 'Bring gift boxes to the counter',
    chapters: ['First Batch', 'Icing Hour', 'Tins and Boxes', 'Ribbon Orders', 'The Wedding Cake', 'Order Window', 'Market Day', 'The Cake Trolley', 'Late Shift', 'Pantry Mice', 'Flour Store', 'Ring for Service', 'High Tea', 'The Grand Banquet'],
    cheers: ['Tasty!', 'Fresh!', 'Scrumptious!', 'Baker\u2019s dozen!', 'Showstopper!'], mix: 'Stirring the bowl', win: 'Order ready!', lose: 'The oven timer rang',
  },
  zip(c) { // a rolling pin
    shape(c, box(-49, -6, 98, 12, 6), '#d9704f', '#6b3216', 5);
    shape(c, box(-36, -21, 72, 42, 11), down(c, -21, 21, '#ffe0ae', '#e9ae66', '#bd7b38'), '#6b3216', 5);
    stroke(c, 'M-28 -13 H28', 'rgba(255,255,255,.7)', 4);
  },
  puff(c) { // whipped cream
    shape(c, ring(9, 38, 45), down(c, -46, 46, '#ffffff', '#fff3e6', '#f3cfd6'), '#b5657c', 5);
    c.globalAlpha = 0.6; for (let i = 0; i < 9; i++) { const a = i / 9 * TAU; stroke(c, `M${Math.cos(a) * 42} ${Math.sin(a) * 42} Q${Math.cos(a + 0.45) * 36} ${Math.sin(a + 0.45) * 36} ${Math.cos(a + 0.5) * 24} ${Math.sin(a + 0.5) * 24}`, '#f0a9bb', 3); } c.globalAlpha = 1;
  },
  wild(c) { // a cake with a slice of every colour
    const colors = ['#f0a63c', '#f47aa5', '#5cc9a0', '#5b7be0', '#e2344a', '#8a5344'];
    shape(c, ring(12, 39, 45), '#ffffff', '#8c2f55', 6);
    colors.forEach((k, i) => { const p = new Path2D(); p.moveTo(0, 0); p.arc(0, 0, 34, i / 6 * TAU, (i + 1) / 6 * TAU); p.closePath(); shape(c, p, k, '#fff', 3); });
    for (let i = 0; i < 6; i++) { const a = (i + 0.5) / 6 * TAU; dot(c, Math.cos(a) * 25, Math.sin(a) * 25, 4.5, '#fff'); }
    dot(c, 0, 0, 13, '#fff', '#f0b7c8', 3); dot(c, 0, -1, 8, '#e02f3f', '#7d1730', 3); shine(c, -3, -4, 2.6, 1.8, 0, 0.9);
  },
  item(c) { // a gift box with a bow
    shape(c, box(-38, -14, 76, 52, 6), down(c, -14, 38, '#ffffff', '#ffd9e4'), '#8c2f55', 6);
    shape(c, box(-42, -22, 84, 17, 5), '#ff9dbb', '#8c2f55', 5);
    shape(c, box(-7, -22, 14, 60, 1), '#d9466f');
    mirrored(c, () => { shape(c, 'M0 -22 C-10 -44 -34 -44 -30 -30 C-28 -22 -12 -20 0 -22Z', '#d9466f', '#7d1f43', 4); });
    dot(c, 0, -24, 6.5, '#f0688e', '#7d1f43', 3.5);
  },
  lock(c) { // tied up with ribbon
    for (const s of [1, -1]) { stroke(c, `M${-44 * s} -44 L${44 * s} 44`, '#8d1c43', 13); stroke(c, `M${-44 * s} -44 L${44 * s} 44`, '#f2557f', 8); }
    mirrored(c, () => shape(c, 'M0 0 C-10 -16 -26 -14 -24 0 C-26 14 -10 16 0 0Z', '#ff7a9d', '#8d1c43', 5)); dot(c, 0, 0, 6, '#ffb3c8', '#8d1c43', 4);
  },
  block(c, level) { // a cookie tin, dented once hit
    const y = level > 1 ? 0 : 5, blue = level > 2 ? ['#8d7bd8', '#5a489f'] : ['#69b7c9', '#33788f'];
    shape(c, box(-41, -20 + y, 82, 60 - y, 9), down(c, -20, 40, ...blue), '#1f4552', 6);
    shape(c, box(-33, -4 + y, 66, 30, 6), '#fff4dc', '#2a6274', 3);
    dot(c, 0, 11 + y, 10, '#e3a95c', '#8a5320', 3.5); for (const [a, b] of [[-3, 8], [4, 10], [0, 15]]) dot(c, a, b + y, 1.9, '#5b2e18');
    if (level > 1) { shape(c, box(-45, -36, 90, 20, 8), down(c, -36, -16, '#ffe08a', '#e2a63a'), '#6d4712', 6); stroke(c, 'M-34 -29 H20', 'rgba(255,255,255,.75)', 4); }
    else { c.save(); c.rotate(-0.16); shape(c, box(-43, -39, 84, 16, 7), down(c, -39, -23, '#ffe08a', '#d99a30'), '#6d4712', 5); c.restore(); stroke(c, 'M22 24 l6 -9 l-7 -6 l6 -8', '#1f4552', 3.5); }
  },
  cover(c, level) { // icing on the counter
    shape(c, box(-49, -49, 98, 98, 14), level > 1 ? '#9b6bd1' : '#cfb0ee');
    if (level > 1) shape(c, ring(8, 36, 43), '#b98be6');
    for (const [x, y, r] of [[-34, -36, 5], [36, 33, 6], [35, -38, 3.5], [-38, 36, 4]]) dot(c, x, y, r, level > 1 ? '#d8b8f7' : '#ead9fb');
  },
  crate(c) { // a box from the bakery, waiting for one thing
    shape(c, box(-44, -38, 88, 82, 10), down(c, -38, 44, '#f6c98a', '#d99a55'), '#6d4218', 6);
    shape(c, box(-47, -46, 94, 16, 6), '#ffd9a4', '#6d4218', 5);
    stroke(c, 'M-34 -38 H34', '#d9466f', 5);
  },
  bell(c) { // the bell on the counter
    shape(c, box(-44, 24, 88, 16, 7), '#8a5a38', '#43240f', 5);
    shape(c, 'M-38 24 C-38 -4 -20 -24 0 -24 C20 -24 38 -4 38 24Z', down(c, -24, 24, '#fff0a8', '#f0b93a', '#c9861a'), '#6d4712', 6);
    dot(c, 0, -31, 8, '#f0b93a', '#6d4712', 4); shine(c, -18, -2, 6, 12, 0.6, 0.7);
  },
  guest(c) { // a mouse who wandered in
    stroke(c, 'M24 24 C50 30 50 6 40 2', '#8d6f74', 7);
    for (const s of [-1, 1]) { dot(c, s * 24, -26, 19, '#c9b2b0', '#4c343a', 6); dot(c, s * 24, -26, 9, '#ffadbc'); }
    dot(c, 0, 8, 34, down(c, -24, 42, '#e4d4d0', '#bba2a2'), '#4c343a', 6, 32);
    mirrored(c, () => { dot(c, -13, 2, 5.5, '#2e1a22'); dot(c, -14.5, 0, 1.8, '#fff'); stroke(c, 'M-12 20 L-38 16 M-12 24 L-36 30', '#4c343a', 3); });
    dot(c, 0, 17, 6.5, '#f0607f', '#7d1f43', 3);
  },
  background(c, w, h) {
    c.fillStyle = down(c, 0, h, '#fbe6d2', '#f6cfb8', '#eab399'); c.fillRect(0, 0, w, h);
    for (let x = 0; x < w; x += 44) { c.fillStyle = 'rgba(255,255,255,.2)'; c.fillRect(x, 0, 22, h); }
    // Shelves of bread, softly out of focus
    for (const [n, y] of [0.3, 0.52, 0.74].entries()) {
      for (let i = 0; i * 54 < w + 40; i++) {
        const x = i * 54 + (n % 2) * 24, r = 17 + chance(i + n * 9) * 8, tone = ['#e0a46f', '#d98e6b', '#e7b987'][Math.floor(chance(i * 3 + n) * 3)];
        c.globalAlpha = 0.45; dot(c, x, h * y - r * 0.7, r * 1.25, tone, undefined, 0, r); stroke(c, `M${x - 8} ${h * y - r * 1.3} l5 9 M${x + 3} ${h * y - r * 1.4} l5 9`, '#f8dcb9', 3); c.globalAlpha = 1;
      }
      c.fillStyle = '#cf9269'; c.fillRect(0, h * y, w, 9); c.fillStyle = 'rgba(120,60,30,.18)'; c.fillRect(0, h * y + 9, w, 7);
    }
    // Awning
    const n = Math.ceil(w / 46), s = w / n;
    for (let i = 0; i < n; i++) {
      const p = new Path2D(); p.moveTo(i * s, 0); p.lineTo((i + 1) * s, 0); p.lineTo((i + 1) * s, 34); p.arc((i + 0.5) * s, 34, s / 2, 0, Math.PI); p.closePath();
      c.save(); c.shadowColor = 'rgba(110,40,30,.3)'; c.shadowBlur = 10; c.shadowOffsetY = 4; c.fillStyle = i % 2 ? '#fff6ea' : '#e8708e'; c.fill(p); c.restore();
    }
    c.fillStyle = down(c, h - 70, h, '#fff8ef', '#f1ddcd'); c.fillRect(0, h - 64, w, 64); c.fillStyle = '#d9b59c'; c.fillRect(0, h - 66, w, 5);
    for (let i = 0; i < 7; i++) stroke(c, `M${chance(i) * w} ${h - 55 + chance(i + 5) * 40} q30 ${chance(i + 2) * 20 - 10} 70 ${chance(i + 3) * 16}`, 'rgba(190,160,150,.35)', 2);
  },
  drift: { count: 14, draw(c, t, n, w, h) { // sugar dust in the light
    const y = (chance(n) * h + t * (6 + chance(n + 1) * 9)) % h, x = (chance(n + 2) * w + Math.sin(t * 0.4 + n) * 18);
    dot(c, x, y, 1.4 + chance(n + 4) * 2, `rgba(255,255,255,${0.35 + Math.sin(t + n) * 0.2})`);
  } },
  sound: { wave: 'triangle', root: 392, scale: [0, 2, 4, 7, 9], length: 0.26, bend: 1, echo: 0, noise: 0.5 },
};
