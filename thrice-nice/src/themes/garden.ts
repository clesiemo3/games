import type { Theme } from './theme.ts';
import { box, chance, clipped, dot, down, glow, mirrored, ring, shape, shine, stroke, TAU } from './kit.ts';
const LANTERN = 'M0 41 C-10 30 -36 20 -36 -4 C-36 -24 -18 -31 0 -31 C18 -31 36 -24 36 -4 C36 20 10 30 0 41Z';
const BELL = 'M0 -35 C22 -35 24 -12 28 6 C31 17 40 23 40 29 C32 35 25 27 19 33 C12 40 6 31 0 37 C-6 31 -12 40 -19 33 C-25 27 -32 35 -40 29 C-40 23 -31 17 -28 6 C-24 -12 -22 -35 0 -35Z';

export const garden: Theme = {
  id: 'garden', name: 'Night Garden', blurb: 'Moths and moonflowers after dark',
  css: { ink: '#efeaff', soft: '#b3addc', paper: '#2b2a5c', paper2: '#3a3876', line: '#5450a0', accent: '#ffd97a', accentInk: '#2b2350', sky: '#1a1a42', text: '#f4f0ff', shade: 'rgba(5,5,30,.5)' },
  board: { edge: '#3f3d80', a: '#25285a', b: '#2d3068', rim: '#141538' },
  pieces: [
    { name: 'luna moth', many: 'luna moths', color: '#a6e36b', draw(c) {
      stroke(c, 'M-4 -20 Q-10 -36 -19 -37 M4 -20 Q10 -36 19 -37', '#e9f7c8', 4);
      mirrored(c, () => {
        shape(c, 'M-3 2 C-20 -2 -33 8 -27 22 C-24 30 -25 36 -19 42 C-13 36 -15 28 -7 20Z', down(c, 0, 42, '#a8dd76', '#6fb85a'), '#23582f', 6);
        shape(c, 'M-3 -14 C-14 -34 -45 -36 -45 -20 C-45 -4 -28 8 -3 8Z', down(c, -34, 8, '#dcf9a4', '#97d860'), '#23582f', 6);
        stroke(c, 'M-6 -16 C-18 -30 -36 -31 -41 -22', '#f0c4e4', 4);
        dot(c, -26, -12, 7, '#fff7c9', '#4b8f3c', 3); dot(c, -26, -12, 3, '#7a4a9c'); dot(c, -18, 19, 3.6, '#fff7c9');
      });
      shape(c, box(-6.5, -22, 13, 40, 6.5), down(c, -22, 18, '#fffbe6', '#e0d7b0'), '#23582f', 4);
      dot(c, -3, -15, 1.7, '#23303a'); dot(c, 3, -15, 1.7, '#23303a');
    } },
    { name: 'moonflower', many: 'moonflowers', color: '#f3ecff', draw(c) {
      shape(c, ring(5, 21, 45), glow(c, 0, 0, 44, '#fff6cf', '#ffffff', '#cfc2f5'), '#6a59b0', 6);
      for (let i = 0; i < 5; i++) { const a = (i + 0.5) / 5 * TAU; stroke(c, `M${Math.sin(a) * 13} ${-Math.cos(a) * 13} L${Math.sin(a) * 33} ${-Math.cos(a) * 33}`, '#b7a6ea', 3); }
      shape(c, ring(5, 5, 14, true, 0.6), '#ffd45e', '#d99b28', 3); dot(c, 0, 0, 5, '#fff2b0');
    } },
    { name: 'mushroom', many: 'mushrooms', color: '#f0555c', draw(c) {
      const cap = 'M-42 4 C-44 -26 -20 -38 0 -38 C20 -38 44 -26 42 4 C36 13 -36 13 -42 4Z';
      shape(c, 'M-13 4 C-11 18 -20 32 -15 38 Q0 43 15 38 C20 32 11 18 13 4Z', down(c, 4, 40, '#e8d5bd', '#fff6e4'), '#5d1d35', 6);
      mirrored(c, () => dot(c, -6, 23, 2.3, '#5d1d35')); stroke(c, 'M-3 29 Q0 32 3 29', '#5d1d35', 2.5);
      shape(c, cap, down(c, -38, 10, '#ff8a83', '#ea4654', '#bd2549'), '#5d1d35', 6);
      clipped(c, cap, () => { for (const [x, y, r] of [[-22, -12, 8], [4, -24, 7], [25, -9, 8.5], [-2, -3, 6], [-38, 3, 5]]) dot(c, x, y, r, '#fff1e2', undefined, 0, r * 0.85); });
      stroke(c, 'M-26 -27 Q-18 -33 -9 -34', 'rgba(255,255,255,.6)', 4);
    } },
    { name: 'bellflower', many: 'bellflowers', color: '#a26bf0', draw(c) {
      stroke(c, 'M0 -34 Q2 -42 10 -43', '#2f6b4a', 8); stroke(c, 'M0 -34 Q2 -42 10 -43', '#7bd38f', 4);
      dot(c, 0, 39, 6, '#ffe08a', '#8a5a1c', 3);
      shape(c, BELL, down(c, -35, 36, '#d3aeff', '#9b62ee', '#6f38c4'), '#36196f', 6);
      stroke(c, 'M0 -24 V26 M-12 -20 Q-14 6 -21 22 M12 -20 Q14 6 21 22', '#c79dff', 3);
      shape(c, 'M-17 -26 Q-10 -40 0 -36 Q10 -40 17 -26 Q9 -29 6 -20 Q0 -29 -6 -20 Q-9 -29 -17 -26Z', '#7bd38f', '#2f6b4a', 4);
      shine(c, -15, -8, 3, 9, 0.15, 0.5);
    } },
    { name: 'blue beetle', many: 'blue beetles', color: '#3fb7e8', draw(c) {
      mirrored(c, () => stroke(c, 'M-18 -14 L-36 -24 L-41 -16 M-22 4 H-42 M-19 20 L-34 28 L-38 38 M-6 -34 Q-12 -45 -20 -42', '#10365e', 5));
      dot(c, 0, -24, 17, down(c, -40, -10, '#5b86d8', '#2a4a94'), '#10365e', 6, 14);
      dot(c, 0, 9, 27, glow(c, -9, -8, 48, '#9ef0ff', '#36b3e6', '#1b6cb8'), '#10365e', 6, 31);
      stroke(c, 'M0 -19 V38', '#10365e', 4); stroke(c, 'M-24 -5 Q0 -17 24 -5', '#10365e', 4);
      mirrored(c, () => { dot(c, -12, 10, 4, '#e2fbff'); dot(c, -10, 24, 3, '#e2fbff'); dot(c, -7, -28, 3, '#fff'); });
      shine(c, -15, -1, 3.5, 8, 0.4, 0.5);
    } },
    { name: 'lantern fruit', many: 'lantern fruits', color: '#ff9838', draw(c) {
      shape(c, LANTERN, glow(c, 0, 2, 42, '#fff3a0', '#ffb347', '#ee6a1f'), '#7c2f12', 6);
      clipped(c, LANTERN, () => stroke(c, 'M0 -34 V44 M-12 -32 C-28 -8 -18 18 0 40 M12 -32 C28 -8 18 18 0 40', '#d65c1b', 3.5));
      dot(c, 0, 3, 10, 'rgba(255,255,220,.75)');
      stroke(c, 'M0 -31 Q0 -40 8 -44', '#2f6b4a', 6);
      mirrored(c, () => shape(c, 'M0 -30 C-8 -42 -24 -40 -29 -30 C-20 -24 -9 -24 0 -30Z', '#6cc985', '#2f6b4a', 4));
    } },
  ],
  words: {
    zip: 'Moonbeam', puff: 'Spore Cloud', wild: 'Full Moon', cover: 'mist', block: 'tree stumps', lock: 'spider webs', item: 'lantern', items: 'lanterns',
    crates: 'seed boxes', bells: 'wind chimes', guests: 'fireflies', spots: 'stepping stones', belt: 'the little stream', fill: 'Fill the seed boxes', ring: 'Ring the wind chimes', catch: 'Guide the fireflies home', serve: 'Light the stepping stones',
    uncover: 'Clear the mist', unblock: 'Break up the tree stumps', bring: 'Lower the lanterns to the grass',
    chapters: ['Dusk', 'Misty Lawn', 'Old Stumps', 'Web Corner', 'Midnight', 'Seed Shed', 'Potting Bench', 'Moon Stream', 'Reed Beds', 'Firefly Field', 'Deep Meadow', 'Chime Arbour', 'Star Path', 'The Night Bloom'],
    cheers: ['Lovely!', 'Glowing!', 'Moonstruck!', 'Bewitching!', 'Starlit!'], mix: 'A breeze blows through', win: 'The garden glows!', lose: 'The clouds rolled in',
  },
  zip(c) { // a beam of moonlight
    shape(c, box(-49, -13, 98, 26, 13), down(c, -13, 13, '#fff9d6', '#ffe58c', '#f4b942'), '#7c5a1c', 5);
    stroke(c, 'M-42 -5 H42', '#ffffff', 4); for (const x of [-42, 42]) shape(c, `M${x} -13 l4 9 l9 4 l-9 4 l-4 9 l-4 -9 l-9 -4 l9 -4Z`, '#fff');
  },
  puff(c) { // glowing spores
    dot(c, 0, 0, 47, glow(c, 0, 0, 47, 'rgba(160,255,220,.9)', 'rgba(70,215,180,.75)', 'rgba(70,215,180,.12)'));
    dot(c, 0, 0, 38, '#1e6f73', '#8bffdc', 6);
    for (let i = 0; i < 10; i++) { const a = i / 10 * TAU; dot(c, Math.cos(a) * 42, Math.sin(a) * 42, i % 2 ? 4 : 6, '#d6fff0', '#2b9c8b', 2.5); }
  },
  wild(c) { // the full moon, ringed with every colour
    ['#a6e36b', '#f3ecff', '#f0555c', '#a26bf0', '#3fb7e8', '#ff9838'].forEach((k, i) => { const p = new Path2D(); p.arc(0, 0, 41, i / 6 * TAU, (i + 1) / 6 * TAU - 0.06); c.lineCap = 'butt'; c.strokeStyle = k; c.lineWidth = 9; c.stroke(p); });
    dot(c, 0, 0, 34, glow(c, -10, -12, 52, '#fffef0', '#fdeeb4', '#d9b967'), '#4c3f80', 3);
    for (const [x, y, r] of [[-12, 9, 7], [13, -9, 5.5], [10, 16, 4], [-15, -14, 4], [19, 7, 3]]) dot(c, x, y, r, 'rgba(190,150,80,.4)');
    dot(c, -8, -2, 2.6, '#5a4a2c'); dot(c, 8, -2, 2.6, '#5a4a2c'); stroke(c, 'M-5 5 Q0 10 5 5', '#5a4a2c', 3);
  },
  item(c) { // a lantern with a firefly
    stroke(c, 'M-14 -28 C-14 -46 14 -46 14 -28', '#d8c6a0', 5);
    shape(c, 'M-24 -20 L-14 -32 H14 L24 -20Z', '#c98d3f', '#3b2310', 5);
    shape(c, box(-23, -20, 46, 50, 8), glow(c, 0, 6, 38, '#fffbd0', '#ffd75e', '#e0962c'), '#3b2310', 6);
    stroke(c, 'M-9 -18 V28 M9 -18 V28', 'rgba(110,60,20,.5)', 3);
    shape(c, box(-29, 28, 58, 12, 5), '#c98d3f', '#3b2310', 5);
    dot(c, 0, 9, 6, '#4d3a25', undefined, 0, 4.5); dot(c, 6, 9, 4.5, '#f4ff8a'); dot(c, -3, 2, 6, 'rgba(255,255,255,.8)', undefined, 0, 3, 0.7);
  },
  lock(c) { // a spider web
    const spokes = [0, 1, 2, 3, 4, 5, 6, 7].map(i => i / 8 * TAU + 0.2), at = (a: number, r: number) => `${Math.cos(a) * r} ${Math.sin(a) * r}`;
    const web = spokes.map(a => `M0 0 L${at(a, 48)}`).join('') + [20, 40].map(r => 'M' + spokes.map((a, i) => `${at(a, r)} Q${at(a + TAU / 16, r * 0.78)} `).join('') + at(spokes[0], r)).join('');
    stroke(c, web, 'rgba(25,20,60,.75)', 6); stroke(c, web, '#f4f1ff', 2.8);
  },
  block(c, level) { // a tree stump seen from above
    shape(c, ring(9, 41, 45, false, level * 0.3), level > 2 ? '#4f6b4b' : level > 1 ? '#6b4a3a' : '#8a6147', '#24150f', 6);
    dot(c, 0, 0, 33, glow(c, 0, 0, 34, '#f1cf98', '#d9a96b', '#c08a50'), '#4a2d1c', 3);
    for (const r of [25, 17, 9]) dot(c, 1, 0, r, 'rgba(0,0,0,0)', '#a87040', 2.6);
    if (level > 1) for (const a of [0.6, 1.5, 2.9, 4.2, 5.4]) { c.save(); c.rotate(a); shape(c, 'M36 0 C30 -13 14 -11 12 0 C14 11 30 13 36 0Z', '#5fbf7a', '#1f5136', 4); stroke(c, 'M34 0 H18', '#a8ebb4', 2.5); c.restore(); }
    else stroke(c, 'M-4 2 L-20 -9 L-26 -24 M-4 2 L10 14 L9 30 M-4 2 L16 -12 L31 -11', '#3b2114', 5);
  },
  cover(c, level) {
    shape(c, box(-49, -49, 98, 98, 14), level > 1 ? '#50799f' : '#8fc4d8');
    c.globalAlpha = level > 1 ? 0.45 : 0.75;
    for (const y of [-34, -12, 12, 35]) stroke(c, `M-40 ${y} q14 -10 27 0 t27 0 t26 0`, level > 1 ? '#b9e2f0' : '#eafaff', 5);
    c.globalAlpha = 1;
  },
  crate(c) { // a wooden seed box
    shape(c, box(-45, -42, 90, 86, 9), down(c, -42, 44, '#c99562', '#8a5c38'), '#2e1a10', 6);
    stroke(c, 'M-40 -30 H40 M-40 34 H40', '#f0cb94', 5);
    for (const x of [-36, 36]) for (const y of [-30, 34]) dot(c, x, y, 3.2, '#3b2314');
  },
  bell(c) { // a wind chime bell
    stroke(c, 'M0 -44 V-32', '#d8c6a0', 6);
    shape(c, 'M0 -34 C24 -34 26 -10 28 6 C30 18 40 20 40 30 H-40 C-40 20 -30 18 -28 6 C-26 -10 -24 -34 0 -34Z', down(c, -34, 30, '#d7f4ff', '#79c6e0', '#3f7fae'), '#132f52', 6);
    dot(c, 0, 37, 8, '#ffd97a', '#8a5a1c', 4); shine(c, -13, -10, 5, 13, 0.15, 0.6);
  },
  guest(c) { // a firefly
    dot(c, 0, 4, 46, glow(c, 0, 4, 46, 'rgba(250,255,150,.95)', 'rgba(250,255,150,0)'));
    mirrored(c, () => dot(c, -23, -14, 22, '#e8f6ff', '#2a2a66', 5, 13, 0.55));
    dot(c, 0, 14, 19, '#f7ff6e', '#35301a', 6, 23);
    dot(c, 0, -14, 17, '#3b3350', '#14102a', 5);
    mirrored(c, () => { dot(c, -7, -17, 4.5, '#fff'); dot(c, -6, -17, 2.2, '#14102a'); stroke(c, 'M-7 -30 Q-12 -42 -20 -42', '#14102a', 5); });
    stroke(c, 'M-12 14 H12 M-9 25 H9', '#a09a20', 3.5);
  },
  background(c, w, h) {
    c.fillStyle = down(c, 0, h, '#14143a', '#2a2a66', '#3f3d86', '#2b4a78'); c.fillRect(0, 0, w, h);
    for (let i = 0; i < 90; i++) dot(c, chance(i) * w, chance(i + 200) * h * 0.7, 0.6 + chance(i + 50) * 1.3, `rgba(255,250,220,${0.3 + chance(i + 90) * 0.6})`);
    const mx = w * 0.82, my = 92; dot(c, mx, my, 110, glow(c, mx, my, 110, 'rgba(255,240,180,.42)', 'rgba(255,240,180,0)')); dot(c, mx, my, 36, '#fff4c4'); dot(c, mx - 10, my + 7, 7, '#efdc9c'); dot(c, mx + 12, my - 9, 5, '#efdc9c');
    for (const [n, base, tone] of [[0, 0.62, '#26306a'], [1, 0.74, '#1e2857'], [2, 0.86, '#152044']] as const) {
      const p = new Path2D(); p.moveTo(0, h);
      for (let x = 0; x <= w + 20; x += 20) p.lineTo(x, h * base - Math.abs(Math.sin(x / (61 - n * 11) + n * 2)) * (34 - n * 6) - Math.sin(x / 19 + n) * 5);
      p.lineTo(w + 20, h); p.closePath(); c.fillStyle = tone; c.fill(p);
    }
    for (let i = 0; i * 9 < w + 9; i++) { const x = i * 9, t = 18 + chance(i) * 34; stroke(c, `M${x} ${h} q${chance(i + 3) * 12 - 6} ${-t * 0.6} ${chance(i + 7) * 18 - 9} ${-t}`, i % 3 ? '#0f3440' : '#17505a', 4); }
    for (let i = 0; i < 6; i++) { const x = (i + 0.3 + chance(i) * 0.5) / 6 * w, y = h - 24 - chance(i + 4) * 26; stroke(c, `M${x + 3} ${h + 4} Q${x - 5} ${(y + h) / 2} ${x} ${y}`, '#17505a', 3.5); c.save(); c.translate(x, y); c.scale(0.24, 0.24); shape(c, ring(5, 20, 44), 'rgba(214,203,255,.8)'); dot(c, 0, 0, 12, '#ffd97a'); c.restore(); }
  },
  drift: { count: 13, draw(c, t, n, w, h) { // fireflies
    const x = (chance(n) * w + Math.sin(t * 0.3 + n * 2) * 46 + Math.sin(t * 0.7 + n) * 12), y = chance(n + 9) * h + Math.cos(t * 0.35 + n) * 38, a = Math.max(0, Math.sin(t * 1.3 + n * 1.7));
    dot(c, x, y, 9, `rgba(235,255,130,${a * 0.2})`); dot(c, x, y, 2.2, `rgba(248,255,190,${0.15 + a * 0.85})`);
  } },
  sound: { wave: 'sine', root: 329.6, scale: [0, 3, 5, 7, 10], length: 0.55, bend: 1, echo: 0.22, noise: 0.15 },
};
