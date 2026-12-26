import { STEP_SECONDS } from '../../core/steps.ts';
import type { Walker } from '../../core/walk.ts';
import { PIVOT } from './places.ts';
import { isAtSock, isUnderSock, pull, type Slip, slide, stuck, tearOut } from './slip.ts';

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
  readonly isHeld: boolean;
  /** So many steps he has been standing still with the rope in his hands. */
  readonly idle: number;
  /** So many steps the rope does not stick to him again. */
  readonly rest: number;
  readonly isJumping: boolean;
  /** This run away with the rope has moved the sock already. The next one begins when he comes back. */
  readonly isSpent: boolean;
  /** He has moved the sock with his own body and has not left it since. */
  readonly isBumped: boolean;
  /** How often the bell has swung through its middle. */
  readonly strokes: number;
}

/** From the point where the bell hangs down to the end of the rope. */
const LONG = 3.4;
/** Here the rope hangs when nobody touches it. */
export const ROPE = { x: -0.85, y: PIVOT.y - LONG, z: 0.75 };

const REACH = 1.2;
/** So far from its place the rope is tight. */
const TIGHT = 0.5;
/** Farther than this he cannot pull it, then it slips out of his hands. */
const FARTHEST = 2.1;
const HANDS = 0.7;
const RUNS = 1;
const IDLE_STEPS = 15;
const REST_STEPS = 18;
const FOLLOWS = 0.35;

const WEIGHT = 6.6;
const BRAKE = 0.9;
/** The free bell swings longer. */
const FREE_BRAKE = 0.35;
const WIDEST = 0.75;
/** Whoever lets go gives it at least this speed, whoever jumps at it adds this speed. */
const PUSH = 0.9;
const JERK = 1.5;
/** Whoever runs into the sock moves the bell less. */
const BUMP = 0.8;
const FASTEST = 2.2;
const SHOT = 2.6;
const SLOWEST_STROKE = 0.35;

export const start: Alarm = {
  ...stuck,
  angle: 0,
  speed: 0,
  end: ROPE,
  isHeld: false,
  idle: 0,
  rest: 0,
  isJumping: false,
  isSpent: false,
  isBumped: false,
  strokes: 0,
};

export const isRepaired = (alarm: Alarm): boolean => alarm.slipped >= 1;

const limit = (value: number, most: number) => Math.min(most, Math.max(-most, value));
const signOf = (value: number) => (value < 0 ? -1 : 1);

/** To which side he moves the bell: where he runs, or where it swings already. */
const sideOf = ({ speed }: Alarm, { speedX }: Walker) =>
  signOf(Math.abs(speedX) > RUNS ? speedX : speed);

function letGo(alarm: Alarm, visitor: Walker): Alarm {
  const isSlow = Math.abs(alarm.speed) < PUSH && Math.abs(alarm.angle) < 0.2;
  const speed = isSlow ? PUSH * sideOf(alarm, visitor) : alarm.speed;
  return { ...alarm, speed, isHeld: false, idle: 0, rest: REST_STEPS };
}

/** Near the rope, or under the bell behind it, where the sock hangs right above him. */
function isAtRope({ end }: Alarm, { x, z }: Walker): boolean {
  const nearest = Math.min(end.z, Math.max(PIVOT.z, z));
  return Math.hypot(x - end.x, z - nearest) < REACH;
}

/** The rope sticks to whoever runs into it. A jump next to it is a strong pull. */
function touch(alarm: Alarm, visitor: Walker): Alarm {
  const { x, z, speedX, speedZ, rise } = visitor;
  const isJumping = rise > 0;
  const isTakingOff = isJumping && !alarm.isJumping;
  const isNear = isAtRope(alarm, visitor) || isUnderSock(visitor);
  const isRunning = Math.hypot(speedX, speedZ) > RUNS;
  const rest = Math.max(0, alarm.rest - 1);
  const next = { ...alarm, isJumping, rest };
  if (isTakingOff && (alarm.isHeld || isNear)) {
    const speed = limit(alarm.speed + JERK * sideOf(alarm, visitor), FASTEST);
    return pull({ ...next, speed, isHeld: false, idle: 0, rest: REST_STEPS });
  }
  if (!alarm.isHeld) {
    const isHeld = isAtRope(alarm, visitor) && isRunning && rest === 0;
    return { ...next, isHeld, isSpent: false };
  }
  const idle = isRunning ? 0 : alarm.idle + 1;
  const isTooFar = Math.hypot(x - ROPE.x, z - ROPE.z) > FARTHEST;
  const pulled = drag({ ...next, idle }, visitor);
  if (!isTooFar && idle <= IDLE_STEPS) return pulled;
  // Whoever has touched the rope sees that it was right, even if he only stopped there.
  return letGo(pulled.isSpent ? pulled : pull(pulled), visitor);
}

