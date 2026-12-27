import type { Circle } from '../core/walk.ts';
import { dice } from './dice.ts';
import {
  AT_THE_BORDERS,
  CLEARINGS,
  HALF,
  HILL,
  HOUSES,
  heightAt,
  isMeadow,
  type Point,
  START,
} from './map.ts';
import { fromRoads } from './roads.ts';

const TREES = 420;
const TRUNK = 0.3;
const SPACE = 2.3;
/** So far from the edge of a road. */
const BESIDE = 1;
/** From the start one has to see the first thing and its sign at once. */
const FIRST_SIGHT: Circle = { x: -2.5, z: 32, radius: 4.8 };
/** No trees in the wet. */
const DRY = 0.45;
/** Along the walls stand more trees, closer together. They hide where the painted sky meets the grass. */
const AT_WALLS = { trees: 190, space: 1.75, deep: 6, side: 0.4 };

/** Who stands `from` should see what stands `to`, for example read its sign. */
export interface Sightline {
  readonly from: Point;
  readonly to: Point;
}
/** The camera is so far behind the visitor. Through trees between the two of them one sees anyway. */
const BEHIND = 9;
/** On both sides of such a look a tree has room for its branches. */
const BRANCHES = 1.7;

/** No tree may hide what one should see: a row of places from it almost to the visitor. */
function keepFree({ from, to }: Sightline): Circle[] {
  const x = from.x - to.x;
  const z = from.z + BEHIND - to.z;
  const long = Math.hypot(x, z);
  return Array.from({ length: Math.max(0, Math.ceil(long - BEHIND)) }, (_, i) => ({
    x: to.x + (x * i) / long,
    z: to.z + (z * i) / long,
    radius: BRANCHES,
  }));
}

interface Forest {
  readonly trees: readonly Circle[];
  readonly obstacles: readonly Circle[];
}

/**
 * Fills the land with trees. `clearings` are the places of the broken things, the forest leaves room for them.
 * And no tree stands in the way of the `looks`.
 */
export function plantForest(clearings: readonly Circle[], looks: readonly Sightline[]): Forest {
  const houses = HOUSES.map(({ x, z }) => ({ x, z, radius: 1.8 }));
  const free: Circle[] = [
    ...clearings,
    // The camera looks from here, so nothing may stand in front of a broken thing.
    ...clearings.map(({ x, z, radius }) => ({ x, z: z + radius * 0.9, radius: radius * 0.8 })),
    ...houses.map((house) => ({ ...house, radius: 3.4 })),
    { ...HILL, radius: 4.5 },
    { ...START, radius: 6 },
    FIRST_SIGHT,
    ...looks.flatMap(keepFree),
    ...CLEARINGS,
  ];

  const trees: Circle[] = [];
  const plant = (x: number, z: number, space: number) => {
    if (!isMeadow(x, z) || heightAt(x, z) < DRY) return;
    if (free.some((circle) => Math.hypot(circle.x - x, circle.z - z) < circle.radius)) return;
    if (trees.some((tree) => Math.hypot(tree.x - x, tree.z - z) < space)) return;
    if (fromRoads(x, z) < BESIDE) return;
    trees.push({ x, z, radius: TRUNK });
  };

  const roll = dice(11);
  for (let tries = 0; trees.length < TREES && tries < TREES * 40; tries++)
    plant((roll() - 0.5) * 2 * HALF, (roll() - 0.5) * 2 * HALF, SPACE);

  // These come last, so that the forest before them stays as it was.
  const all = trees.length + AT_WALLS.trees;
  for (let tries = 0; trees.length < all && tries < AT_WALLS.trees * 40; tries++) {
    const wall = roll();
    const along = (roll() - 0.5) * 2 * HALF;
    const away = HALF - roll() * AT_WALLS.deep;
    if (wall < AT_WALLS.side) plant(-away, along, AT_WALLS.space);
    else if (wall < AT_WALLS.side * 2) plant(away, along, AT_WALLS.space);
    else plant(along, -away, AT_WALLS.space);
  }
  return {
    trees,
    obstacles: [...houses, { ...HILL, radius: 1.3 }, ...AT_THE_BORDERS, ...trees],
  };
}
