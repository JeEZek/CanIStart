import type { Circle } from '../core/walk.ts';
import { dice } from './dice.ts';
import { HALF, HILL, HOUSES, heightAt, isMeadow, START } from './map.ts';
import { fromTrail } from './trail.ts';

const TREES = 420;
const TRUNK = 0.3;
const SPACE = 2.3;
const TRAIL = 1.9;
/** No trees in the wet. */
const DRY = 0.45;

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
  ];

  const trees: Circle[] = [];
  const plant = (x: number, z: number) => {
    if (!isMeadow(x, z) || heightAt(x, z) < DRY) return;
    if (free.some((circle) => Math.hypot(circle.x - x, circle.z - z) < circle.radius)) return;
    if (trees.some((tree) => Math.hypot(tree.x - x, tree.z - z) < SPACE)) return;
    if (fromTrail(x, z) < TRAIL) return;
    trees.push({ x, z, radius: TRUNK });
  };

  const roll = dice(11);
  for (let tries = 0; trees.length < TREES && tries < TREES * 40; tries++)
    plant((roll() - 0.5) * 2 * HALF, (roll() - 0.5) * 2 * HALF);
  return {
    trees,
    obstacles: [...houses, { ...HILL, radius: 1.3 }, ...trees],
  };
}
