import type { Point } from '../../core/grab.ts';
import type { Circle } from '../../core/walk.ts';
import { solidSign } from '../../shared/sign.ts';

export const SLICES = 8;
/** The slice at the front, on the side of the camera. Its crust is orange and sticks out over the edge of the table. */
export const FRONT = 0;
/** The slices at which the guests pull: on the right and behind, where the sign does not hide them. */
export const GUESTS: readonly number[] = [2, 5, 3];
/** The height at which the pizza lies, and its size from the middle to the end of the crust. */
export const TOP = 0.72;
export const LONG = 1.5;
/** So far the front slice has been pulled out already. */
export const OUT = 0.72;
/** Where hands hold a slice: so far from its end and so high above its lower side. */
export const GRIP = { along: 0.06, high: 0.1 };
/** Here hands take its crust when it is at the table, and here the glue wants it back. */
export const CRUST: Point = { x: 0, y: 0.72, z: 2.23 };
/** So far from the middle a guest has his feet: at the edge of the table while he pulls, on the ground when he eats. */
export const EDGE = 1.99;
export const FEET = 2.5;
export const SIGN_AT = { x: -4.15, z: 0.6, turn: 0.2 };

/** Where a slice points, in radians. 0 is towards the camera. */
export const angleOf = (slice: number): number => (slice / SLICES) * Math.PI * 2;

/** So near that nobody gets between a guest and the table. */
const GUEST = { away: 2.4, radius: 0.45 };

/** The table with the crust that sticks out, and everybody who is glued to it. */
export const DINNER: readonly Circle[] = [
  { x: 0, z: 0, radius: 1.7 },
  { x: 0, z: 1.72, radius: 0.5 },
  ...GUESTS.map((slice) => ({
    x: Math.sin(angleOf(slice)) * GUEST.away,
    z: Math.cos(angleOf(slice)) * GUEST.away,
    radius: GUEST.radius,
  })),
];

/** Chairs that nobody sits on, and where they look. The first one has fallen over. Nothing stands where somebody pulls. */
export const CHAIRS = [
  { x: -2.6, z: 3.3, radius: 0.42, turn: 2.4 },
  { x: -2.75, z: -0.3, radius: 0.3, turn: 1.3 },
  { x: 3, z: 3.6, radius: 0.3, turn: -2.6 },
];
/** In the end the bottle lies in it. */
export const BIN: Circle = { x: 4.7, z: -0.3, radius: 0.55 };

export const OBSTACLES: readonly Circle[] = [
  ...DINNER,
  ...CHAIRS,
  BIN,
  // The circles do not turn with the board, or its right end would close the way between it and the chair behind it.
  ...solidSign({ ...SIGN_AT, turn: 0 }),
];
