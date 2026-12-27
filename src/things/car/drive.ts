import { smooth } from '../../core/curves.ts';
import { STEP_SECONDS } from '../../core/steps.ts';
import type { Walker } from '../../core/walk.ts';
import { RADIUS } from './road.ts';
import { ROUND, type Rolling, wayOf } from './rolling.ts';

/** How the car drives as soon as its wheels are round. Nothing ever stops it, and what goes up comes down again. */
export interface Driving extends Rolling {
  /** So many meters it has driven by itself. */
  readonly far: number;
  /** How high it is above the road, and how fast it goes up or falls. */
  readonly y: number;
  readonly rise: number;
  /** How far its nose points down, in radians, and how much of its somersault is done, from 0 to 1. */
  readonly dips: number;
  readonly flipped: number;
}

/** Once around the ring. */
export const LAP = 2 * Math.PI * RADIUS;
/** Everything here is in meters and seconds. Happy as it is, first it hurries, and then it takes its time for ever. */
const HURRIES = { speed: 7.5, until: 2 * LAP };
const STROLLS = 2.3;
/** So quickly it gets faster on the road and in the air, and so quickly it slows down. */
const GAINS = { road: 11, air: 20, brakes: 5 };
const LEAPS = { up: 10, gravity: 20, speed: 7.5 };
/** If he runs along below it, it leaps once more in the air. Each time it gets faster, so that he cannot follow it. */
const AGAIN = { above: 1.35, up: 7.5, faster: 3, most: 16 };
/**
 * Its first leap over him in the second half of the first lap is a somersault. If he is not in its way, it does it alone,
 * so far before the end of the lap. If he is so far ahead, it waits, or it would come down on him.
 */
const FLIPS = { from: LAP / 2, before: 7.2, waits: 12, seconds: 0.92 };
const LANDS = 3;
/** How far its nose goes up and down with a leap. */
const DIPS = { far: 0.03, haste: 0.25 };
/** It touches everybody who is so near to its middle, along the ring and on both sides of its way. */
const TOUCHES = { long: 1.8, inside: -1.2, outside: 1.4 };
/** It leaps so far before him, the faster it is the earlier. */
const LEAPS_BEFORE = { least: 2.6, seconds: 0.12 };
/** It also looks where he will be after so many seconds. */
const SOON = 0.2;

export const tiltOf = ({ dips, flipped }: Driving): number =>
  dips + (flipped < 1 ? smooth(flipped) * Math.PI * 2 : 0);

/** So far ahead he is on the unrolled road, or will be there soon. Beside the road he is in nobody's way. */
function aheadOf({ x, z, speedX, speedZ }: Walker): number {
  const all = [0, SOON].map((later) => {
    const ahead = -x - speedX * later;
    const aside = z + speedZ * later;
    const isOnRoad = aside > TOUCHES.inside && aside < TOUCHES.outside;
    return isOnRoad && ahead > -TOUCHES.long ? ahead : Number.POSITIVE_INFINITY;
  });
  return Math.min(...all);
}

/** How many meters per second it drives after one more step. */
function paceOf({ speed, far, y }: Driving): number {
  const now = Math.max(0, -wayOf(speed, ROUND));
  // In the air it only gets faster, there are no brakes.
  if (y > 0) return Math.max(now, Math.min(LEAPS.speed, now + GAINS.air * STEP_SECONDS));
  const calm = far < HURRIES.until ? HURRIES.speed : STROLLS;
  const slower = now - GAINS.brakes * STEP_SECONDS;
  return Math.min(now + GAINS.road * STEP_SECONDS, Math.max(slower, calm));
}

/** One step of a car with round wheels. `him` is the visitor on the unrolled road. */
export function driveOn(car: Driving, him: Walker): Driving {
  const isUp = car.y > 0;
  let pace = paceOf(car);
  const ahead = aheadOf(him);
  const isInWay = ahead < LEAPS_BEFORE.least + pace * LEAPS_BEFORE.seconds;
  const isAlone = car.far > LAP - FLIPS.before && ahead > FLIPS.waits;
  const flips = !isUp && car.flipped === 0 && (isAlone || (isInWay && car.far > FLIPS.from));

  let rise = isUp ? car.rise - LEAPS.gravity * STEP_SECONDS : 0;
  if (!isUp && (isInWay || flips)) rise = LEAPS.up;
  if (rise < 0 && isInWay && car.y - him.y < AGAIN.above) {
    rise = AGAIN.up;
    pace = Math.min(AGAIN.most, pace + AGAIN.faster);
  }
  const y = Math.max(0, car.y + rise * STEP_SECONDS);
  const isDown = isUp && y === 0;
  if (isDown) rise = 0;
  const moved = pace * STEP_SECONDS;
  const turns = flips || car.flipped > 0 ? STEP_SECONDS / FLIPS.seconds : 0;
  return {
    way: car.way - moved,
    rolled: car.rolled - moved / wayOf(1, ROUND),
    speed: -pace / wayOf(1, ROUND),
    grinds: car.grinds,
    hit: isDown ? -LANDS : 0,
    far: car.far + moved,
    y,
    rise,
    dips: car.dips - (rise * DIPS.far + car.dips) * DIPS.haste,
    flipped: Math.min(1, car.flipped + turns),
  };
}
