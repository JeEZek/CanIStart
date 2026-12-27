import type { Point } from '../../core/grab.ts';

/** A row of points. The first one is tied to the car, the last one is the far end of the loop. */
export interface Rope {
  readonly at: readonly Point[];
  /** Where they were one step before. */
  readonly before: readonly Point[];
}

/** Something draws the loop to a point, so much of the way in every step. */
export interface Draws {
  readonly to: Point;
  readonly haste: number;
}

export const LINKS = 10;
/** So many of them at the end are the loop. */
export const LOOP_LINKS = 3;
export const THICK = 0.052;
/** The loop lies on the road, so far from where the rope is tied, and so quickly it falls back there. */
const LIES = { x: -0.88, y: -0.56, z: 0.75, haste: 0.12 };

const between = (from: Point, to: Point, part: number): Point => ({
  x: from.x + (to.x - from.x) * part,
  y: from.y + (to.y - from.y) * part,
  z: from.z + (to.z - from.z) * part,
});

/** All points stand in one straight line. */
const span = (tied: Point, end: Point): readonly Point[] =>
  Array.from({ length: LINKS + 1 }, (_, i) => between(tied, end, i / LINKS));

const lieAt = ({ x, y, z }: Point): Point => ({ x: x + LIES.x, y: y + LIES.y, z: z + LIES.z });

/** One step of the rope. Without `draws` nobody touches it. */
export function moveRope({ at }: Rope, tied: Point, draws: Draws | null): Rope {
  const { to, haste } = draws ?? { to: lieAt(tied), haste: LIES.haste };
  return { at: span(tied, between(at[LINKS] ?? to, to, haste)), before: at };
}

/** It hangs down from the car to the road. */
export function layRope(tied: Point): Rope {
  const at = span(tied, lieAt(tied));
  return { at, before: at };
}
