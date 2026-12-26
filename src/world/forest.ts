import type { Circle } from '../core/walk.ts';
import { dice } from './dice.ts';
import { AT_THE_BORDERS, CLEARINGS, HALF, HILL, HOUSES, heightAt, isMeadow, START } from './map.ts';
import { fromTrail } from './trail.ts';

const TREES = 420;
const TRUNK = 0.3;
const SPACE = 2.3;
const TRAIL = 1.9;
/** No trees in the wet. */
const DRY = 0.45;
/** Along the walls stand more trees, closer together. They hide where the painted sky meets the grass. */
const AT_WALLS = { trees: 190, space: 1.75, deep: 6, side: 0.4 };

interface Forest {
  readonly trees: readonly Circle[];
  readonly obstacles: readonly Circle[];
}

/** Fills the land with trees. */
export function plantForest(): Forest {
  const houses = HOUSES.map(({ x, z }) => ({ x, z, radius: 1.8 }));
  const free: Circle[] = [
    ...houses.map((house) => ({ ...house, radius: 3.4 })),
    { ...HILL, radius: 4.5 },
    { ...START, radius: 6 },
    ...CLEARINGS,
  ];

  const trees: Circle[] = [];
  const plant = (x: number, z: number, space: number) => {
    if (!isMeadow(x, z) || heightAt(x, z) < DRY) return;
    if (free.some((circle) => Math.hypot(circle.x - x, circle.z - z) < circle.radius)) return;
    if (trees.some((tree) => Math.hypot(tree.x - x, tree.z - z) < space)) return;
    if (fromTrail(x, z) < TRAIL) return;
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
