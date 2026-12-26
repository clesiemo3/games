// The picture for the page that lists the games: characters from every public game as stickers around the word "Games".
// Runs in a browser, because some of the art is 3D or painted. scripts/previews.mjs bundles it and takes the picture.
// A new game: add one or two of its characters to CAST, and make room.
import * as T from '../as-advertised/node_modules/three';
import * as V from '../pocket-void/node_modules/three';
import { catPicture, dogPicture } from '../catnap-quilt/src/art.ts';
import { heroPicture } from '../paws-and-parapets/src/art-heroes.ts';
import { foePicture } from '../paws-and-parapets/src/art-foes.ts';
import { foePicture as monster } from '../catnaps-and-catacombs/src/art-monsters.ts';
import { dogTrot } from '../good-fetch/src/art.ts';
import { catArt } from '../off-the-couch/src/art.ts';
import { picture as seat } from '../window-seat/src/art.ts';
import { framed } from '../stitch-in-nine/src/draw.ts';
import { get } from '../stitch-in-nine/src/book.ts';
import { portrait as visitor } from '../thimble-and-tome/src/people.ts';
import { THEMES } from '../thrice-nice/src/themes/index.ts';
import { enemyShapes, portrait as soldier } from '../as-advertised/src/models.ts';
import { model } from '../pocket-void/src/models.ts';

const DOTS = 480; // each 3D or painted character, before it is scaled down
const image = (c: HTMLCanvasElement) => `<svg viewBox="0 0 100 100"><image width="100" height="100" href="${c.toDataURL('image/png')}"/></svg>`;
/** A piece from Thrice Nice, by its name there. */
function piece(name: string) {
  const c = document.createElement('canvas'); c.width = c.height = DOTS;
  const g = c.getContext('2d')!; g.translate(DOTS / 2, DOTS / 2); g.scale(DOTS / 108, DOTS / 108);
  THEMES.flatMap(t => t.pieces).find(p => p.name === name)!.draw(g);
  return image(c);
}
/** A toy, seen a little from above. Each game brings its own copy of three.js, hence `L`. */
function toy(L: any, shape: any, turn: number) {
  const gl = new L.WebGLRenderer({ alpha: true, antialias: true, preserveDrawingBuffer: true }), scene = new L.Scene();
  gl.setSize(DOTS, DOTS, false); gl.setClearColor(0, 0);
  const sun = new L.DirectionalLight('#fff6e4', 2.4); sun.position.set(-3, 7, 5);
  shape.center(); shape.computeBoundingSphere(); const r = shape.boundingSphere.radius;
  const mesh = new L.Mesh(shape, new L.MeshLambertMaterial({ vertexColors: true })); mesh.rotation.y = turn;
  scene.add(sun, new L.HemisphereLight('#ffffff', '#d8c8b8', 1.9), mesh);
  const cam = new L.PerspectiveCamera(20, 1, r, r * 20), far = r / Math.sin(Math.PI / 18); cam.position.set(0, far * 0.26, far * 0.966); cam.lookAt(0, 0, 0);
  gl.render(scene, cam); return image(gl.domElement);
}
const robots = enemyShapes('room') as any;

/** What, middle x and y, size, tilt. Later ones lie on top. The word needs x 250 to 950, y 205 to 425. */
const CAST: [string, number, number, number, number][] = [
  [heroPicture('wizard', -1, true), 112, 118, 214, -6],
  [visitor('odile'), 312, 100, 170, 5],
  [toy(T, soldier(), Math.PI + 0.35), 478, 102, 218, -5],
  [monster('goblin'), 632, 104, 172, 4],
  [toy(V, model('bear'), 0.3), 786, 100, 190, -4],
  [piece('mushroom'), 938, 98, 150, 7],
  [image(framed(get('winston')!, DOTS, 1)), 1092, 116, 172, 6],
  [catPicture(1), 116, 326, 178, 6],
  [seat([[1, 0], [1, 1], [0, 1], [0, 2]], 4), 1084, 322, 196, -5],
  [dogPicture(0), 112, 524, 196, -5],
  [toy(T, robots.walker, 0.3), 288, 528, 190, 6],
  [`<svg viewBox="-6 -66 192 192">${catArt({ id: 0, x: 2, y: 0, len: 3, way: 1, kind: 1 })}</svg>`, 458, 534, 200, -8],
  [toy(V, model('duck'), 0.45), 636, 532, 160, 5],
  [`<svg viewBox="-62 -38 130 130">${dogTrot(2, 1)}</svg>`, 790, 540, 210, -3],
  [foePicture('cucumber'), 938, 526, 178, 6],
  [heroPicture('fighter'), 1090, 516, 212, -3],
];
const sticker = ([svg, x, y, size, tilt]: typeof CAST[number]) => `<g filter="url(#sticker)"><g transform="translate(${x} ${y}) rotate(${tilt}) translate(${-size / 2} ${-size / 2})">${svg
  .replace(/<ellipse[^>]*fill="#000" opacity="\.\d+"\/>/g, '') // the shadow on the ground: a sticker has none
  .replace('<svg', `<svg width="${size}" height="${size}"`)}</g></g>`;
const words = (y: number, size: number, text: string, look: string) => `<text x="600" y="${y}" text-anchor="middle" font-family="ui-rounded, 'SF Pro Rounded', sans-serif" font-size="${size}" ${look}>${text}</text>`;
document.body.insertAdjacentHTML('beforeend', `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630" viewBox="0 0 1200 630">
  <filter id="sticker" x="-20%" y="-20%" width="140%" height="140%" color-interpolation-filters="sRGB">
    <feGaussianBlur in="SourceAlpha" stdDeviation="4"/><feComponentTransfer><feFuncA type="linear" slope="14" intercept="-1.2"/></feComponentTransfer><feComposite in2="SourceAlpha" operator="over" result="edge"/>
    <feFlood flood-color="#fffaf0"/><feComposite in2="edge" operator="in" result="paper"/>
    <feDropShadow in="paper" dx="0" dy="4" stdDeviation="4" flood-color="#06201f" flood-opacity=".45" result="lifted"/>
    <feMerge><feMergeNode in="lifted"/><feMergeNode in="SourceGraphic"/></feMerge></filter>
  <rect width="1200" height="630" fill="#173b3a"/>
  ${words(352, 190, 'Games', 'fill="#fbf3e2" font-weight="800"')}${words(410, 38, 'Small ones, made for friends. No ads.', 'fill="#f3c969" font-weight="700"')}
  ${CAST.map(sticker).join('')}</svg>`);
