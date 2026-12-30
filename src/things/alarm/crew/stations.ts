import { HYDRANT } from '../places.ts';
import type { Way } from '../ways.ts';

/** The way on which the hose rolls from the hydrant to the burning house. */
export const HOSE = { from: { x: -1.95, z: -0.72 }, to: { x: 1.9, z: -0.6 } } as const;
export const HOSE_LONG = Math.hypot(HOSE.to.x - HOSE.from.x, HOSE.to.z - HOSE.from.z);
/** He pushes the roll from so far behind it. */
export const BEHIND = 0.46;

/** Where the firemen run after the alarm. In front of their beds they get on their feet. */
export const STATIONS = {
  left: { x: -3, z: -2.02 },
  right: { x: 4.1, z: 0.32 },
  /** Between his bed and the hydrant he runs around it. */
  aside: { x: HYDRANT.x - 0.6, z: HYDRANT.z + 0.1 },
  pushes: { x: HOSE.from.x - BEHIND, z: HOSE.from.z },
  /** He runs in front of the bell, not over the hose. */
  middle: { x: 0.2, z: 0.35 },
  opens: { x: HYDRANT.x + 0.02, z: HYDRANT.z + 0.52 },
  back: { x: -0.6, z: 0.1 },
  helps: { x: HOSE.to.x - 1.2, z: HOSE.to.z + 0.32 },
  beforeBed: { x: 3, z: 0.35 },
  bed: { x: 4.45, z: 0 },
} as const;
/** The middle of the burning house. */
export const FIRE: Way = { x: 3.2, z: -2.6 };

/** A point of the hose, `part` of its way to the house. */
export const alongHose = (part: number): Way => ({
  x: HOSE.from.x + (HOSE.to.x - HOSE.from.x) * part,
  z: HOSE.from.z + (HOSE.to.z - HOSE.from.z) * part,
});
