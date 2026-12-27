import type { Circle } from '../core/walk.ts';
import { facing, type Spot } from './map.ts';

/**
 * Where the roads leave the square. The one that is missing at its right side leans on a broom.
 * None stands south of the middle of the square, because the camera would look right through it.
 */
export const LAMPS: readonly Spot[] = [
  facing(-2.7, 19.8),
  facing(3.7, 19),
  facing(11.2, 9.9),
  facing(-9.6, -1.4),
  facing(-1.2, -6.4),
  facing(9.2, -2.6),
  facing(-2.6, -16.6),
];

/** Whoever is tired may look at the professor. */
export const BENCHES: readonly Spot[] = [
  facing(-6.2, 13.9),
  facing(6.9, 13.3),
  facing(10.8, 0.4),
  facing(-4.6, -5.4),
];

/** What stands in the way in the village. */
export const IN_THE_VILLAGE: readonly Circle[] = [
  ...LAMPS.map(({ x, z }) => ({ x, z, radius: 0.22 })),
  ...BENCHES.flatMap(({ x, z, turn }) =>
    [-0.45, 0, 0.45].map((aside) => ({
      x: x + aside * Math.cos(turn),
      z: z - aside * Math.sin(turn),
      radius: 0.24,
    })),
  ),
];
