import type { Point } from '../../../core/grab.ts';
import { STEP_SECONDS } from '../../../core/steps.ts';
import { PIVOT } from '../places.ts';
import { type Lean, UPRIGHT } from '../spring.ts';

/** The part of the sock that hangs out of the bell like a tongue. It is a chain of knots, the last one is its toe. */
export interface Sock {
  readonly knots: readonly Point[];
  /** The same one step ago. The difference is how fast they move. */
  readonly before: readonly Point[];
}

type Knot = { -readonly [Axis in keyof Point]: Point[Axis] };

/** So many parts it has, the last ones are its foot, and so long is each of them. */
const PARTS = 7;
const FOOT = 2;
const PART = 0.3;
/** The foot stands off to the left and a little to the camera. */
const OFF: Point = { x: -0.9 * PART, y: -0.24 * PART, z: 0.36 * PART };
const STIFF = 0.12;
const FALLS = 14 * STEP_SECONDS ** 2;
/** So much of its speed is left after one step. */
const LIVELY = 0.975;
/** So often the parts pull at each other in one step. */
const ROUNDS = 10;
/** Here it leaves the bell, seen from the point where the bell hangs. */
export const MOUTH = 1.3;

export const mixed = (from: Point, to: Point, part: number): Point => ({
  x: from.x + (to.x - from.x) * part,
  y: from.y + (to.y - from.y) * part,
  z: from.z + (to.z - from.z) * part,
});

/** Where the sock leaves the bell while the bell leans. */
export const mouthOf = ({ x, z }: Lean): Point => ({
  x: Math.sin(x.at) * MOUTH,
  y: PIVOT.y - Math.cos(x.at) * Math.cos(z.at) * MOUTH,
  z: PIVOT.z + Math.cos(x.at) * Math.sin(z.at) * MOUTH,
});

const ROOT = mouthOf(UPRIGHT);
const HANGS = Array.from({ length: PARTS + 1 }, (_, i): Point => {
  const foot = Math.max(0, i - PARTS + FOOT);
  const down = (i - foot) * PART;
  return { x: ROOT.x + OFF.x * foot, y: ROOT.y - down + OFF.y * foot, z: ROOT.z + OFF.z * foot };
});
export const hangs: Sock = { knots: HANGS, before: HANGS };
export const toeOf = ({ knots }: Sock): Point => knots.at(-1) ?? ROOT;

/** Brings two knots so far apart as they have to be. The first one of all stays where it is. */
function tighten(one: Knot, other: Knot, isFirst: boolean): void {
  const far = Math.hypot(other.x - one.x, other.y - one.y, other.z - one.z) || 1;
  const off = (1 - PART / far) * (isFirst ? 1 : 0.5);
  for (const axis of ['x', 'y', 'z'] as const) {
    const pull = (other[axis] - one[axis]) * off;
    if (!isFirst) one[axis] += pull;
    other[axis] -= pull;
  }
}

/** One step in which nobody holds it. */
export function dangle({ knots: old, before }: Sock, bell: Lean): Sock {
  const knots = old.map((at, i): Knot => {
    const from = before[i] ?? at;
    return {
      x: at.x + (at.x - from.x) * LIVELY,
      y: at.y + (at.y - from.y) * LIVELY - FALLS,
      z: at.z + (at.z - from.z) * LIVELY,
    };
  });
  knots[0] = mouthOf(bell);
  for (let round = 0; round < ROUNDS; round++) {
    knots.forEach((other, i) => {
      const one = knots[i - 1];
      if (!one) return;
      if (i > PARTS - FOOT) {
        other.x += (one.x + OFF.x - other.x) * STIFF;
        other.y += (one.y + OFF.y - other.y) * STIFF;
        other.z += (one.z + OFF.z - other.z) * STIFF;
      }
      tighten(one, other, i === 1);
    });
  }
  return { knots, before: old };
}

/** The weight of somebody who holds the toe pulls it straight. */
export const pullStraight = ({ knots }: Sock, bell: Lean, hands: Point): Sock => ({
  knots: knots.map((_, i) => mixed(mouthOf(bell), hands, i / PARTS)),
  before: knots,
});
