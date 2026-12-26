// Every drawing comes from the game's own art functions. Each game is loaded apart, so one half-built game cannot blank the page.
import { recolourCat, recolourDog, type Coat } from './coats.ts';

const DOTS = 320;
const image = (c: HTMLCanvasElement) => `<img alt="" src="${c.toDataURL('image/png')}">`;
const once = <T>(load: () => Promise<T>) => { let p: Promise<T> | null = null; return () => (p ??= load()); };
const catnap = once(() => import('../catnap-quilt/src/art.ts'));
const heroes = once(() => import('../paws-and-parapets/src/art-heroes.ts'));
const foes = once(() => import('../paws-and-parapets/src/art-foes.ts'));
const people = once(() => import('../thimble-and-tome/src/people.ts'));
const themes = once(() => import('../thrice-nice/src/themes/index.ts'));
const motifs = once(() => import('../thimble-and-tome/src/motifs.ts'));
const toys = once(async () => ({ T: await import('../as-advertised/node_modules/three/build/three.module.js' as string), m: await import('../as-advertised/src/models.ts') }));
const things = once(async () => ({ T: await import('../pocket-void/node_modules/three/build/three.module.js' as string), m: await import('../pocket-void/src/models.ts') }));

const gls = new Map<any, any>(); // one renderer for each copy of three.js: browsers allow only a few
/** A toy, seen a little from above, as scripts/cast.ts does it. */
function solid(L: any, shape: any, turn: number) {
  let gl = gls.get(L);
  if (!gl) { gl = new L.WebGLRenderer({ alpha: true, antialias: true, preserveDrawingBuffer: true }); gl.setSize(DOTS, DOTS, false); gl.setClearColor(0, 0); gls.set(L, gl); }
  const scene = new L.Scene(), sun = new L.DirectionalLight('#fff6e4', 2.4); sun.position.set(-3, 7, 5);
  const g = shape.clone(); g.center(); g.computeBoundingSphere(); const r = g.boundingSphere.radius;
  const material = new L.MeshLambertMaterial({ vertexColors: true }), mesh = new L.Mesh(g, material); mesh.rotation.y = turn;
  scene.add(sun, new L.HemisphereLight('#ffffff', '#d8c8b8', 1.9), mesh);
  const cam = new L.PerspectiveCamera(20, 1, r, r * 20), far = r / Math.sin(Math.PI / 18); cam.position.set(0, far * 0.26, far * 0.966); cam.lookAt(0, 0, 0);
  gl.render(scene, cam); const out = image(gl.domElement); g.dispose(); material.dispose(); return out;
}

export async function own(kind: string, coat: Coat, pose: 'asleep' | 'awake' = 'awake') {
  const art = await catnap();
  if (kind === 'dog') return recolourDog(art.dogPicture(coat.base, pose === 'asleep'), coat);
  return recolourCat(art.catPicture(coat.base, pose === 'awake'), coat);
}
export async function draw(a: any): Promise<string> {
  try {
    switch (a.t) {
      case 'catnap': return (await catnap()).catPicture(a.i, a.awake, a.tongue);
      case 'dog': return (await catnap()).dogPicture(a.who);
      case 'hero': return (await heroes()).heroPicture(a.id);
      case 'foe': return (await foes()).foePicture(a.id);
      case 'visitor': return (await people()).portrait(a.id);
      case 'librarycat': return `<svg viewBox="-34 -38 66 42" aria-hidden="true">${(await people()).cat()}</svg>`;
      case 'piece': {
        const piece = (await themes()).THEMES.flatMap(t => t.pieces).find(p => p.name === a.name)!;
        const c = document.createElement('canvas'); c.width = c.height = DOTS;
        const g = c.getContext('2d')!; g.translate(DOTS / 2, DOTS / 2); g.scale(DOTS / 108, DOTS / 108); piece.draw(g);
        return image(c);
      }
      case 'motif': return (await motifs()).motif(a.i);
      case 'soldier': { const { T, m } = await toys(); return solid(T, m.soldier(), Math.PI + 0.35); }
      case 'boss': { const { T, m } = await toys(); return solid(T, (m.bossShapes as any)[a.id](), 0.3); }
      case 'void': { const { T, m } = await things(); return solid(T, m.model(a.id), 0.4); }
      default: return (await extra(a)) ?? '';
    }
  } catch (e) { console.warn('No drawing for', a, e); return ''; }
}
/** Drawings from the newest games. */
const monsters = once(() => import('../catnaps-and-catacombs/src/art-monsters.ts'));
const fetch_ = once(() => import('../good-fetch/src/art.ts'));
const pillow = once(() => import('../pillow-fort/src/art.ts'));
const couch = once(() => import('../off-the-couch/src/art.ts'));
const seat = once(() => import('../window-seat/src/art.ts'));
const cloth = once(async () => ({ ...(await import('../stitch-in-nine/src/draw.ts')), ...(await import('../stitch-in-nine/src/book.ts')) }));
async function extra(a: any): Promise<string | null> {
  if (a.t === 'flycat') return `<svg viewBox="-46 -46 92 92" aria-hidden="true">${(await pillow()).cat(a.id, 'fly')}</svg>`;
  if (a.t === 'fortdog') return `<svg viewBox="-36 -66 72 72" aria-hidden="true">${(await pillow()).dogSit(a.id, 1)}</svg>`;
  if (a.t === 'couchcat') return `<svg viewBox="-6 -6 192 72" aria-hidden="true">${(await couch()).catArt({ id: 0, x: 2, y: 0, len: 3, way: 1, kind: a.i })}</svg>`;
  if (a.t === 'couchdog') return `<svg viewBox="-6 -6 132 72" aria-hidden="true">${(await couch()).dogArt({ x: 0, y: 0, flat: true, who: a.i, n: 3 }, 3)}</svg>`;
  if (a.t === 'seatcat') return (await seat()).picture([[0, 0], [0, 1], [1, 1], [2, 1]], a.i);
  if (a.t === 'stitched') { const c = await cloth(); return image(c.framed(c.get(a.id), DOTS, 1)); }
  if (a.t === 'monster') return (await monsters()).foePicture(a.id);
  if (a.t === 'fetchdog') return `<svg viewBox="-60 -34 150 90" aria-hidden="true">${(await fetch_()).dogTrot(a.who, 0)}</svg>`;
  if (a.t === 'fetchcat') { // on the perch, with both paws over the edge, as its sheet.html shows it
    const g = await fetch_();
    return `<svg viewBox="-20 -6 140 130" aria-hidden="true">${g.catLying(a.id, g.hasTongue(a.id) ? 'blep' : 'head')}<g transform="translate(24 80)">${g.paw(a.id)}</g><g transform="translate(78 80)">${g.paw(a.id)}</g></svg>`;
  }
  return null;
}
