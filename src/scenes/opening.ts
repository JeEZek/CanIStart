import { isTall } from '../core/angle.ts';
import { LONG, RUNS_AT } from '../world/building/clock.ts';
import { between, flight, type Shot, shot } from '../world/camera.ts';

/** The robot is small in his empty scene, so that one sees how much room there is. One looks down at him a little. */
const FIRST = shot([0, 3.03, 8.43], [0, -0.9, 0]);
/** On an upright phone the question needs the lower half of the picture, so he stands above it, and nearer. */
const FIRST_TALL = shot([0, 2.49, 4.89], [0, -0.68, 0.53]);
/** What the camera shows on the first screen. */
export const firstShot = (aspect: number): Shot => (isTall(aspect) ? FIRST_TALL : FIRST);

/** The whole place from above, and where the camera slowly goes on to while the world grows. */
const ABOVE = shot([0, 83, 111], [0, 0, 2.6]);
const HIGHER = shot([0, 87, 116], [0, 0, 2.8]);
/** Seconds after the yes the camera leaves the robot, and so long it needs to come up. */
const RISES = { from: 0.8, long: 1.55 };
const IS_UP = RISES.from + RISES.long;
/** Then it flies down to the visitor. Before that one sees the finished world for a moment. */
const LEAVES = LONG.builds + 0.75;
/** Whoever wants less motion still sees how everything begins, and then the camera cuts. */
const CUTS_LATER = 0.4;

/** Is it already on its way down to the visitor, so many seconds after the yes? Who `isCalm` sees one cut for that. */
export const comesDown = (seconds: number, isCalm: boolean): boolean =>
  seconds >= LEAVES + (isCalm ? CUTS_LATER : 0);

/** Where the camera is so many seconds after the yes. It was at `first`, and `home` is its place behind the visitor. */
export function filmAt(seconds: number, first: Shot, home: Shot, out: Shot): Shot {
  if (seconds < IS_UP) return flight(first, ABOVE, (seconds - RISES.from) / RISES.long, out);
  if (comesDown(seconds, false))
    return flight(HIGHER, home, (seconds - LEAVES) / (RUNS_AT - LEAVES), out);
  return between(ABOVE, HIGHER, (seconds - IS_UP) / (LEAVES - IS_UP), out);
}

/** The same for somebody who wants less motion: three pictures. */
export function pictureAt(seconds: number, first: Shot, home: Shot): Shot {
  if (seconds < RISES.from + CUTS_LATER) return first;
  return comesDown(seconds, true) ? home : HIGHER;
}
