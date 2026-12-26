import type { Circle } from '../../core/walk.ts';

/** The bell hangs here, a little behind the zero point, so that it does not hide who pulls. */
export const PIVOT = { y: 4.15, z: -0.5 };

/** Where everything around the bell stands. */
export const POST = { x: 0, z: -1.9, radius: 0.35 };
export const SIGN_AT = { x: -4.4, z: 1.4, turn: 0.2 };

/** What nobody can walk through. The space around the rope stays free. */
export const OBSTACLES: readonly Circle[] = [
  POST,
  ...[-0.95, 0, 0.95].map((side) => ({ x: SIGN_AT.x + side, z: SIGN_AT.z, radius: 0.3 })),
];
