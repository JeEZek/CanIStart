import { arc, smooth } from '../../core/curves.ts';
import type { Point } from '../../core/grab.ts';
import { STEP_SECONDS } from '../../core/steps.ts';

/** A finger that has come off flies in a curve and stays in the grass. */
export interface Flight {
  /** Its middle, at the beginning and at the end. */
  readonly from: Point;
  readonly to: Point;
  /** How long it was stretched when it came off. */
  readonly long: number;
  /** How steep it was then, in radians. */
  readonly tilt: number;
  /** Which way it flies, seen from above, in radians. 0 is along Z. */
  readonly way: number;
  /** How many steps it has been off. */
  readonly age: number;
}

const FLIES = { seconds: 1.05, high: 1.75, turns: 3 };
/** So far behind him it lands. */
const BEHIND = 1.9;
const HOPS = { seconds: 0.3, high: 0.22 };
/** Half as thick as a finger, so it lies in the grass and not below it. */
const LIES = 0.12;
/** It does not lie straight, that would look as if somebody had put it there. */
const CROOKED = 0.6;
/** So soon it is as short as before. */
const SHRINKS = 0.14;
const ASIDE = { x: 2.4, z: 2.6 };

const middle = (one: Point, other: Point): Point => ({
  x: (one.x + other.x) / 2,
  y: (one.y + other.y) / 2,
  z: (one.z + other.z) / 2,
});

/** Somebody has pulled it off: it flies over his head and lands behind him. */
export function flyOver(root: Point, tip: Point, away: Point, ground: number): Flight {
  const to = {
    x: tip.x + away.x * BEHIND,
    y: ground + LIES,
    z: tip.z + away.z * BEHIND,
  };
  const flat = Math.hypot(tip.x - root.x, tip.z - root.z);
  return {
    from: middle(root, tip),
    to,
    long: Math.hypot(flat, tip.y - root.y),
    tilt: Math.atan2(tip.y - root.y, flat),
    way: Math.atan2(away.x, away.z),
    age: 0,
  };
}

/** Nobody has pulled it, so it jumps off to its own side. */
export function flyAside(root: Point, side: number): Flight {
  const to = { x: root.x + side * ASIDE.x, y: LIES, z: ASIDE.z };
  return { from: root, to, long: 1, tilt: Math.PI / 2, way: Math.atan2(to.x, to.z), age: 0 };
}

/** Where it is so many steps after it came off: the height is that of a jump, with a little hop at the end. */
export function placeOf({ from, to, tilt, way, long }: Flight, age: number, usual: number) {
  const seconds = age * STEP_SECONDS;
  const part = Math.min(1, seconds / FLIES.seconds);
  const hop = Math.min(1, Math.max(0, (seconds - FLIES.seconds) / HOPS.seconds));
  const lies = -FLIES.turns * Math.PI;
  return {
    x: from.x + (to.x - from.x) * part,
    y: from.y + (to.y - from.y) * part + arc(part) * FLIES.high + arc(hop) * HOPS.high,
    z: from.z + (to.z - from.z) * part,
    tilt: tilt + (lies - tilt) * part,
    way: way + CROOKED * part,
    long: long + (usual - long) * smooth(seconds / SHRINKS),
  };
}
