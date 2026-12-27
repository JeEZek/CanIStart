import type { Circle } from '../../core/walk.ts';

export const SLICES = 8;
/** The slice at the front. Its crust is orange. */
export const FRONT = 0;
/** The height of the table and the size of the pizza from its middle to the crust. */
export const TOP = 0.72;
export const LONG = 1.9;
export const SIGN_AT = { x: -4.15, z: 2, turn: 0.2 };

/** Where a slice points, in radians. 0 is towards the camera. */
export const angleOf = (slice: number): number => (slice / SLICES) * Math.PI * 2;

export const TABLE: Circle = { x: 0, z: 0, radius: 1.7 };

export const OBSTACLES: readonly Circle[] = [
  TABLE,
  ...[-0.95, 0, 0.95].map((side) => ({ x: SIGN_AT.x + side, z: SIGN_AT.z, radius: 0.3 })),
];
