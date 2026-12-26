import { STEP_SECONDS } from '../../core/steps.ts';
import type { Walker } from '../../core/walk.ts';
import { PIVOT } from './places.ts';
import { isUnderSock, pull, type Slip, slide, stuck, tearOut } from './slip.ts';

interface Point {
  readonly x: number;
  readonly y: number;
  readonly z: number;
}

export interface Alarm extends Slip {
  /** How far the bell swings to the right, in radians, and how fast. */
  readonly angle: number;
  readonly speed: number;
  /** The lower end of the rope. */
  readonly end: Point;
  readonly isJumping: boolean;
}

/** From the point where the bell hangs down to the end of the rope. */
const LONG = 3.4;
/** Here the rope hangs when nobody touches it. */
export const ROPE = { x: -0.85, y: PIVOT.y - LONG, z: 0.75 };

const RUNS = 1;
const FOLLOWS = 0.35;

const WEIGHT = 6.6;
const BRAKE = 0.9;
/** The free bell swings longer. */
const FREE_BRAKE = 0.35;
const WIDEST = 0.75;
/** Whoever jumps at it adds this speed. */
const JERK = 1.5;
const FASTEST = 2.2;
const SHOT = 2.6;

export const start: Alarm = { ...stuck, angle: 0, speed: 0, end: ROPE, isJumping: false };

export const isRepaired = (alarm: Alarm): boolean => alarm.slipped >= 1;

const limit = (value: number, most: number) => Math.min(most, Math.max(-most, value));
const signOf = (value: number) => (value < 0 ? -1 : 1);

/** To which side he moves the bell: where he runs, or where it swings already. */
const sideOf = ({ speed }: Alarm, { speedX }: Walker) =>
  signOf(Math.abs(speedX) > RUNS ? speedX : speed);

/** Whoever jumps below the bell reaches the sock. That is a strong pull. */
function touch(alarm: Alarm, visitor: Walker): Alarm {
  const isJumping = visitor.rise > 0;
  const isTakingOff = isJumping && !alarm.isJumping;
  const next = { ...alarm, isJumping };
  if (!isTakingOff || !isUnderSock(visitor)) return next;
  const speed = limit(alarm.speed + JERK * sideOf(alarm, visitor), FASTEST);
  return pull({ ...next, speed });
}

function swing(alarm: Alarm): Alarm {
  const brake = isRepaired(alarm) ? FREE_BRAKE : BRAKE;
  const pull = -WEIGHT * Math.sin(alarm.angle) - brake * alarm.speed;
  const speed = alarm.speed + pull * STEP_SECONDS;
  const angle = limit(alarm.angle + speed * STEP_SECONDS, WIDEST);
  return { ...alarm, angle, speed: Math.abs(angle) === WIDEST ? 0 : speed };
}

/** The sock shoots away and the bell is free: it rings with all its weight. */
const setFree = (alarm: Alarm): Alarm => ({ ...alarm, speed: SHOT * signOf(alarm.speed) });

/** The end of the rope follows the bell. */
function hang({ end, angle }: Alarm): Point {
  const x = ROPE.x + LONG * Math.sin(angle);
  const y = PIVOT.y - LONG * Math.cos(angle);
  return { x: end.x + (x - end.x) * FOLLOWS, y: end.y + (y - end.y) * FOLLOWS, z: ROPE.z };
}

/** One step: he pulls at the sock, the bell swings with its rope, and the bell loses the sock. */
export function step(alarm: Alarm, visitor: Walker): Alarm {
  const touched = touch(alarm, visitor);
  const next = slide(swing({ ...touched, end: hang(touched) }));
  return isRepaired(next) && !isRepaired(alarm) ? setFree(next) : next;
}

/** The sock comes out at once, and the next steps set the bell free. */
export const finish = (alarm: Alarm): Alarm => tearOut(alarm);
