import type { Point } from '../../core/grab.ts';
import { STEP_SECONDS } from '../../core/steps.ts';
import { RUN_SPEED, type Walker } from '../../core/walk.ts';

export interface Spot {
  readonly x: number;
  readonly z: number;
}

/** The road is a ring around the middle of the thing. So far away from there is its middle line. */
export const RADIUS = 4.2;
/** Half of the asphalt, and the stones along its sides. */
const ASPHALT = { wide: 1.01, high: 0.06 };
const KERB = { wide: 1.17, high: 0.13 };
/** All four wheels keep equally far from the kerbs. So the middle between them is a little nearer to the island. */
export const AXLES = [-0.82, 0.82] as const;
export const CAR_RADIUS = Math.sqrt(RADIUS ** 2 - AXLES[1] ** 2);
/** Half of the car. */
export const CAR = { long: 1.5, wide: 0.9 };
/** Too high for every jump. */
export const WALL = 3;

/** Where the car stands, and how it is turned. It always looks to its own left, and its own Z leads out of the ring. */
export interface Stand extends Spot {
  readonly turn: number;
}

/**
 * Where the car is after so many meters along the road. At 0 it stands at the front, right before the camera.
 * To the right there is plus, and it drives to minus.
 */
export function standAt(way: number): Stand {
  const turn = way / RADIUS;
  return { x: Math.sin(turn) * CAR_RADIUS, z: Math.cos(turn) * CAR_RADIUS, turn };
}

/** A place as somebody sees it who sits in the car. */
export function seenFrom({ x, z, turn }: Stand, spot: Spot): Spot {
  const cos = Math.cos(turn);
  const sin = Math.sin(turn);
  const right = spot.x - x;
  const near = spot.z - z;
  return { x: right * cos - near * sin, z: right * sin + near * cos };
}

/** The other way round: a point of the car in the world of the ring. */
export function pointFrom({ x, z, turn }: Stand, at: Point): Point {
  const cos = Math.cos(turn);
  const sin = Math.sin(turn);
  return { x: x + at.x * cos + at.z * sin, y: at.y, z: z - at.x * sin + at.z * cos };
}

/**
 * A place on the road as if somebody had unrolled the ring: X leads along it, from the middle of the car to its tail,
 * and Z across it. So the car stays beside whoever stands beside it, however far it drives.
 */
export function unroll(way: number, { x, z }: Spot): Spot {
  const turn = Math.atan2(x, z) - way / RADIUS;
  const along = Math.atan2(Math.sin(turn), Math.cos(turn)) * RADIUS;
  return { x: along, z: Math.hypot(x, z) - CAR_RADIUS };
}

/** The same with a visitor who runs. */
export function meet(way: number, him: Walker): Walker {
  const turn = Math.atan2(him.x, him.z);
  const speed = seenFrom({ x: 0, z: 0, turn }, { x: him.speedX, z: him.speedZ });
  return { ...him, ...unroll(way, him), speedX: speed.x, speedZ: speed.z };
}

/**
 * The room that the car needs on the unrolled road, seen from its middle. It is straight and the road is not,
 * so its corners reach farther out than its doors. The loop lies before it, so he gets around to it.
 */
const ROOM = { long: CAR.long + 0.25, inside: -0.98, outside: 1.05 };
export const isInItsRoom = ({ x, z }: Spot, more = 0): boolean =>
  Math.abs(x) < ROOM.long + more && z > ROOM.inside - more && z < ROOM.outside + more;

/** One step does not take him quite up to the car, so he touches it from a little more than one step away. */
const TOUCHES = RUN_SPEED * STEP_SECONDS + 0.03;

/** How fast somebody on the unrolled road runs against the car right now, along the road or from its side. */
export function pushOf(him: Walker): Spot {
  const isBeside = him.z <= ROOM.inside || him.z >= ROOM.outside;
  const way = -Math.sign(isBeside ? him.z : him.x);
  const speed = way * (isBeside ? him.speedZ : him.speedX);
  if (speed < 0 || !isInItsRoom(him, TOUCHES)) return { x: 0, z: 0 };
  return isBeside ? { x: 0, z: way * speed } : { x: way * speed, z: 0 };
}

/** How high the ground is that one stands on. Beside the road it is only grass. */
export function groundAt({ x, z }: Spot): number {
  const aside = Math.abs(Math.hypot(x, z) - RADIUS);
  if (aside > KERB.wide) return Number.NEGATIVE_INFINITY;
  return aside > ASPHALT.wide ? KERB.high : ASPHALT.high;
}
