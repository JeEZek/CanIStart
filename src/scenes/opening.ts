import { LONG, RUNS_AT } from '../world/building/clock.ts';
import { between, flight, type Shot, shot } from '../world/camera.ts';

/** The robot is small in his empty scene, so that one sees how much room there is. */
export const FIRST = shot([0, 1.816, 9.39], [0, -0.18, 0]);
/** The whole place from above, and where the camera slowly goes on to while the world grows. */
const ABOVE = shot([0, 83, 111], [0, 0, 2.6]);
const HIGHER = shot([0, 87, 116], [0, 0, 2.8]);
/** Seconds after the yes the camera leaves the robot, and so long it needs to come up. */
const RISES = { from: 0.8, long: 1.5 };
const IS_UP = RISES.from + RISES.long;
/** Then it flies down to the visitor. Before that one sees the finished world for a moment. */
const LEAVES = LONG.builds + 0.75;
/** Whoever wants less motion still sees how everything begins, and then the camera cuts. */
const CUTS_LATER = 0.4;

/** Where the camera is so many seconds after the yes. `home` is its place behind the visitor. */
export function filmAt(seconds: number, home: Shot, out: Shot): Shot {
  if (seconds < IS_UP) return flight(FIRST, ABOVE, (seconds - RISES.from) / RISES.long, out);
  if (seconds < LEAVES) return between(ABOVE, HIGHER, (seconds - IS_UP) / (LEAVES - IS_UP), out);
  return flight(HIGHER, home, (seconds - LEAVES) / (RUNS_AT - LEAVES), out);
}

/** The same for somebody who wants less motion: three pictures. */
export function pictureAt(seconds: number, home: Shot): Shot {
  if (seconds < RISES.from + CUTS_LATER) return FIRST;
  return seconds < LEAVES + CUTS_LATER ? HIGHER : home;
}
