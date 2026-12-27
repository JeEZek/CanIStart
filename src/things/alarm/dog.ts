import { arc } from '../../core/curves.ts';
import type { Point } from '../../core/grab.ts';
import { STEP_SECONDS } from '../../core/steps.ts';
import type { Walker } from '../../core/walk.ts';
import { HOUSE } from './places.ts';
import type { Way } from './spring.ts';

/** Where the ground is below it, and what it does there. */
export interface Dog extends Point {
  readonly turn: number;
  /** Where it looks, seen from above. 0 is to you. */
  readonly gaze: number;
  /** How far it has run. Its legs follow it. */
  readonly way: number;
  /** It runs to the bed or back to the rope. */
  readonly isAtRope: boolean;
  /** How long it has been jumping at one place, and then how long it has been sitting there. */
  readonly jumped: number;
  readonly sat: number;
  /** How far it has sat down, from 0 to 1. */
  readonly low: number;
}

/** It runs to and fro between the rope and the sleeping fireman. */
const AT_ROPE: Point = { x: 0.4, y: 0, z: 1.3 };
const AT_BED: Point = { x: 2.9, y: 0, z: 0.5 };
/** Here it is in nobody's way and watches how somebody pulls. */
export const SEAT: Point = { x: 2.2, y: 0, z: -1.1 };
const SPEED = 3.2 * STEP_SECONDS;
/** It never comes nearer to the visitor while it runs. */
const AROUND = 0.75;
const JUMPS_SECONDS = 0.8;
const JUMP_SECONDS = 0.4;
const SITS_SECONDS = 2.8;
/** While it sits, it looks at the fire, then at you, then at the fire again. In parts of this time. */
const LOOKS_AT_YOU = { from: 0.38, to: 0.68 };
/** It sits a little aside, so that one sees its face as well as its back. */
const SITS_TURN = { alone: 1, watches: -0.6 };
const TURNING = 0.2;
const SITTING = 0.16;

export const dogAtHome: Dog = {
  ...AT_ROPE,
  turn: 0,
  gaze: 0,
  way: 0,
  isAtRope: true,
  jumped: 0,
  sat: 0,
  low: 0,
};

const farFrom = (from: Way, { x, z }: Way): number => Math.hypot(x - from.x, z - from.z);
const angleTo = (from: Way, { x, z }: Way): number => Math.atan2(x - from.x, z - from.z);

/** The shorter way round from one angle to another one. */
const shortWay = (from: number, to: number): number =>
  Math.atan2(Math.sin(to - from), Math.cos(to - from));
const turned = (from: number, to: number): number => from + shortWay(from, to) * TURNING;

/** The next place on a circle around the visitor, on the side that is nearer to its goal. */
function goAround(dog: Dog, visitor: Walker, to: Point): Way {
  const from = angleTo(visitor, dog);
  const angle = from + (Math.sign(shortWay(from, angleTo(visitor, to))) * SPEED) / AROUND;
  const far = Math.min(AROUND, farFrom(visitor, dog) + SPEED);
  return { x: visitor.x + Math.sin(angle) * far, z: visitor.z + Math.cos(angle) * far };
}

function run(dog: Dog, visitor: Walker, to: Point): Dog {
  const part = SPEED / farFrom(dog, to);
  const straight = { x: dog.x + (to.x - dog.x) * part, z: dog.z + (to.z - dog.z) * part };
  const next = farFrom(visitor, straight) < AROUND ? goAround(dog, visitor, to) : straight;
  return {
    ...dog,
    ...next,
    y: dog.y + (to.y - dog.y) * part,
    turn: turned(dog.turn, angleTo(dog, next)),
    way: dog.way + SPEED,
    jumped: 0,
    sat: 0,
  };
}

const jump = (dog: Dog): Dog => ({
  ...dog,
  turn: turned(dog.turn, 0),
  jumped: dog.jumped + STEP_SECONDS,
  sat: 0,
});

const sit = (dog: Dog, turn: number, looksAt: number): Dog => ({
  ...dog,
  turn: turned(dog.turn, turn),
  gaze: turned(dog.gaze, looksAt),
  jumped: 0,
  sat: dog.sat + STEP_SECONDS,
});

/** At both ends of its way it jumps, but nobody wakes up. Then it sits down and looks who else might help. */
function worry(dog: Dog, visitor: Walker): Dog {
  const goal = dog.isAtRope ? AT_BED : AT_ROPE;
  if (farFrom(dog, goal) > SPEED) return run(dog, visitor, goal);
  if (dog.sat === 0 && dog.jumped < JUMPS_SECONDS) return jump(dog);
  if (dog.sat >= SITS_SECONDS) return { ...dog, isAtRope: !dog.isAtRope, sat: 0 };
  const part = dog.sat / SITS_SECONDS;
  const isAtYou = part > LOOKS_AT_YOU.from && part < LOOKS_AT_YOU.to;
  return sit(dog, SITS_TURN.alone, isAtYou ? 0 : angleTo(dog, HOUSE));
}

function decide(dog: Dog, visitor: Walker, goal: Point | null, isGlad: boolean): Dog {
  // Whoever is in the air has to land first.
  if (dog.jumped % JUMP_SECONDS > STEP_SECONDS) return jump(dog);
  if (!goal) return worry(dog, visitor);
  if (farFrom(dog, goal) > SPEED) return run(dog, visitor, goal);
  return isGlad ? jump(dog) : sit(dog, SITS_TURN.watches, angleTo(dog, visitor));
}

/** One step of the dog. It runs to its `goal`, and jumps there or sits and watches the visitor. Without a goal it worries. */
export function moveDog(dog: Dog, visitor: Walker, goal: Point | null, isGlad: boolean): Dog {
  const next = decide(dog, visitor, goal, isGlad);
  return { ...next, low: next.low + (Number(next.sat > 0) - next.low) * SITTING };
}

/** Small steps while it runs, high jumps when it is glad or worried. */
export function heightOf({ way, jumped, sat }: Dog): number {
  if (sat > 0) return 0;
  if (jumped > 0) return 0.6 * arc((jumped / JUMP_SECONDS) % 1);
  return 0.12 * Math.abs(Math.sin(way * 5));
}
