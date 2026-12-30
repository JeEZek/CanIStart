import { STEP_SECONDS } from '../../../core/steps.ts';
import { angleTo, farFrom, goAround, shortWay, type Way } from '../ways.ts';

/** Somebody who runs over the grass. His feet follow `way`, so they never slide. */
export interface Runner extends Way {
  /** Where he looks, 0 is to the camera. */
  readonly turn: number;
  /** In meters per second. */
  readonly speed: number;
  /** How far he has run. */
  readonly way: number;
}

/** A person runs, and a tired one walks. The visitor himself runs with 5.4. */
export const PACE = { runs: 2.9, walks: 1.15 };
/** So much faster he gets in a second, and so quickly he stops again. */
const STARTS = 9;
const STOPS = 11;
/** So near he comes to the visitor, then he runs around him. Whoever stands is moved away from him slowly. */
const AROUND = 0.66;
const MAKES_ROOM = { near: 0.5, speed: 1.6 };
const TURNING = 0.17;

const turnTo = (from: number, to: number): number => from + shortWay(from, to) * TURNING;

/** Does somebody stand so near that he cannot run straight on? */
export const isInWay = (one: Way, him: Way): boolean => farFrom(one, him) < AROUND + 0.06;

/** Has he arrived? If somebody stands at his goal, beside him is near enough. */
export function isThere(one: Way, goal: Way, him: Way): boolean {
  const far = farFrom(one, goal);
  return far < 0.03 || (farFrom(him, goal) < AROUND && far < AROUND * 2);
}

/** One step towards the goal. In front of it he gets slower, unless he runs `on` to the next one. */
export function run<One extends Runner>(
  one: One,
  goal: Way,
  him: Way,
  pace: number,
  isOn = false,
): One {
  const left = farFrom(one, goal);
  const wanted = isOn ? pace : Math.min(pace, Math.sqrt(2 * STOPS * left));
  const speed = Math.min(wanted, one.speed + STARTS * STEP_SECONDS);
  const far = Math.min(left, speed * STEP_SECONDS);
  if (far <= 0) return { ...one, speed: 0 };
  const part = far / left;
  const straight = { x: one.x + (goal.x - one.x) * part, z: one.z + (goal.z - one.z) * part };
  const isFree = farFrom(him, straight) >= AROUND;
  const next = isFree ? straight : goAround(one, him, goal, far, AROUND);
  const turn = turnTo(one.turn, angleTo(one, next));
  return { ...one, ...next, turn, speed, way: one.way + farFrom(one, next) };
}

/** Stands and looks there. If the visitor runs into him he makes room. */
export function stand<One extends Runner>(one: One, looks: number, him: Way): One {
  const far = farFrom(him, one);
  const turn = turnTo(one.turn, looks);
  if (far >= MAKES_ROOM.near || far === 0) return { ...one, turn, speed: 0 };
  const step = Math.min(MAKES_ROOM.near - far, MAKES_ROOM.speed * STEP_SECONDS) / far;
  return {
    ...one,
    x: one.x + (one.x - him.x) * step,
    z: one.z + (one.z - him.z) * step,
    turn,
    speed: 0,
  };
}
