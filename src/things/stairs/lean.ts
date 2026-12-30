import { STEP_SECONDS } from '../../core/steps.ts';
import type { Walker } from '../../core/walk.ts';
import { isPushing, type Ride } from './ride.ts';
import { isAtDoor, type Roll } from './roll.ts';
import { bendAt, besideAt, LONG, type Point, spotAt, WIDE } from './track.ts';

/** How far the stairs lean, for every meter of their height, and how fast that changes. */
export interface Lean {
  readonly at: Point;
  readonly speed: Point;
}

export const UPRIGHT: Lean = { at: { x: 0, z: 0 }, speed: { x: 0, z: 0 } };

/** What happens to them in this step. */
interface Moment {
  readonly before: Roll;
  readonly roll: Roll;
  readonly ride: Ride | null;
  readonly strain: number;
  readonly hasBumped: boolean;
}

/** So far they lean when he pushes them, and that much is left of it when they roll. */
const PUSHED = { leans: 0.035, rolls: 0.4 };
/** Their top stays behind when the wheels change their speed. */
const LAGS = 0.8;
/** How hard they hit the end of the wall, and how hard they fall back on all four wheels at the door. */
const HITS = { wall: 1.8, ground: 1.4 };
/** In a bend they lean outwards, for every meter per second. */
const OUTWARDS = 0.03;
/** So near he touches them, and so much they feel it when he runs into them. */
const TOUCHES = { near: 0.35, feels: 0.012 };
/** They are heavy, so they swing once and stand. */
const ROCKS = { pull: 85, brake: 11 };

/** How hard something hits them in this step, along the wall. */
function hitOf({ before, roll, hasBumped }: Moment): number {
  if (hasBumped) return -HITS.wall;
  if (roll.arrival) return isAtDoor(roll) && !isAtDoor(before) ? -HITS.ground : 0;
  return (before.speed - roll.speed) * LAGS;
}

/** How much they feel it when he runs against them. As long as they take him along he does not. */
function touchOf({ roll, ride }: Moment, visitor: Walker): number {
  const { aside, out } = besideAt(roll.way, visitor);
  const isNear =
    Math.abs(aside) < WIDE / 2 + TOUCHES.near && out > -TOUCHES.near && out < LONG + TOUCHES.near;
  return isNear && !ride && !roll.arrival ? TOUCHES.feels : 0;
}

/** How far he pushes them over, along the wall. As soon as they roll it is easy. */
function pushOf({ ride, roll, strain }: Moment): number {
  if (!ride || !isPushing(ride)) return 0;
  return -ride.side * strain * (roll.speed === 0 ? 1 : PUSHED.rolls) * PUSHED.leans;
}

/** One step closer to where something wants to be, or past it. */
function swing(at: number, speed: number, to: number) {
  const next = speed + ((to - at) * ROCKS.pull - speed * ROCKS.brake) * STEP_SECONDS;
  return { at: at + next * STEP_SECONDS, speed: next };
}

/** One step. */
export function leanOn({ at, speed }: Lean, now: Moment, visitor: Walker): Lean {
  const { way, speed: rolls } = now.roll;
  const { turn } = spotAt(way);
  const [cos, sin] = [Math.cos(turn), Math.sin(turn)];
  const hit = hitOf(now);
  const aside = pushOf(now);
  const out = rolls * OUTWARDS * bendAt(way);
  const touch = touchOf(now, visitor);
  const x = swing(at.x, speed.x + hit * cos, cos * aside + sin * out + visitor.speedX * touch);
  const z = swing(at.z, speed.z - hit * sin, cos * out - sin * aside + visitor.speedZ * touch);
  return { at: { x: x.at, z: z.at }, speed: { x: x.speed, z: z.speed } };
}
