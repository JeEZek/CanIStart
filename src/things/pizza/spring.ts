import type { Point } from '../../core/grab.ts';
import { STEP_SECONDS } from '../../core/steps.ts';

/** Something that swings back to its place, past it, and calms down there. */
export interface Spring {
  readonly at: Point;
  readonly speed: Point;
}

const NOWHERE: Point = { x: 0, y: 0, z: 0 };
export const REST: Spring = { at: NOWHERE, speed: NOWHERE };

interface Feel {
  /** How hard it wants back, and how soon it calms down. */
  readonly pull: number;
  readonly brake: number;
}

function swingOne(at: number, speed: number, to: number, { pull, brake }: Feel) {
  const next = speed + ((to - at) * pull - speed * brake) * STEP_SECONDS;
  return { at: at + next * STEP_SECONDS, speed: next };
}

/** One step closer to its place, or past it. */
export function swing({ at, speed }: Spring, to: Point, feel: Feel): Spring {
  const x = swingOne(at.x, speed.x, to.x, feel);
  const y = swingOne(at.y, speed.y, to.y, feel);
  const z = swingOne(at.z, speed.z, to.z, feel);
  return {
    at: { x: x.at, y: y.at, z: z.at },
    speed: { x: x.speed, y: y.speed, z: z.speed },
  };
}

/** Something hits it from the side and makes it so much faster. */
export const push = ({ at, speed }: Spring, x: number, z: number): Spring => ({
  at,
  speed: { x: speed.x + x, y: speed.y, z: speed.z + z },
});

/** The hands close softly, so in the first moment it is not there yet. */
const CATCHES = 0.25;

/** Somebody holds it, so it goes where his hands go. */
export const follow = ({ at }: Spring, to: Point): Spring => ({
  at: {
    x: at.x + (to.x - at.x) * CATCHES,
    y: at.y + (to.y - at.y) * CATCHES,
    z: at.z + (to.z - at.z) * CATCHES,
  },
  speed: NOWHERE,
});