/** To run away with the tight rope is a pull, on every side. To come back is none. */
function drag(alarm: Alarm, { x, z, speedX, speedZ }: Walker): Alarm {
  const awayX = x - ROPE.x;
  const awayZ = z - ROPE.z;
  const away = Math.hypot(awayX, awayZ);
  const pace = (awayX * speedX + awayZ * speedZ) / Math.max(away, TIGHT);
  if (pace < -RUNS) return { ...alarm, isSpent: false };
  if (alarm.isSpent || away < TIGHT || pace < RUNS) return alarm;
  const next = pull(alarm);
  return { ...next, isSpent: next !== alarm };
}

/** The sock itself can be pushed out as well, as soon as he reaches it. */
function bump(alarm: Alarm, visitor: Walker): Alarm {
  if (!isAtSock(alarm, visitor)) return { ...alarm, isBumped: false };
  const isMoving = Math.hypot(visitor.speedX, visitor.speedZ) > RUNS || visitor.rise !== 0;
  if (alarm.isBumped || !isMoving) return alarm;
  const next = pull(alarm);
  if (next === alarm) return alarm;
  const speed = limit(alarm.speed + BUMP * sideOf(alarm, visitor), FASTEST);
  return { ...next, speed, isBumped: true };
}

function swing(alarm: Alarm): Alarm {
  if (alarm.isHeld) {
    const wanted = Math.asin(limit((alarm.end.x - ROPE.x) / LONG, 1));
    const angle = alarm.angle + (wanted - alarm.angle) * FOLLOWS;
    return { ...alarm, angle, speed: (angle - alarm.angle) / STEP_SECONDS };
  }
  const brake = isRepaired(alarm) ? FREE_BRAKE : BRAKE;
  const pull = -WEIGHT * Math.sin(alarm.angle) - brake * alarm.speed;
  const speed = alarm.speed + pull * STEP_SECONDS;
  const angle = limit(alarm.angle + speed * STEP_SECONDS, WIDEST);
  return { ...alarm, angle, speed: Math.abs(angle) === WIDEST ? 0 : speed };
}

/** Counts how often the bell swings through its middle. */
function count(alarm: Alarm, before: number): Alarm {
  const isStroke = before * alarm.angle <= 0 && before !== alarm.angle;
  if (!isStroke || Math.abs(alarm.speed) <= SLOWEST_STROKE) return alarm;
  return { ...alarm, strokes: alarm.strokes + 1 };
}

/** The sock shoots away and the bell is free: it rings with all its weight. */
const setFree = (alarm: Alarm): Alarm => ({
  ...alarm,
  speed: SHOT * signOf(alarm.speed),
  isHeld: false,
  rest: REST_STEPS * 4,
});

function hang(alarm: Alarm, visitor: Walker): Point {
  const { end, isHeld, angle } = alarm;
  const x = isHeld ? visitor.x : ROPE.x + LONG * Math.sin(angle);
  const y = isHeld ? visitor.y + HANDS : PIVOT.y - LONG * Math.cos(angle);
  const z = isHeld ? visitor.z : ROPE.z;
  return {
    x: end.x + (x - end.x) * FOLLOWS,
    y: end.y + (y - end.y) * FOLLOWS,
    z: end.z + (z - end.z) * FOLLOWS,
  };
}

/** One step: his body pulls the rope, the rope swings the bell, the bell loses the sock. */
export function step(alarm: Alarm, visitor: Walker): Alarm {
  const touched = bump(touch(alarm, visitor), visitor);
  const swung = swing({ ...touched, end: hang(touched, visitor) });
  const next = slide(count(swung, alarm.angle));
  return isRepaired(next) && !isRepaired(alarm) ? setFree(next) : next;
}

/** The sock comes out at once, and the next steps set the bell free. */
export const finish = (alarm: Alarm): Alarm => tearOut(alarm);
