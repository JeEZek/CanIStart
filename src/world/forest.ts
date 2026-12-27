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
import { findViews } from './views.ts';
import { IN_THE_VILLAGE } from './village.ts';
import { woodAt } from './wood.ts';

/** So many seeds fall. Where the wood is thick, most of them find no room. */
const SEEDS = 14_000;
const TRUNK = 0.3;
const SPACE = 2;
/** So far from the edge of a road. */
const BESIDE = 0.9;
/** Between the camera and somebody on a road there stands only such a part of the trees. */
const IN_FRONT = 0.2;
/** No trees in the wet. */
const DRY = 0.45;
/** Along the walls stand more trees, closer together. They hide where the painted sky meets the grass. */
const AT_WALLS = { trees: 190, space: 1.75, deep: 6, side: 0.4, firs: 0.6 };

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

/** Somebody has planted these at the village and along its roads. Wild trees keep away from it. */
const GARDENS: readonly (readonly [x: number, z: number])[] = [
  [-15.4, -4.4],
  [-9.4, -12.4],
  [-1.4, -13.2],
  [9.8, -9.8],
  [11, -6.6],
  [17.4, -5.8],
  [21.4, -13.4],
  [-17.4, 11.8],
  [-21.6, 10.4],
  [17.6, 15.6],
  [38.4, 7.4],
  [12.6, 17.4],
];

export interface PlantedTree extends Circle {
  /** Without it nobody has decided yet. */
  readonly isFir?: boolean;
}

interface Forest {
  readonly trees: readonly PlantedTree[];
  readonly obstacles: readonly Circle[];
}

/**
 * Fills the land with trees. `clearings` are the places of the broken things and of the jokes: the forest leaves room for
 * them, and no tree hides one of them from somebody on a road. And no tree stands in the way of the other `looks`.
 */
export function plantForest(clearings: readonly Circle[], looks: readonly Sightline[]): Forest {
  const houses = HOUSES.map(({ x, z }) => ({ x, z, radius: 1.8 }));
  const hides = findViews(clearings);
  const free: Circle[] = [
    ...clearings,
    // The camera looks from here, so nothing may stand in front of a broken thing.
    ...clearings.map(({ x, z, radius }) => ({ x, z: z + radius * 0.9, radius: radius * 0.8 })),
    ...houses.map((house) => ({ ...house, radius: 3.4 })),
    { ...HILL, radius: 4.5 },
    { ...START, radius: 6 },
    ...looks.flatMap(keepFree),
    ...CLEARINGS,
  ];

  const roll = dice(11);
  const trees: PlantedTree[] = [];
  const plant = (x: number, z: number, space: number, isFir: boolean) => {
    if (!isMeadow(x, z) || heightAt(x, z) < DRY) return;
    const hidden = hides(x, z);
    if (hidden === 'words' || (hidden === 'him' && roll() > IN_FRONT)) return;
    if (free.some((circle) => Math.hypot(circle.x - x, circle.z - z) < circle.radius)) return;
    if (trees.some((tree) => Math.hypot(tree.x - x, tree.z - z) < space)) return;
    if (fromRoads(x, z) < BESIDE) return;
    trees.push({ x, z, radius: TRUNK, isFir });
  };

  for (const [x, z] of GARDENS) plant(x, z, SPACE, false);
  for (let i = 0; i < SEEDS; i++) {
    const [x, z] = [(roll() - 0.5) * 2 * HALF, (roll() - 0.5) * 2 * HALF];
    const { thick, firs } = woodAt(x, z);
    if (roll() < thick) plant(x, z, SPACE, roll() < firs);
  }

  // These come last, so that the forest before them stays as it was.
  const all = trees.length + AT_WALLS.trees;
  for (let tries = 0; trees.length < all && tries < AT_WALLS.trees * 40; tries++) {
    const wall = roll();
    const along = (roll() - 0.5) * 2 * HALF;
    const away = HALF - roll() * AT_WALLS.deep;
    const isFir = roll() < AT_WALLS.firs;
    if (wall < AT_WALLS.side) plant(-away, along, AT_WALLS.space, isFir);
    else if (wall < AT_WALLS.side * 2) plant(away, along, AT_WALLS.space, isFir);
    else plant(along, -away, AT_WALLS.space, isFir);
  }
  return {
    trees,
    obstacles: [
      ...houses,
      { ...HILL, radius: 1.3 },
      ...IN_THE_VILLAGE,
      ...AT_THE_BORDERS,
      ...trees,
    ],
  };
}
