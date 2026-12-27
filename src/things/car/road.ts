import type { Point } from '../../core/grab.ts';
import { STEP_SECONDS } from '../../core/steps.ts';
import { RUN_SPEED, type Walker } from '../../core/walk.ts';

export interface Spot {
  readonly x: number;
  readonly z: number;
}

/** Half of the asphalt, and the stones along its sides. */
const ASPHALT = { long: 5.15, wide: 1.01, high: 0.06 };
const KERB = { wide: 1.17, high: 0.13 };
/** The middle of the car stays inside of this, so that the whole car stays on the road. */
export const LIMIT = 3.6;
/** Half of the car. */
export const CAR = { long: 1.5, wide: 0.9 };
/** Too high for every jump. */
export const WALL = 3;

/** Where the car is after so many meters along the road, from the middle of it. To the right there is plus, and it looks to minus. */
export const standAt = (way: number): Spot => ({ x: way, z: 0 });

/** A place as somebody sees it who sits in the car. */
export const seenFrom = (car: Spot, { x, z }: Spot): Spot => ({ x: x - car.x, z: z - car.z });

/** The other way round: a point of the car in the world of the road. */
export const pointFrom = (car: Spot, { x, y, z }: Point): Point => ({
  x: car.x + x,
  y,
  z: car.z + z,
});

/** The room that the car needs, seen from its middle. The loop lies before it, so he gets around to it. */
const ROOM = { long: CAR.long + 0.25, wide: CAR.wide + 0.08 };
export const isInItsRoom = ({ x, z }: Spot, more = 0): boolean =>
  Math.abs(x) < ROOM.long + more && Math.abs(z) < ROOM.wide + more;

/** One step does not take him quite up to the car, so he touches it from a little more than one step away. */
const TOUCHES = RUN_SPEED * STEP_SECONDS + 0.03;

/** How fast somebody runs against the car right now, along the road or from its side. The car sees him from its own middle. */
export function pushOf(him: Walker): Spot {
  const isBeside = Math.abs(him.z) >= ROOM.wide;
  const way = -Math.sign(isBeside ? him.z : him.x);
  const speed = way * (isBeside ? him.speedZ : him.speedX);
  if (speed < 0 || !isInItsRoom(him, TOUCHES)) return { x: 0, z: 0 };
  return isBeside ? { x: 0, z: way * speed } : { x: way * speed, z: 0 };
}

/** How high the ground is that one stands on. Beside the road it is only grass. */
export function groundAt({ x, z }: Spot): number {
  const aside = Math.abs(z);
  if (Math.abs(x) > ASPHALT.long || aside > KERB.wide) return Number.NEGATIVE_INFINITY;
  return aside > ASPHALT.wide ? KERB.high : ASPHALT.high;
}
