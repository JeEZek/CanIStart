import type { Walker } from '../../core/walk.ts';

export interface Spot {
  readonly x: number;
  readonly z: number;
}

/** The middle of the car stays inside of this, so that the whole car stays on the road. */
export const LIMIT = 3.6;
/** Half of the car, and the same with the room that he needs beside it. */
const CAR = { long: 1.5, wide: 0.9 };
export const ROOM = { long: CAR.long + 0.25, wide: CAR.wide + 0.08 };
/** Too high for every jump. */
export const WALL = 3;

/** Is this place inside of the car, or of the room that it needs? */
export const isInside = ({ long, wide }: typeof CAR, carX: number, { x, z }: Spot): boolean =>
  Math.abs(x - carX) < long && Math.abs(z) < wide;

/** Whoever runs into the car is so near to its room, and at least so fast. */
const RUNS_INTO = { long: ROOM.long + 0.08, wide: ROOM.wide + 0.08, speed: 1.5 };

/** Which way somebody pushes the car who runs into it right now: along the road, or from its side. */
export function pushOf(carX: number, him: Walker): Spot {
  const isBeside = Math.abs(him.z) >= ROOM.wide;
  const way = isBeside ? -Math.sign(him.z) : Math.sign(carX - him.x);
  const speed = way * (isBeside ? him.speedZ : him.speedX);
  if (speed < RUNS_INTO.speed || !isInside(RUNS_INTO, carX, him)) return { x: 0, z: 0 };
  return isBeside ? { x: 0, z: way } : { x: way, z: 0 };
}
