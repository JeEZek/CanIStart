import { arc, closer } from '../../core/curves.ts';
import type { Point } from '../../core/grab.ts';
import { STEP_SECONDS } from '../../core/steps.ts';
import { type Land, STILL, type Walker } from '../../core/walk.ts';
import { mixed, mouthOf } from './sock/knots.ts';
import type { Lean } from './spring.ts';
import type { Swing } from './swing.ts';
import { shortWay, type Way } from './ways.ts';

/** From the mouth of the bell to his hands, and so much longer it gets whenever the sock slips. */
const HOLDS = { first: 1.55, more: 0.12 };
/** He hangs in front of the sock, so one sees all of him. */
const BEFORE = 0.44;
/** From his hands to his hips when his arms are up, and from there to his feet. */
const BODY = { arms: 0.52, legs: 0.345 };
/** His body is farther out than the sock, so it is so much faster. But nobody who lets go flies away faster than this. */
const OUTSIDE = 2.4;
const FASTEST = { aside: 5, up: 3.8 };
/** He jumps up to the sock a little higher than he has to. */
const LEAPS = 0.3;
/** So many steps he flies in an arc, so high, and so fast he can steer. */
export const FLIES = 58;
const HIGH = 1.9;
const STEERS = 1.7 * STEP_SECONDS;
/** Here he lands, in front of the bell and to the right, and looks at you. */
const LANDS = { x: 2.6, z: 2.4 };
const TO_YOU = 0.4;

const atMost = (value: number, most: number) => Math.max(-most, Math.min(most, value));

/** Where his hands are when he swings with this `angle` and the sock has slipped so often. */
export function handsAt(angle: number, slip: number, bell: Lean): Point {
  const { x, y, z } = mouthOf(bell);
  const down = HOLDS.first + HOLDS.more * slip;
  return { x: x + Math.sin(angle) * down, y: y - Math.cos(angle) * down, z: z + BEFORE };
}

/** Where his feet would be if he stood upright. His body is a line with the sock. */
export function hangAt({ angle, speed }: Swing, { x, y, z }: Point, way: number): Walker {
  const [sin, cos] = [Math.sin(angle), Math.cos(angle)];
  return {
    ...STILL,
    way,
    turn: Math.PI / 2,
    x: x + sin * BODY.arms,
    y: y - cos * BODY.arms - BODY.legs,
    z,
    speedX: atMost(cos * speed * OUTSIDE, FASTEST.aside),
    rise: atMost(sin * speed * OUTSIDE, FASTEST.up),
  };
}

/** On his way up from the ground to the sock he turns to the side. */
export function leapTo(from: Walker, to: Walker, part: number): Walker {
  const { x, y, z } = mixed(from, to, part);
  const turn = from.turn + shortWay(from.turn, to.turn) * part;
  return { ...to, x, y: y + LEAPS * arc(part), z, turn };
}

/** So far he has steered away from the place where he would come down. */
export const steer = ({ x, z }: Way, right: number, ahead: number): Way => ({
  x: x + right * STEERS,
  z: z - ahead * STEERS,
});

/** `part` of his way through the air. `last` is where he was one step ago. */
export function flyFrom(
  from: Walker,
  steered: Way,
  part: number,
  last: Walker,
  heightAt: Land['heightAt'],
): Walker {
  const x = from.x + (LANDS.x + steered.x - from.x) * part;
  const z = from.z + (LANDS.z + steered.z - from.z) * part;
  const ground = heightAt(x, z);
  return {
    ...last,
    x,
    y: from.y + (ground - from.y) * part + HIGH * arc(part),
    z,
    turn: closer(last.turn, TO_YOU),
    speedX: (x - last.x) / STEP_SECONDS,
    speedZ: (z - last.z) / STEP_SECONDS,
    rise: (ground - from.y + HIGH * 4 * (1 - 2 * part)) / (FLIES * STEP_SECONDS),
  };
}
