import { arc } from '../../core/curves.ts';
import { STEP_SECONDS } from '../../core/steps.ts';

export interface Dog {
  readonly x: number;
  readonly z: number;
  /** It runs to the bed, 1, or to the rope, -1. */
  readonly side: number;
  /** How long it has been jumping at the end of its way, and then how long it has been sitting there. */
  readonly jumped: number;
  readonly sat: number;
  readonly turn: number;
}

/** It runs to and fro between the sleeping fireman and the rope. */
const WAY = { from: -1.9, to: 2.2, z: 1.75 };
/** Here it jumps for joy, right on the sock. */
const HAPPY_AT = 2.9;
const SPEED = 3.2 * STEP_SECONDS;
const JUMPS_SECONDS = 0.8;
const JUMP_SECONDS = 0.4;
export const SITS_SECONDS = 2.8;
/** It sits a little aside, so that one sees its face as well as its back. */
const SITS_TURN = 1;
const TURNING = 0.2;

export const dogAtHome: Dog = {
  x: 0.6,
  z: WAY.z,
  side: 1,
  jumped: 0,
  sat: 0,
  turn: Math.PI / 2,
};

const turned = (from: number, to: number) => from + (to - from) * TURNING;

export function moveDog(dog: Dog, isRepaired: boolean): Dog {
  if (isRepaired) {
    const way = HAPPY_AT - dog.x;
    if (Math.abs(way) > SPEED) {
      const side = Math.sign(way);
      return {
        ...dog,
        turn: turned(dog.turn, (side * Math.PI) / 2),
        x: dog.x + SPEED * side,
        jumped: 0,
        sat: 0,
      };
    }
    return { ...dog, jumped: dog.jumped + STEP_SECONDS, sat: 0, turn: turned(dog.turn, 0) };
  }
  const goal = dog.side > 0 ? WAY.to : WAY.from;
  const turn = turned(dog.turn, (dog.side * Math.PI) / 2);
  if ((goal - dog.x) * dog.side > 0) return { ...dog, turn, x: dog.x + SPEED * dog.side };
  // At both ends it jumps, but nobody wakes up and the rope is too high.
  if (dog.sat === 0 && dog.jumped < JUMPS_SECONDS)
    return { ...dog, turn, jumped: dog.jumped + STEP_SECONDS };
  // Then it sits down and looks who else might help.
  if (dog.sat < SITS_SECONDS)
    return { ...dog, turn: turned(dog.turn, SITS_TURN), jumped: 0, sat: dog.sat + STEP_SECONDS };
  return { ...dog, turn, side: -dog.side, sat: 0 };
}

/** Small steps while it runs, high jumps at both ends and when all is well. */
export function heightOf({ x, jumped, sat }: Dog): number {
  if (sat > 0) return 0;
  if (jumped > 0) return 0.6 * arc((jumped / JUMP_SECONDS) % 1);
  return 0.12 * Math.abs(Math.sin(x * 5));
}
