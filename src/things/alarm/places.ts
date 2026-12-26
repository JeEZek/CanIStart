import type { Circle } from '../../core/walk.ts';

/** The bell hangs here, a little behind the zero point, so that it does not hide who pulls. */
export const PIVOT = { y: 4.15, z: -0.5 };

/** Where everything around the bell stands. */
export const POST = { x: 0, z: -1.9, radius: 0.35 };
export const HOUSE = { x: 2.7, z: -3.3 };
export const SIGN_AT = { x: -4.4, z: 1.4, turn: 0.2 };
/** The pillow lies on this side of the bed. */
export const BEDS = [
  { x: -2.7, z: -2.9, side: -1 },
  { x: 4.3, z: 0.7, side: 1 },
] as const;
/** This height the mattress has. */
export const BED_HEIGHT = 0.5;

const row = (x: number, z: number, sides: readonly number[], radius: number): readonly Circle[] =>
  sides.map((side) => ({ x: x + side, z, radius }));

/** What nobody can walk through. The space around the rope stays free. */
export const OBSTACLES: readonly Circle[] = [
  POST,
  ...BEDS.flatMap(({ x, z }) => row(x, z, [-0.7, 0, 0.7], 0.55)),
  ...row(HOUSE.x, HOUSE.z, [-0.6, 0.6], 1.05),
  ...row(SIGN_AT.x, SIGN_AT.z, [-0.95, 0, 0.95], 0.3),
];
