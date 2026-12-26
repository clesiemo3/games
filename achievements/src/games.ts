// Every public game, in the order the page shows them. A new game: add its list here.
import type { FeatList } from '../../shared/feats.ts';
import { FEATS as catnapQuilt } from '../../catnap-quilt/src/feats.ts';
import { FEATS as thriceNice } from '../../thrice-nice/src/feats.ts';
import { FEATS as asAdvertised } from '../../as-advertised/src/feats.ts';
import { FEATS as catnapsAndCatacombs } from '../../catnaps-and-catacombs/src/feats.ts';
import { FEATS as thimbleAndTome } from '../../thimble-and-tome/src/feats.ts';
import { FEATS as pawsAndParapets } from '../../paws-and-parapets/src/feats.ts';
import { FEATS as pocketVoid } from '../../pocket-void/src/feats.ts';
import { FEATS as goodFetch } from '../../good-fetch/src/feats.ts';
import { FEATS as offTheCouch } from '../../off-the-couch/src/feats.ts';
import { FEATS as windowSeat } from '../../window-seat/src/feats.ts';
import { FEATS as stitchInNine } from '../../stitch-in-nine/src/feats.ts';
import { FEATS as pillowFort } from '../../pillow-fort/src/feats.ts';

export const GAMES: FeatList[] = [catnapQuilt, pawsAndParapets, thimbleAndTome, thriceNice, pocketVoid, asAdvertised, catnapsAndCatacombs, goodFetch, stitchInNine, windowSeat, offTheCouch, pillowFort];
