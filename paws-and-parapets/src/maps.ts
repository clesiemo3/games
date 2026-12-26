// The maps. Map space is 400 wide and 520 tall; the cardboard keep stands at the end of every path.
import { FOES, LEVELS } from './data.ts';
import type { FoeId } from './data.ts';
export const W = 400, H = 520;
/** What a cushion does for the hero on it. */
export type SpotKind = 'plain' | 'perch' | 'sun' | 'catnip' | 'dim' | 'moon';
export const SPOT_INFO: Record<SpotKind, { name: string; text: string }> = {
  plain: { name: 'Cushion', text: '' },
  perch: { name: 'Cat tree', text: 'High up: reaches 25% further.' },
  sun: { name: 'Sunbeam', text: 'Warm and lively: attacks 25% faster.' },
  catnip: { name: 'Catnip patch', text: 'Attacks here hit 35% harder.' },
  dim: { name: 'Dim corner', text: 'Dark: reaches 25% less far.' },
  moon: { name: 'Moon cushion', text: 'Lucky: natural 20s come up four times as often.' },
};
export type GameMap = {
  id: number; region: number; name: string; idea: string; intro: string; coins: number; hp: number;
  ways: [number, number][][]; spots: [number, number][]; kinds?: Partial<Record<number, SpotKind>>;
  /** Stretches of a path, in map units from its start, where nothing can be seen or hit. */
  tunnel?: [number, number]; /** What hides that stretch, if not a mound: a bridge it passes under, or a pair of doors with nothing in between. */ hides?: 'bridge' | 'doors'; sprinkler?: { x: number; y: number; r: number }; waves: string[];
  /** Cushions under the snow, which must be dug out first. */ buried?: number[]; /** For each way in, the wave (from 0) that opens its gate. */ opens?: number[]; /** The tide covers one way at a time: they take turns, wave by wave. */ tide?: boolean;
  wind?: boolean; /** A lighthouse: whoever its beam touches is seen and marked. */ beam?: { x: number; y: number; r: number }; /** Ice speeds up whoever walks on it, a sleepy patch slows them down. */ zones?: { kind: 'ice' | 'sleepy'; x: number; y: number; r: number }[];
};
export const REGIONS = [
  { name: 'The Sunny House', blurb: 'Rugs, sunbeams and one very loud cupboard.' },
  { name: 'The Wild Backyard', blurb: 'Past the cat flap, where the rules are different.' },
  { name: 'The Midnight Rooftops', blurb: 'Quiet tiles, a big moon and somebody barking.' },
  { name: 'The Snowy Village', blurb: 'The keep folds flat, so it is going on holiday.' },
  { name: 'The Windy Seaside', blurb: 'Sand in every paw, and somebody with eight arms.' },
  { name: 'The Land of Nod', blurb: 'Where cats go eighteen hours a day.' },
];
/* Waves: a letter and a number is a group, a space means "then", a plus means "at the same time". */
export const LETTER: Record<string, FoeId> = { c: 'cucumber', d: 'dust', l: 'laser', v: 'vacuum', p: 'spray', s: 'squirrel', b: 'pigeon', x: 'box', n: 'cone', W: 'winston', B: 'buster', U: 'umbreon',
  o: 'snowball', g: 'penguin', F: 'flurry', r: 'crab', u: 'gull', O: 'olive', h: 'sock', a: 'clock', T: 'bath' };
