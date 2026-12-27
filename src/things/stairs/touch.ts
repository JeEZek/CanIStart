import type { Walker } from '../../core/walk.ts';
import { reachAt, seenFrom, spotAt } from './track.ts';

export const LONG = 2.1;
export const WIDE = 1.3;
const BODY = 0.3;
const BESIDE = WIDE / 2 + BODY;
/** The lower end works like a plough: whoever runs into it from the front makes them roll aside. */
const PLOUGH = { from: LONG - 0.45, to: LONG + 0.4 };
/** Whoever comes right from the front pushes them towards the door. */
const FRONT = 0.3;
/** Metres in one step. */
const FASTEST = 0.15;

export const clamp = (value: number, most: number) => Math.min(most, Math.max(-most, value));

/** The way that the stairs have to go when he runs into them. */
export function touch(way: number, visitor: Walker): number {
  const spot = spotAt(way);
  const { aside, out } = seenFrom(spot, visitor);
  const plough = Math.min(1, Math.max(0, (PLOUGH.to - out) / (PLOUGH.to - PLOUGH.from)));
  const wide = out < 0 ? 0 : BESIDE * plough;
  if (Math.abs(aside) >= wide) return 0;
  const reach = Math.max(FRONT, reachAt(spot, out));
  const missing = aside < FRONT ? aside + wide : aside - wide;
  return clamp(missing / reach, FASTEST);
}
