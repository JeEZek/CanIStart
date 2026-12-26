import type { Circle } from '../../core/walk.ts';

/** The bell hangs here, a little behind the zero point, so that it does not hide who pulls. */
export const PIVOT = { y: 4.15, z: -0.5 };

/** Where everything around the bell stands. */
export const POST = { x: 0, z: -1.9, radius: 0.35 };

/** What nobody can walk through. */
export const OBSTACLES: readonly Circle[] = [POST];
