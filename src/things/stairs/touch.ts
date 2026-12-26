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
/** Over the head of the visitor, and so far behind him. */
const OVER_HIM = { behind: 0.2, farthest: 4 };

export const clamp = (value: number, most: number) => Math.min(most, Math.max(-most, value));

/** So far they have to jump to come down on his other side. */
function overHim(way: number, visitor: Walker): number {
  const spot = spotAt(way);
  const { aside, out } = seenFrom(spot, visitor);
  const far = (aside + BESIDE) / Math.max(FRONT, reachAt(spot, out));
  return Math.min(OVER_HIM.farthest, far + OVER_HIM.behind);
}

/** What he does to the stairs: the way they have to go, and the way over his head. */
export function touch(
  way: number,
  visitor: Walker,
): { readonly push: number; readonly over: number } {
  const spot = spotAt(way);
  const { aside, out } = seenFrom(spot, visitor);
  const plough = Math.min(1, Math.max(0, (PLOUGH.to - out) / (PLOUGH.to - PLOUGH.from)));
  const wide = out < 0 ? 0 : BESIDE * plough;
  if (Math.abs(aside) >= wide) return { push: 0, over: 0 };
  const reach = Math.max(FRONT, reachAt(spot, out));
  const missing = aside < FRONT ? aside + wide : aside - wide;
  return { push: clamp(missing / reach, FASTEST), over: overHim(way, visitor) };
}