export const MAPS: GameMap[] = [
  { id: 1, region: 0, name: 'The Long Rug', idea: 'Your first watch', intro: 'Something green is coming down the hall. Guard the treats!', coins: 190, hp: 1.25,
    ways: [[[-20,80],[150,75],[300,95],[330,170],[250,225],[100,225],[60,300],[130,360],[290,350],[330,420],[200,462]]],
    spots: [[248,394],[144,282],[248,162],[104,34],[232,34],[96,394],[136,138],[200,306],[31,224],[369,101]],
    waves: ['c5', 'c8', 'd12', 'c6+d8', 'c12', 'd14 c8', 'c14+d16'] },
  { id: 2, region: 0, name: 'Kitchen Tiles', idea: 'Cat trees reach further', intro: 'High places see further. Every cat knows this.', coins: 200, hp: 1.5,
    ways: [[[90,-20],[90,90],[190,140],[310,100],[345,190],[240,245],[80,240],[55,340],[150,400],[270,350],[335,410],[300,465]]],
    spots: [[264,170],[120,314],[240,410],[136,170],[240,290],[128,50],[200,202],[208,90],[359,355],[369,89],[184,322]], kinds: { 0: 'perch', 4: 'perch' },
    waves: ['c6', 'l3 c5', 'd16', 'l7', 'c10+l4', 'd18+c6', 'l10 c8', 'c14+d14+l6'] },
  { id: 3, region: 0, name: 'Living Room Loop', idea: 'Sunbeams speed heroes up', intro: 'The vacuum is awake. Small hits will not dent it.', coins: 220, hp: 1.4,
    ways: [[[420,70],[280,70],[230,150],[120,120],[50,190],[110,270],[250,240],[340,290],[310,380],[180,370],[90,400],[85,462]]],
    spots: [[136,202],[256,314],[128,330],[210,88],[240,194],[336,114],[168,434],[192,298],[366,392],[50,108],[31,268]], kinds: { 1: 'sun', 4: 'sun' },
    waves: ['c7', 'v2', 'd16+c5', 'v3+c6', 'l9', 'v4 d16', 'c14+l6', 'v6+d20', 'v5+c10+l6'] },
  { id: 4, region: 0, name: 'Winston at the Door', idea: 'A visitor with a beard', intro: 'Winston heard the treat tin. He always hears the treat tin.', coins: 230, hp: 1.65,
    ways: [[[-20,150],[80,150],[130,70],[240,70],[270,170],[190,240],[70,250],[60,350],[180,370],[240,290],[340,290],[345,400],[200,462]]],
    spots: [[136,306],[288,362],[283,234],[184,114],[72,194],[187,281],[64,79],[234,388],[144,194],[214,168],[48,394]], kinds: { 2: 'perch', 5: 'sun' },
    waves: ['c8', 'd18', 'p1+c7', 'v3+l5', 'p2+d18', 'c14+p2', 'v5+p2', 'l12+c8', 'v5+d24+p2', 'W1+c10'] },
  { id: 5, region: 1, name: 'Garden Gate', idea: 'Two ways in', intro: 'Two gates, one keep, and a squirrel you cannot quite see.', coins: 270, hp: 1.1,
    ways: [[[-20,70],[90,80],[130,170],[60,260],[110,350],[200,390],[200,462]], [[420,70],[310,80],[270,170],[340,260],[290,350],[200,390],[200,462]]],
    spots: [[136,410],[264,410],[72,130],[328,130],[288,274],[112,274],[200,338],[192,170],[52,358],[348,358],[80,34],[320,34]],
    waves: ['c10', 's4+c6', 'd24', 's6 v2', 'c14+l6', 's10+d16', 'v6+p2', 's8+c12', 'l14 v4', 's12+v5+p2+d20'] },
  { id: 6, region: 1, name: 'Sprinkler Lawn', idea: 'The sprinkler soaks and slows', intro: 'Wet things walk slowly. Pigeons do not walk at all.', coins: 260, hp: 1.4,
    ways: [[[420,110],[320,120],[290,60],[120,60],[60,140],[150,210],[320,210],[340,300],[210,320],[70,320],[70,420],[200,440],[320,462]]],
    spots: [[264,266],[136,362],[144,138],[274,143],[160,258],[264,394],[362,183],[351,56],[176,482],[200,370],[31,74],[48,458]], kinds: { 2: 'perch', 5: 'sun' }, sprinkler: { x: 360, y: 255, r: 68 },
    waves: ['c10', 'b5', 'd20+c6', 'b8+l5', 's8+v2', 'b10+c10', 'v6+p2', 'b12+s8', 'd34+p3', 'b14+v5+c10'] },
  { id: 7, region: 1, name: 'Molehill Tunnel', idea: 'A tunnel hides them', intro: 'They go in here, they come out there. In between, have a snack.', coins: 270, hp: 1.4,
    ways: [[[200,-20],[200,70],[80,110],[70,210],[200,220],[330,200],[345,310],[220,320],[90,330],[70,420],[200,462]]],
    spots: [[272,266],[144,170],[144,394],[160,274],[144,42],[96,282],[31,95],[264,162],[240,362],[368,162],[368,356],[31,448]], kinds: { 1: 'perch', 7: 'sun' }, tunnel: [560, 730],
    waves: ['c10', 'x3', 'b8+c6', 'x4+s6', 'v5+l6', 'x6+p2', 's12+b8', 'x5+v4', 'l16+d24', 'b14+p3+c8', 'x8+v6+s8'] },
  { id: 8, region: 1, name: 'Buster at the Barbecue', idea: 'Somebody smelled sausages', intro: 'Buster is on the way, and he is hungry.', coins: 280, hp: 1.4,
    ways: [[[-20,60],[330,65],[345,150],[230,165],[60,170],[55,270],[180,275],[340,265],[345,370],[210,365],[70,375],[85,462]]],
    spots: [[280,322],[272,106],[128,226],[144,106],[168,322],[240,218],[72,330],[208,122],[40,130],[328,218],[152,410],[248,410]], kinds: { 2: 'sun', 5: 'perch', 0: 'sun' },
    waves: ['c12', 's8+d16', 'v5+l8', 'b12', 'x6+c8', 'v6+p3', 's14+l8', 'b14+x4', 'W1+d30', 'v8+p3+s8', 'x8+b12', 'B1+c14+l8'] },
  { id: 9, region: 2, name: 'Chimney Row', idea: 'Dim corners see less', intro: 'It is dark up here, and the cone does not care for magic.', coins: 290, hp: 1.4,
    ways: [[[420,60],[230,60],[210,150],[340,160],[340,250],[200,240],[60,150],[50,290],[160,330],[330,340],[330,430],[200,462]]],
    spots: [[272,210],[110,236],[264,378],[280,98],[200,290],[155,138],[336,298],[208,194],[352,114],[96,362],[288,490],[32,114]], kinds: { 0: 'dim', 1: 'perch', 4: 'dim', 5: 'dim' },
    waves: ['c12', 'n5', 'b10+d16', 'n8+l6', 'v6+s8', 'n8+p3', 'x7+b8', 'n12+c10', 's14+l10', 'v8+n6', 'b16+x5', 'n14+v6+p3'] },
  { id: 10, region: 2, name: 'Twin Skylights', idea: 'Two winding ways at once', intro: 'Twice the roof, twice the trouble. Watch both sides.', coins: 330, hp: 0.8,
    ways: [[[70,-20],[70,100],[170,170],[70,250],[70,350],[190,400],[200,462]], [[330,-20],[330,100],[230,170],[330,260],[330,360],[210,400],[200,462]]],
    spots: [[312,186],[96,170],[272,426],[128,426],[104,298],[296,306],[199,214],[200,354],[288,58],[112,50],[200,130],[40,390],[362,394]], kinds: { 6: 'perch', 7: 'sun', 4: 'dim', 5: 'dim' },
    waves: ['c14', 'b10+d16', 'n8+s6', 'v7+l8', 'x8', 'n10+p4', 'b16+c12', 'v8+s12', 'x8+l14', 'n14+b10', 'W1+v6+p2', 'n12+x6+s12'] },
  { id: 11, region: 2, name: 'Catnip Greenhouse', idea: 'Catnip makes heroes stronger', intro: 'Somebody grows catnip on the roof. Nobody asks who.', coins: 300, hp: 1.4,
    ways: [[[-20,250],[70,240],[80,90],[200,60],[330,90],[330,210],[200,200],[170,290],[310,310],[340,400],[200,390],[70,370],[70,462]]],
    spots: [[248,258],[264,354],[280,138],[120,226],[161,333],[152,114],[100,292],[144,426],[328,258],[40,322],[312,34],[262,446]], kinds: { 0: 'catnip', 5: 'catnip', 4: 'perch', 2: 'dim' }, tunnel: [330, 440],
    waves: ['c14', 'n8+d16', 's12+l8', 'v8+p3', 'b16+x4', 'n12+c10', 'x8+s8', 'v10+l10', 'b18+p4', 'n14+x6', 'W1+B1', 's16+v8+n8'] },
  { id: 12, region: 2, name: 'The Great Treat Heist', idea: 'All three dogs', intro: 'Winston, Buster and Umbreon have a plan. It is not a good plan, but they have one.', coins: 360, hp: 1,
    ways: [[[-20,70],[120,70],[190,140],[60,190],[60,290],[190,280],[200,370],[200,462]], [[420,70],[280,70],[215,150],[340,190],[340,290],[210,290],[200,370],[200,462]]],
    spots: [[152,346],[272,242],[248,362],[104,122],[128,234],[296,114],[204,65],[200,226],[352,130],[136,410],[48,130],[360,340],[40,340]], kinds: { 7: 'catnip', 6: 'perch', 1: 'sun', 4: 'dim' },
    waves: ['c16', 'd30+l8', 's12+n6', 'b16+c10', 'v9+p3', 'x9+l8', 'W1+n8', 's16+b12', 'v10+n10', 'B1+d40', 'x10+p4+s10', 'b20+l16', 'v10+n12+p4', 'U1+c12 W1+B1'] },
  { id: 13, region: 3, name: 'First Snow', idea: 'Some cushions are under the snow', intro: 'It snowed on the cushions. Dig one out, or make do with the dry ones.', coins: 330, hp: 1.32,
    ways: [[[-20,60],[130,65],[185,150],[80,210],[55,315],[180,335],[255,240],[345,265],[340,385],[205,400],[200,462]]],
    spots: [[280,320],[128,266],[104,116],[160,380],[208,218],[280,440],[40,98],[72,368],[208,74],[32,194],[256,182],[344,428]], buried: [0, 1, 4], kinds: { 2: 'sun', 10: 'perch' },
    waves: ['c14', 'o4+d16', 'n8 c8', 'o8+l6', 'v8+p3', 's12+o6', 'b14+d20', 'o12 x5', 'n12+p4', 'v10+o8', 'b16+s12', 'o16+n8+p4'] },
  { id: 14, region: 3, name: 'The Frozen Pond', idea: 'Ice makes them slide', intro: 'Penguins cross the ice at full speed, on purpose. Everyone else does it by accident.', coins: 340, hp: 1.4,
    ways: [[[200,-20],[200,55],[70,90],[60,205],[200,225],[340,235],[345,350],[210,335],[75,340],[70,435],[200,440],[320,462]]],
    spots: [[144,392],[280,290],[128,152],[232,398],[152,272],[216,278],[176,104],[88,284],[232,488],[256,50],[104,482],[256,182]], kinds: { 1: 'sun', 2: 'perch', 5: 'dim' }, zones: [{ kind: 'ice', x: 200, y: 228, r: 72 }],
    waves: ['c14', 'g5', 'o8+d16', 'g8+l6', 'v8+p3', 'b14+g6', 'x8 o8', 'n10+g8', 's14+l12', 'g14+p4', 'v10+x6', 'o14+b12', 'g16+n10+v6'] },
  { id: 15, region: 3, name: 'Sledding Hill', idea: 'A gate opens halfway through', intro: 'Only one way in today. The sledding gate opens at wave 6, and it is a fast one.', coins: 380, hp: 1.0,
    ways: [[[-20,60],[100,55],[215,85],[205,180],[85,195],[50,295],[140,330],[190,400],[200,462]], [[420,110],[335,130],[300,220],[345,310],[255,350],[210,400],[200,462]]],
    spots: [[144,116],[128,260],[264,278],[208,326],[368,182],[280,416],[272,140],[80,116],[120,404],[248,200],[80,356],[368,248],[304,86]], kinds: { 0: 'sun', 2: 'perch', 9: 'dim' }, opens: [0, 5], zones: [{ kind: 'ice', x: 318, y: 185, r: 58 }],
    waves: ['c14', 'g6+d14', 'o8', 'n8+l8', 'v7+p3', 'o12+c10', 'g12+s8', 'b16+x5', 'v10+p4', 'o16+l12', 'n14+g10', 'W1+x8+p3', 'g18+v8+o8'] },
  { id: 16, region: 3, name: 'The Covered Bridge', idea: 'The path crosses itself', intro: 'Over the bridge, round the loop, under the bridge. It is the scenic route.', coins: 360, hp: 1.5,
    ways: [[[-20,60],[75,80],[200,205],[310,300],[368,190],[310,75],[200,205],[75,300],[70,410],[200,425],[320,462]]],
    spots: [[296,212],[136,350],[304,152],[120,188],[48,116],[216,470],[198,120],[200,290],[272,374],[152,464],[368,62],[88,32]], kinds: { 3: 'sun', 7: 'perch', 2: 'catnip' }, buried: [0, 6], hides: 'bridge', tunnel: [236, 316],
    waves: ['c15', 'g8+d18', 'x6', 'n10+o6', 's14+l8', 'v10+p3', 'b18+g6', 'o14+x5', 'n14+p4', 'g16+s10', 'B1+d30', 'v12+b12', 'x10+n10+o8'] },
  { id: 17, region: 3, name: 'Tea with Mister Flurry', idea: 'He has come a long way', intro: 'Round and round the snow fort they go. Mister Flurry would like his tea now, please.', coins: 380, hp: 1.9,
    ways: [[[-20,50],[320,48],[355,120],[352,400],[300,462],[90,462],[48,400],[50,190],[110,150],[230,155],[262,230],[205,330]]],
    spots: [[288,116],[144,92],[304,266],[96,404],[288,404],[64,98],[304,188],[208,98],[96,236],[296,326],[160,422],[184,230],[88,338],[224,422]], kinds: { 0: 'sun', 8: 'perch', 10: 'catnip', 6: 'dim' }, buried: [7, 11],
    waves: ['c16', 'o10+d20', 'g12', 'v9+p3', 'n12+l10', 'x9+o6', 'b18+s10', 'g16+p4', 'v12+n8', 'W1+o10', 's18+x8', 'g18+b14', 'v14+p5+l10', 'F1+g12+d30'] },
  { id: 18, region: 4, name: 'Low Tide', idea: 'The tide picks the path', intro: 'Watch the water: it covers one path, then the other. The middle is dry either way.', coins: 420, hp: 1.0,
    ways: [[[200,-20],[200,65],[85,100],[55,210],[150,265],[75,340],[170,405],[200,462]], [[200,-20],[200,65],[315,100],[345,210],[250,265],[325,340],[230,405],[200,462]]],
    spots: [[144,32],[272,164],[176,350],[128,164],[240,326],[256,32],[64,272],[328,272],[120,434],[200,110],[280,428],[200,266],[72,398]], kinds: { 11: 'perch', 4: 'sun', 3: 'dim' }, tide: true,
    waves: ['c11', 'r3+c4', 'r4+c8', 'b14+d16', 'g12', 'r8+l8', 'v9+p3', 'x8+r5', 's16+n6', 'r10+p4', 'b18+o8', 'v12+r8', 'n14+g10', 'r14+x6+p4'] },
  { id: 19, region: 4, name: 'The Windy Pier', idea: 'Gusts push everyone along', intro: 'When the wind blows, it is a sprint to the right and a struggle to the left.', coins: 370, hp: 1.25,
    ways: [[[-20,50],[325,55],[345,145],[65,150],[50,240],[335,245],[345,335],[70,345],[70,435],[210,440],[320,462]]],
    spots: [[112,194],[128,380],[288,284],[288,92],[136,92],[240,398],[264,194],[56,104],[144,290],[216,92],[80,284],[304,380],[328,188]], kinds: { 8: 'sun', 6: 'catnip', 0: 'perch' }, wind: true,
    waves: ['c16', 'u6+d14', 'r6', 'g12+l6', 'u10+c8', 'v10+p3', 'n12+s8', 'u14+x4', 'r12+p4', 'b16+u8', 'o16+l12', 'v12+r8', 'u18+n10', 'x10+r10+u10'] },
  { id: 20, region: 4, name: 'Rock Pools', idea: 'Two paths share the middle', intro: 'They come from both sides, squeeze through the rocks together, and part again.', coins: 400, hp: 0.88,
    ways: [[[-20,70],[110,60],[195,150],[195,260],[75,300],[80,410],[200,462]], [[420,70],[290,60],[205,150],[205,260],[325,300],[320,410],[200,462]]],
    spots: [[144,206],[256,356],[136,362],[256,194],[200,68],[64,98],[328,98],[136,146],[200,308],[200,380],[272,134],[280,482],[112,476]], kinds: { 0: 'catnip', 3: 'sun', 4: 'perch', 8: 'dim' },
    waves: ['c18', 'r8+d16', 'u7', 'g12+s8', 'v10+l10', 'x9+p3', 'r14+c10', 'u16+n8', 'o16+p4', 'v14+b12', 'B1+r8', 's18+g12', 'n16+u12', 'r16+v10+p5'] },
  { id: 21, region: 4, name: 'The Lighthouse', idea: 'The light finds and marks them', intro: 'The keeper is asleep, but the light still turns. Whatever it touches is easier to beat.', coins: 390, hp: 1.15,
    ways: [[[-20,340],[45,290],[55,120],[200,50],[345,120],[350,280],[245,365],[100,375],[85,462]]],
    spots: [[64,344],[96,146],[296,134],[304,266],[168,428],[192,92],[232,320],[104,296],[312,194],[96,206],[328,368],[80,38],[320,38]], kinds: { 5: 'perch', 9: 'catnip', 3: 'sun' }, beam: { x: 200, y: 212, r: 190 },
    waves: ['c17', 's8+c4', 'r5+l5', 'u8+d18', 'n9+p3', 'v9+s7', 'g18', 'x10+u8', 'r14+p4', 'U1+s12', 'b20+o10', 'v14+n10', 'u20+r10', 'U1+r12+x6+p4'] },
  { id: 22, region: 4, name: "Olive's Grotto", idea: 'Two ways, one tide, eight arms', intro: 'Olive has laid out a place for every single treat. It would be rude not to stop this.', coins: 440, hp: 0.68,
    ways: [[[-20,130],[80,130],[120,50],[205,110],[150,210],[55,250],[70,360],[180,390],[200,462]], [[420,60],[330,75],[275,170],[345,250],[250,290],[330,380],[220,400],[200,462]]],
    spots: [[136,134],[240,350],[128,302],[360,146],[336,308],[280,434],[88,170],[240,212],[120,422],[248,104],[32,206],[48,74],[176,338]], kinds: { 0: 'catnip', 1: 'sun', 7: 'perch', 9: 'perch', 4: 'dim' },
    waves: ['c14', 'r5+d18', 'u8', 'v8+p3', 'g13+l8', 'r14+n8', 'x11+s10', 'u18+p4', 'W1+U1', 'v15+r8', 'o18+b14', 'n17+u12', 'r18+x8+p5', 'O1+u10+d30'] },
  { id: 23, region: 5, name: 'Pillow Meadow', idea: 'Soft patches slow them down', intro: 'Nobody walks fast through a field of pillows. Lost socks do not walk at all.', coins: 400, hp: 2.0,
    ways: [[[-20,410],[65,390],[60,280],[150,215],[70,130],[130,50],[250,65],[345,120],[265,205],[345,290],[210,310],[190,390],[330,410],[330,465]]],
    spots: [[264,344],[152,116],[256,134],[136,314],[344,218],[64,194],[328,356],[224,248],[112,374],[248,440],[56,440],[312,38],[72,32]], kinds: { 3: 'moon', 7: 'sun', 1: 'perch' }, zones: [{ kind: 'sleepy', x: 105, y: 215, r: 62 }, { kind: 'sleepy', x: 310, y: 250, r: 60 }],
    waves: ['c18', 'h6+d16', 'h10', 'v11+p3', 'b18+h6', 'r14+l10', 'n14+h8', 'x11+s10', 'h16+p4', 'g18+u10', 'v15+r8', 'h18+b14', 'o18+n12', 'h20+x8+p5'] },
  { id: 24, region: 5, name: 'The Two Doors', idea: 'In one door, out of the other', intro: 'In a dream, a door goes wherever it likes. This one goes to the other one.', coins: 400, hp: 1.7,
    ways: [[[-20,60],[130,60],[190,130],[80,180],[50,270],[60,350],[340,70],[345,165],[230,220],[330,300],[230,340],[120,420],[205,440],[320,462]]],
    spots: [[104,104],[224,398],[320,230],[232,284],[112,350],[296,128],[112,224],[288,380],[40,122],[224,164],[176,476],[96,284]], kinds: { 0: 'moon', 3: 'sun', 6: 'perch', 9: 'dim' }, hides: 'doors', tunnel: [576, 972],
    waves: ['c18', 'a2+c10', 'h10+l8', 'a3+d30', 'v12+p3', 'g16+a3', 'x11+h8', 'n16+a3', 'u18+s10', 'r16+a4', 'B1+U1', 'h20+p4', 'v16+a4', 'a5+g14+h14'] },
  { id: 25, region: 5, name: 'The Moon Stairs', idea: 'Moon cushions roll more 20s', intro: 'The moon left its cushions out again. Everything goes a little better on one of those.', coins: 400, hp: 1.6,
    ways: [[[-20,50],[70,55],[95,145],[205,130],[230,225],[335,215],[345,320],[225,330],[90,265],[55,365],[150,420],[270,410],[320,462]]],
    spots: [[272,272],[136,338],[168,212],[216,368],[32,116],[312,374],[128,86],[288,170],[208,260],[232,452],[104,206],[48,422],[112,452]], kinds: { 2: 'moon', 1: 'moon', 5: 'moon', 0: 'sun', 8: 'perch' },
    waves: ['c20', 'n8+d18', 'h9+a2', 'b15+l8', 'r16+p3', 'x12+a3', 's20+h8', 'v16+u10', 'g20+a3', 'W1+B1', 'n18+h12', 'o22+p5', 'u22+r12', 'v18+x10+a4+p5'] },
  { id: 26, region: 5, name: 'Three Little Gates', idea: 'More gates open as you go', intro: 'One gate now, one at wave 5, one at wave 9. You have been warned three times.', coins: 430, hp: 0.64,
    ways: [[[-20,120],[75,120],[110,220],[55,310],[110,395],[185,410],[200,462]], [[200,-20],[205,60],[165,150],[225,240],[195,330],[200,400],[200,462]], [[420,120],[325,120],[290,220],[345,310],[290,395],[215,410],[200,462]]],
    spots: [[256,320],[136,326],[248,146],[32,194],[280,446],[368,194],[152,242],[120,446],[136,86],[248,86],[368,254],[32,254],[48,68],[352,68]], kinds: { 1: 'sun', 0: 'moon', 6: 'catnip', 2: 'perch', 8: 'dim' }, opens: [4, 0, 8],
    waves: ['c14', 'h8+d14', 'n7+l5', 'g12+a2', 'r9+c10', 'u11+h6', 'v12+p4', 'x12+s12', 'a4+g16', 'n20+b14', 'W1+B1', 'U1+h16', 'o22+u14', 'v18+a4+p5', 'x14+h16+n12'] },
  { id: 27, region: 5, name: 'The Big Bath', idea: 'Rub-a-dub-dub', intro: 'It is warm. It is wet. It has feet. This is the one they tell kittens about.', coins: 460, hp: 0.84,
    ways: [[[-20,60],[110,55],[165,135],[60,190],[50,300],[165,310],[195,390],[200,462]], [[420,60],[290,55],[235,135],[340,190],[350,300],[235,310],[205,390],[200,462]]],
    spots: [[144,374],[80,110],[320,110],[280,248],[112,236],[256,374],[200,80],[200,278],[200,170],[120,434],[88,350],[320,350],[280,434],[32,146]], kinds: { 0: 'catnip', 8: 'moon', 3: 'sun', 4: 'perch', 7: 'dim' }, zones: [{ kind: 'sleepy', x: 200, y: 345, r: 58 }],
    waves: ['c22', 'h10+d22', 'r6+u5', 'v10+p3', 'a3+g14', 'b22+n10', 'F1+o10', 'x14+h12', 's24+l16', 'O1+r12', 'v18+a4', 'u24+n16', 'W1+B1+U1+d40', 'h24+x12+p5', 'T1+c20+a3'] },
];
export type Spawn = { t: number; foe: FoeId; way: number };
/** Turns "c5+d8 l3" into a list of who appears when. Groups alternate between ways in, and big groups arrive a little closer together. */
export function readWave(text: string, ways: number): Spawn[] {
  const out: Spawn[] = []; let start = 0, turn = 0;
  for (const part of text.split(' ')) {
    let end = start;
    part.split('+').forEach((g, k) => {
      const foe = LETTER[g[0]], n = Number(g.slice(1)), gap = FOES[foe].gap * (n > 10 ? 0.8 : 1);
      for (let i = 0; i < n; i++) { const t = start + k * 0.7 + i * gap; out.push({ t, foe, way: turn++ % ways }); end = Math.max(end, t); }
    });
    start = end + 2;
  }
  return out.sort((a, b) => a.t - b.t);
}
/** Endless mode: always the same waves for the same number, a little more each time. From the snow on, newer enemies join in. */
export function endlessWave(n: number, region = 0): string {
  if (region > 2) return farWave(n, region);
  const kinds = 'cdlvpsbxn', cost: Record<string, number> = { c: 1, d: 0.35, l: 1, v: 3, p: 2.6, s: 1.4, b: 1.3, x: 2.8, n: 2.2 };
  let budget = 9 + n * 1.7; const a = kinds[(n * 5 + 1) % 9], b = kinds[(n * 7 + 3) % 9], c = kinds[(n * 2 + 5) % 9];
  const parts: string[] = [];
  if (n % 5 === 4) { parts.push(`${'WBU'[Math.floor(n / 5) % 3]}1`); budget *= 0.55; }
  for (const [k, share] of [[a, 0.5], [b, 0.3], [c, 0.2]] as const) parts.push(k + Math.min(k === 'd' ? 60 : k === 'p' ? 5 : 26, Math.max(1, Math.round(budget * share / cost[k]))));
  return [...new Set(parts)].join('+');
}
const WEIGHT: Record<string, number> = { c: 1, d: 0.35, l: 1.1, v: 2.4, p: 2.4, s: 1.4, b: 1.4, x: 2.4, n: 2, o: 1.6, g: 1.7, r: 2.4, u: 1.7, h: 2, a: 3.4 };
/** What endless mode can send in each region. */
const FAR = ['', '', '', 'cdlvpsbxnog', 'cdlvpsbxnogru', 'cdlvpsbxnogruha'], DOGS = ['WBU', 'WBU', 'WBU', 'WFBU', 'WOBF', 'TWOF'];
function farWave(n: number, region: number): string {
  const kinds = FAR[region], pick = (a: number, b: number) => kinds[(n * a + b) % kinds.length], parts: string[] = []; let budget = 11 + n * 1.9;
  if (n % 5 === 4) { const d = DOGS[region]; parts.push(`${d[Math.floor(n / 5) % d.length]}1`); budget *= 0.55; }
  // the first group is always one of the newer kinds
  for (const [k, share] of [[kinds[9 + n % (kinds.length - 9)], 0.4], [pick(7, 3), 0.35], [pick(4, 6), 0.25]] as const) if (!parts.some(p => p[0] === k)) parts.push(k + Math.min(k === 'd' ? 60 : k === 'p' || k === 'a' ? 5 : 26, Math.max(1, Math.round(budget * share / WEIGHT[k]))));
  return parts.join('+');
}
/** Every kind endless mode can send on a map. */
export const endlessKinds = (m: GameMap): FoeId[] => (m.region > 2 ? [...FAR[m.region], ...DOGS[m.region]] : [...'cdlvpsbxnWBU']).map(k => LETTER[k]);
/** Harder levels mix one more kind of enemy into every wave after the first: something this map knows, but this wave does not have. */
function mixed(m: GameMap, n: number, text: string, level: number): string {
  const { extra } = LEVELS[level]; if (!extra || !n || !text) return text;
  const all = Object.keys(WEIGHT).filter(k => FOES[LETTER[k]].from <= m.id), fresh = all.filter(k => !text.includes(k)), pool = fresh.length ? fresh : all, k = pool[(n * 5 + m.id + level * 3) % pool.length];
  return `${text}+${k}${Math.max(1, Math.round((2 + n * 0.45) * extra / WEIGHT[k]))}`;
}
export const waveText = (m: GameMap, n: number, endless: boolean, level = 1) => mixed(m, n, n < m.waves.length ? m.waves[n] : endless ? endlessWave(n, m.region) : '', level);
