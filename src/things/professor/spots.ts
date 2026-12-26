import type { Circle } from '../../core/walk.ts';

/** The pedestal and the cardboard are turned, so that everybody sees how thin he is. */
export const TURN = 0.5;

/** The distances leave small hollows between the circles. There he stops and pushes instead of sliding off. */
export const PEDESTAL: readonly Circle[] = [-1.35, -0.45, 0.45, 1.35].map((across) => ({
  x: across * Math.cos(TURN),
  z: -across * Math.sin(TURN),
  radius: 0.45,
}));
export const SIGN_AT = { x: 4.3, z: 1.9, turn: -0.25 };

export const OBSTACLES: readonly Circle[] = [
  ...PEDESTAL,
  ...[-0.95, 0, 0.95].map((side) => ({ x: SIGN_AT.x + side, z: SIGN_AT.z, radius: 0.25 })),
];
