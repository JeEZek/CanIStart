import type { Circle } from '../core/walk.ts';
import type { Models } from '../shared/model.ts';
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
import type { Sightline } from '../world/forest.ts';
import { BAY, HILL, SQUARE } from '../world/map.ts';
import { type Place, type Placed, putDown } from './placing.ts';

/** These live in the lake and on its shore. */
export const AT_THE_LAKE: readonly Place<Extra>[] = [
  { create: createWhale, x: BAY.x, z: BAY.z - 0.5, radius: 2.2 },
  { create: createQuarrel, x: 18.6, z: 7.4, radius: 3.3 },
  { create: createBeach, x: 34.8, z: 2.7, radius: 2 },
];

/** The coffee shop is also on the map of Kirill. */
export const SHOP: Place<Extra> = { create: createShop, x: -4.2, z: -10, radius: 3.5 };

/** Along the roads, each of them alone. So far from the broken things that nobody takes a joke for something to repair. */
export const IN_THE_FOREST: readonly Place<Extra>[] = [
  { create: createWelcome, x: 1.1, z: 37.6, radius: 2.1 },
  { create: createNorths, x: 3.2, z: 29.4, radius: 1.4 },
  { create: createBush, x: 11.4, z: 26.6, radius: 2.2 },
  { create: createGoldfish, x: -8.4, z: -4.8, radius: 1.8 },
  { create: createBroom, x: 12.6, z: 4.2, radius: 2 },
  SHOP,
  { create: createElephant, x: 36.6, z: 13, radius: 2.4 },
  { create: createMonument, x: 11.2, z: -31, radius: 1.8, isHard: true },
  { create: createPenguin, x: 0.4, z: -41.6, radius: 1.8 },
  { create: createUniqueHouses, x: -27.6, z: 10, radius: 4 },
  { create: createStone, x: -37, z: -3.4, radius: 2.2, isHard: true },
  { create: createParrot, x: -34.6, z: -21.4, radius: 2 },
  { create: createBrick, x: -26, z: -27, radius: 2, isHard: true },
  { create: createSheet, x: -37.8, z: -36, radius: 3.4 },
];

const ALL = [...AT_THE_LAKE, ...IN_THE_FOREST];

/** The room that the small jokes need. */
export const EXTRAS_ROOM: readonly Circle[] = ALL;

/** Where one stands on stone. */
export const HARD: readonly Circle[] = ALL.filter(({ isHard }) => isHard);

/** From the square one sees the lighthouse. */
export const EXTRAS_LOOKS: readonly Sightline[] = [{ from: SQUARE, to: HILL }];

/** Small jokes that nobody has to repair. Nobody has to find them all. */
export const placeExtras = (models: Models): Placed<Extra> => putDown(ALL, models);
