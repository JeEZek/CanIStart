import type { Circle } from '../../core/walk.ts';

interface Spot {
  readonly x: number;
  readonly z: number;
}

/** The pedestal and the cardboard are turned, so that everybody sees how thin he is, and the evening sun shines on him. */
export const TURN = -0.5;

/** So high the famous one stands, and so high the real one. */
export const PEDESTAL_HIGH = 0.62;
export const PILE_HIGH = 1;
/** So far before the middle of the pedestal he stands, and there the pedestal ends. */
export const FRONT = 0.2;
export const RIM = 0.57;

/** A place in front of the turned pedestal: `across` along it, `before` in front of it. */
export const beside = (across: number, before: number): Spot => ({
  x: across * Math.cos(TURN) + before * Math.sin(TURN),
  z: before * Math.cos(TURN) - across * Math.sin(TURN),
});

/** The distances leave small hollows between the circles. There he stops and pushes instead of sliding off. */
export const PEDESTAL: readonly Circle[] = [-1.35, -0.45, 0.45, 1.35].map((across) => ({
  ...beside(across, 0),
  radius: 0.45,
}));
/** Where the broom stands on the ground. Nobody is stopped by a broom, but he kicks it. */
export const BROOM: Circle = { ...beside(1, -2), radius: 0.3 };

/** A strip of tape on his gown. */
export interface Tape {
  /** So far to his side it comes to his lower edge, and so much farther with every meter down. */
  readonly low: number;
  readonly slope: number;
  /** So high it begins. */
  readonly high: number;
}

/** Nothing but these holds him. They go down over the pedestal, and their loose ends hang over its rim. */
export const TAPES: readonly Tape[] = [
  { low: -1, slope: -0.42, high: 0.95 },
  { low: 0.13, slope: 0.05, high: 0.56 },
  { low: 1, slope: 0.42, high: 0.92 },
];

/** How far to the side a strip is, so far below his lower edge, or before it on the pedestal. */
export const acrossAt = ({ low, slope }: Tape, down: number): number => low + slope * down;

export const BOOKS: Circle = { x: -3.2, z: -1.1, radius: 0.5 };
export const FANS: readonly Spot[] = [
  { x: -2, z: 2.2 },
  { x: -3.45, z: 1.35 },
  { x: 2.1, z: 1.9 },
];
export const SIGN_AT = { x: 4.3, z: 1.9, turn: -0.25 };

export const OBSTACLES: readonly Circle[] = [
  ...PEDESTAL,
  BOOKS,
  ...FANS.map((fan) => ({ ...fan, radius: 0.25 })),
  ...[-0.95, 0, 0.95].map((side) => ({ x: SIGN_AT.x + side, z: SIGN_AT.z, radius: 0.25 })),
];
