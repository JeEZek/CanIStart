/** The measures of the house. The script for Blender uses the same ones. */

/** A place in the house: `x` along the front, `deep` behind it. Before the front `deep` is below 0. */
export interface Spot {
  readonly x: number;
  readonly deep: number;
}

/** Where the middle of the front stands and how it is turned: one sees the front and what is behind it. */
export const HOUSE = { x: -1.5, z: 0.9, turn: -0.96 };
/** Half of the front. */
export const HALF = 1.8;
const WALL = 1.8;
export const TOP = 3.66;
export const SLOPE = Math.atan2(TOP - WALL, HALF);

/** So far behind the front the folds begin. */
export const BEHIND = 0.14;
/** So far behind it the orange edge stands while all folds are closed, and when the house is whole. */
export const FOLDED = 0.5;
export const FULL = 4.2;
export const FOLDS = 5;
/** Always two panels of a wall or of the roof make one fold. */
export const PANELS = FOLDS * 2;
/** So deep is one panel when it is flat. */
export const PANEL = (FULL - BEHIND) / PANELS;
/** The boards and the tiles stand out so far. The folds turn around this line. */
export const SKIN = 0.044;

/** The middle of the door, and how far behind the front the two windows of the side wall are. */
export const DOOR = -0.75;
export const WINDOWS = [BEHIND + PANEL * 3, BEHIND + PANEL * 7] as const;
/** The upper end of the chimney. */
export const CHIMNEY = { x: 0.72, y: 4.22, z: -2.55 };
/** It lies on the foot of the beam that holds the front. */
export const SANDBAG: Spot = { x: 1.2, deep: 1.3 };
/** The table with the family, from the one next to the front to the one at the back. */
export const TABLE: Spot = { x: 0, deep: 2.5 };
export const FAMILY: readonly Spot[] = [
  { x: -0.1, deep: 1.6 },
  { x: -0.85, deep: 2.7 },
  { x: 0.25, deep: 3.4 },
];
/** Here the cloud hangs over the table. */
export const CLOUD: Spot = { x: 0.35, deep: 3.1 };

const COS = Math.cos(HOUSE.turn);
const SIN = Math.sin(HOUSE.turn);

/** A point of the ground that is told from the middle of the whole thing. */
export interface Ground {
  readonly x: number;
  readonly z: number;
}

export function toHouse({ x, z }: Ground): Spot {
  const right = x - HOUSE.x;
  const near = z - HOUSE.z;
  return { x: right * COS - near * SIN, deep: -right * SIN - near * COS };
}

export const fromHouse = ({ x, deep }: Spot): Ground => ({
  x: HOUSE.x + x * COS - deep * SIN,
  z: HOUSE.z - x * SIN - deep * COS,
});
