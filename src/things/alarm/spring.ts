import { STEP_SECONDS } from '../../core/steps.ts';

/** A number that swings around its goal like something heavy on a rope. */
export interface Spring {
  readonly at: number;
  readonly speed: number;
}

interface Feel {
  /** How hard it wants there, and how soon it calms down. */
  readonly pull: number;
  readonly brake: number;
}

export function swing({ at, speed }: Spring, to: number, { pull, brake }: Feel): Spring {
  const next = speed + ((to - at) * pull - speed * brake) * STEP_SECONDS;
  return { at: at + next * STEP_SECONDS, speed: next };
}

/** Where it is between two steps, `share` of the way to the last one. */
export const seen = ({ at, speed }: Spring, share: number): number =>
  at - speed * (1 - share) * STEP_SECONDS;

/** Trembles from 1 to 0, so many seconds after a blow. */
export const fade = (age: number): number => Math.exp(-6 * age) * Math.cos(24 * age);

/** How far something that hangs swings to the right and to the camera, in radians. */
export interface Lean {
  readonly x: Spring;
  readonly z: Spring;
}

/** A direction on the ground, or how far something leans to it. */
export interface Way {
  readonly x: number;
  readonly z: number;
}

const STILL: Spring = { at: 0, speed: 0 };
export const UPRIGHT: Lean = { x: STILL, z: STILL };

export const lean = ({ x, z }: Lean, to: Way, feel: Feel): Lean => ({
  x: swing(x, to.x, feel),
  z: swing(z, to.z, feel),
});

/** Something hits it, so it gets faster in this direction. */
export const push = ({ x, z }: Lean, way: Way, much: number): Lean => ({
  x: { ...x, speed: x.speed + way.x * much },
  z: { ...z, speed: z.speed + way.z * much },
});
