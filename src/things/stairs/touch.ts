import { RUN_SPEED, type Walker } from '../../core/walk.ts';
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
/** Around the stairs, also in the corner between them and the wall: here he believes that he pushes them. */
const CLOSE = { aside: BESIDE + 0.2, wall: -0.5, front: LONG + 0.4 };
/** He runs, but he does not get on. In metres a second and metres in one step. */
const WEDGED = { wants: RUN_SPEED * 0.4, gets: 0.02 };

export const clamp = (value: number, most: number) => Math.min(most, Math.max(-most, value));

/** 1 is forward along the walls, -1 back. */
export type Direction = 1 | -1;

/** So far they have to jump to come down on his other side. */
export function overHim(way: number, visitor: Walker, direction: Direction): number {
  const spot = spotAt(way);
  const { aside, out } = seenFrom(spot, visitor);
  const far = (aside * direction + BESIDE) / Math.max(FRONT, reachAt(spot, out));
  return direction * Math.min(OVER_HIM.farthest, far + OVER_HIM.behind);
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
  return { push: clamp(missing / reach, FASTEST), over: overHim(way, visitor, 1) };
}

/** On which side of the stairs he runs against the wall and does not get on. 0 when he does not. */
export function wedgedAt(way: number, visitor: Walker, hasRun: number): Direction | 0 {
  if (hasRun > WEDGED.gets) return 0;
  if (Math.hypot(visitor.speedX, visitor.speedZ) < WEDGED.wants) return 0;
  const { aside, out } = seenFrom(spotAt(way), visitor);
  if (Math.abs(aside) > CLOSE.aside || out < CLOSE.wall || out > CLOSE.front) return 0;
  return aside < 0 ? -1 : 1;
}
