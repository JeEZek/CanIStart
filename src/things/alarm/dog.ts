import { arc } from '../../core/curves.ts';
import { STEP_SECONDS } from '../../core/steps.ts';
import type { Rescue } from './crew/rescue.ts';
import { alongHose } from './crew/stations.ts';
import { isOut } from './fires.ts';
import { HOUSE } from './places.ts';
import { angleTo, farFrom, goAround, shortWay, type Way } from './ways.ts';

/** Where it is, and what it does there. */
export interface Dog extends Way {
  readonly turn: number;
  /** Where it looks, seen from above. 0 is to you. */
  readonly gaze: number;
  /** How far it has run. Its legs follow it. */
  readonly way: number;
  /** It runs to the bed or back to the bell. */
  readonly isAtBell: boolean;
  /** How long it has been jumping at one place, and then how long it has been sitting there. */
  readonly jumped: number;
  readonly sat: number;
  /** How far it has sat down, from 0 to 1. */
  readonly low: number;
}

/** It runs to and fro between the bell and the sleeping fireman. */
const AT_BELL: Way = { x: 0.4, z: 1.3 };
const AT_BED: Way = { x: 2.9, z: 0.5 };
/** Whoever comes so near might help. Then it sits here in nobody's way and watches him. */
const NEAR = 5;
const SEAT: Way = { x: 2.2, z: -1.1 };
/** It barks at the sleeper, and later it sits down beside his bed and watches the water. */
const BARKS_AT: Way = { x: 3.1, z: 0.95 };
const WATCHES: Way = { x: 2.95, z: 0.55 };
/** It runs a little ahead of the roll. */
const AHEAD = { x: 0.5, z: 0.15 };
/** Afterwards it is grateful and jumps beside the visitor, as long as he does not go away. */
const GRATEFUL = { near: 6.5, x: 1, z: 0.15 };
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
  ...AT_BELL,
  turn: 0,
  gaze: 0,
  way: 0,
  isAtBell: true,
  jumped: 0,
  sat: 0,
  low: 0,
};

const turned = (from: number, to: number): number => from + shortWay(from, to) * TURNING;

function run(dog: Dog, visitor: Way, to: Way): Dog {
  const part = SPEED / farFrom(dog, to);
  const straight = { x: dog.x + (to.x - dog.x) * part, z: dog.z + (to.z - dog.z) * part };
  const isFree = farFrom(visitor, straight) >= AROUND;
  const next = isFree ? straight : goAround(dog, visitor, to, SPEED, AROUND);
  return {
    ...dog,
    ...next,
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
function worry(dog: Dog, visitor: Way): Dog {
  const goal = dog.isAtBell ? AT_BED : AT_BELL;
  if (farFrom(dog, goal) > SPEED) return run(dog, visitor, goal);
  if (dog.sat === 0 && dog.jumped < JUMPS_SECONDS) return jump(dog);
  if (dog.sat >= SITS_SECONDS) return { ...dog, isAtBell: !dog.isAtBell, sat: 0 };
  const part = dog.sat / SITS_SECONDS;
  const isAtYou = part > LOOKS_AT_YOU.from && part < LOOKS_AT_YOU.to;
  return sit(dog, SITS_TURN.alone, isAtYou ? 0 : angleTo(dog, HOUSE));
}

function decide(dog: Dog, visitor: Way, goal: Way | null, isGlad: boolean): Dog {
  // Whoever is in the air has to land first.
  if (dog.jumped % JUMP_SECONDS > STEP_SECONDS) return jump(dog);
  if (!goal) return worry(dog, visitor);
  if (farFrom(dog, goal) > SPEED) return run(dog, visitor, goal);
  return isGlad ? jump(dog) : sit(dog, SITS_TURN.watches, angleTo(dog, visitor));
}

/** Where it wants to be, and whether it jumps there. As long as nobody helps it has no goal and worries. */
function wish(dog: Dog, { x, z }: Way, rescue: Rescue): readonly [Way | null, boolean] {
  const far = Math.hypot(x, z);
  if (rescue.steps === 0) return [far < NEAR ? SEAT : null, false];
  if (rescue.rolled === 0) return [BARKS_AT, true];
  if (rescue.rolled < 1) return [{ x: alongHose(rescue.rolled).x + AHEAD.x, z: AHEAD.z }, true];
  if (!isOut(rescue.aimed)) return [WATCHES, false];
  if (far > GRATEFUL.near) return [WATCHES, true];
  return [{ x: x + (dog.x < x ? -GRATEFUL.x : GRATEFUL.x), z: z + GRATEFUL.z }, true];
}

/** One step of the dog. It runs to where it wants to be, and there it jumps or sits and watches the visitor. */
export function moveDog(dog: Dog, visitor: Way, rescue: Rescue): Dog {
  const next = decide(dog, visitor, ...wish(dog, visitor, rescue));
  return { ...next, low: next.low + (Number(next.sat > 0) - next.low) * SITTING };
}

/** Small steps while it runs, high jumps when it is glad or worried. */
export function heightOf({ way, jumped, sat }: Dog): number {
  if (sat > 0) return 0;
  if (jumped > 0) return 0.6 * arc((jumped / JUMP_SECONDS) % 1);
  return 0.12 * Math.abs(Math.sin(way * 5));
}
