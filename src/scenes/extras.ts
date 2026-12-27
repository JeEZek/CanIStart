import type { Circle } from '../core/walk.ts';
import { createBeach } from '../world/extras/beach.ts';
import { createBrick } from '../world/extras/brick.ts';
import { createBroom } from '../world/extras/broom.ts';
import { createBush } from '../world/extras/bush.ts';
import type { Extra } from '../world/extras/contract.ts';
import { createElephant } from '../world/extras/elephant.ts';
import { createGoldfish } from '../world/extras/goldfish.ts';
import { createMonument } from '../world/extras/monument.ts';
import { createNorths } from '../world/extras/norths.ts';
import { createParrot } from '../world/extras/parrot.ts';
import { createPenguin } from '../world/extras/penguin.ts';
import { createQuarrel } from '../world/extras/quarrel.ts';
import { createSheet } from '../world/extras/sheet.ts';
import { createShop } from '../world/extras/shop.ts';
import { createStone } from '../world/extras/stone.ts';
import { createUniqueHouses } from '../world/extras/uniqueHouses.ts';
import { createWelcome } from '../world/extras/welcome.ts';
import { createWhale } from '../world/extras/whale.ts';
import { BAY } from '../world/map.ts';
import { type Place, type Placed, putDown } from './placing.ts';

/** From above nobody recognizes a small joke between the trees. */
const SIGHT = { far: 32, perMeter: 0, shadows: 18, tooClose: 7.6 };

/** These live in the lake and on its shore. */
export const AT_THE_LAKE: readonly Place<Extra>[] = [
  { create: createWhale, x: BAY.x, z: BAY.z - 0.5, radius: 2.2 },
  { create: createQuarrel, x: 10.5, z: 6.8, radius: 3.3 },
  { create: createBeach, x: 23.2, z: -0.2, radius: 2 },
];

/** Between the broken things, so far from them that nobody takes a joke for something to repair. */
export const IN_THE_FOREST: readonly Place<Extra>[] = [
  { create: createWelcome, x: 1.7, z: 34.8, radius: 3.1 },
  { create: createNorths, x: 7, z: 31, radius: 1.4 },
  { create: createGoldfish, x: 1.5, z: 20, radius: 1.8 },
  { create: createMonument, x: 7.3, z: 12.3, radius: 1.8 },
  { create: createUniqueHouses, x: -20, z: 23, radius: 4 },
  { create: createSheet, x: 27, z: 24, radius: 3.4 },
  { create: createStone, x: -20, z: 3, radius: 2.2 },
  { create: createBrick, x: -15.2, z: 0.2, radius: 2 },
  { create: createElephant, x: 31, z: 2, radius: 2.4 },
  { create: createParrot, x: 2.8, z: -10.5, radius: 2 },
  { create: createBush, x: 2, z: -17, radius: 2.2 },
  { create: createShop, x: -19.3, z: -25.5, radius: 3.5 },
  { create: createBroom, x: 20, z: -24, radius: 2.2 },
  { create: createPenguin, x: -4.5, z: -41, radius: 1.8 },
];

const ALL = [...AT_THE_LAKE, ...IN_THE_FOREST];

/** The room that the small jokes need. */
export const EXTRAS_ROOM: readonly Circle[] = ALL;

/** Small jokes that nobody has to repair. Nobody has to find them all. */
export const placeExtras = (): Placed<Extra> => putDown(ALL, SIGHT);
