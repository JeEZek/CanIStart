import type { Wish } from '../../core/input.ts';
import { STEP_SECONDS } from '../../core/steps.ts';
import { RUN_SPEED, type Walker } from '../../core/walk.ts';
import { lookTo, moveHim } from './body.ts';
import { come, comeDown } from './coming.ts';
import type { Roll } from './roll.ts';
import { placeAt, spotAt } from './track.ts';

/** What he does with the stairs, one after the other. */
type Stage = 'comes' | 'pushes' | 'lets go';

export interface Ride {
  readonly stage: Stage;
  /** -1: he pushes against the left rail, towards the door. 1: against the right one, back to the end of the wall. */
  readonly side: number;
  readonly him: Walker;
  /** So many steps ago somebody wanted him to push for the last time. */
  readonly rests: number;
}

/** Here he pushes against a rail. */
const PUSHES = { aside: 1.08, out: 2.02 };
/** So fast his feet run on the spot while the wheels are stuck. */
const SLIPS = 8 * STEP_SECONDS;
/** Whoever taps still pushes for so many steps after every tap. A little later his hands let go. */
const RESTS = { pushes: 12, holds: 27 };
/** Who wants to run away has let go so many steps ago. */
const LETS_GO = 9;
/** A finger that has only moved a little does not want to run. */
const CLEARLY = 0.35;
/** The end of the wall throws him back so fast and so high. */
const THROWN = { back: 2.6, up: 1.6 };

const enter = (ride: Ride, stage: Stage, him = ride.him): Ride => ({ ...ride, stage, him });

const wantsToPush = ({ grabs, jump }: Wish): boolean => grabs !== undefined || jump;
const wantsToRun = ({ right, ahead }: Wish): boolean => Math.hypot(right, ahead) > CLEARLY;

/** He runs somewhere else than where he looks, more than about 70 degrees aside. */
function isAway({ turn }: Walker, { right, ahead }: Wish): boolean {
  const along = right * Math.sin(turn) - ahead * Math.cos(turn);
  return along < 0.3 * Math.hypot(right, ahead);
}

/** Somebody wants him to push from this side. */
export const begin = (him: Walker, side: number): Ride => ({
  stage: 'comes',
  side,
  him,
  rests: 0,
});

export const isPushing = ({ stage, rests }: Ride): boolean =>
  stage === 'pushes' && rests < RESTS.pushes;

/** He is free again, and runs from here. */
function leave(ride: Ride, { right, ahead }: Wish): Ride {
  const speed = { speedX: right * RUN_SPEED, speedZ: -ahead * RUN_SPEED };
  return enter(ride, 'lets go', { ...ride.him, ...speed });
}

/** What he wants, before the stairs roll on. null: he runs by himself again. */
export function ask(ride: Ride, visitor: Walker, wish: Wish): Ride | null {
  const { stage, him } = ride;
  // If he is somewhere else, the story has taken him away.
  if (stage === 'lets go' || Math.hypot(visitor.x - him.x, visitor.z - him.z) > 0.01) return null;
  const runs = wantsToRun(wish);
  const wantsAway = runs && (stage === 'comes' || isAway(him, wish));
  // Whoever has his hands on them also pushes when he only runs against them.
  const goesOn = wantsToPush(wish) || (stage === 'pushes' && runs && !wantsAway);
  const now = { ...ride, rests: goesOn ? 0 : ride.rests + 1 };
  if (wantsAway && now.rests > LETS_GO) return leave(now, wish);
  return now.rests < RESTS.holds ? now : enter(now, 'lets go');
}

/** Where he looks while he pushes from this side. */
const turnAt = ({ way }: Roll, side: number): number => spotAt(way).turn - (side * Math.PI) / 2;

function comeTo(ride: Ride, roll: Roll): Ride {
  const place = { aside: ride.side * PUSHES.aside, out: PUSHES.out };
  const { him, isThere } = come(ride.him, roll.way, place, turnAt(roll, ride.side));
  return enter(ride, isThere ? 'pushes' : 'comes', him);
}

function push(ride: Ride, roll: Roll): Ride {
  const { him, side } = ride;
  const at = placeAt(roll.way, { aside: side * PUSHES.aside, out: PUSHES.out });
  const slips = roll.speed === 0 && isPushing(ride) ? SLIPS : 0;
  const turn = lookTo(him.turn, turnAt(roll, side));
  return { ...ride, him: moveHim(him, at, comeDown(him), turn, slips) };
}

/** The wheels have bumped against the end of the wall and throw him back. */
function bump(ride: Ride, { way }: Roll): Ride {
  const { turn } = spotAt(way);
  const speed = { speedX: Math.cos(turn) * THROWN.back, speedZ: -Math.sin(turn) * THROWN.back };
  return enter(ride, 'lets go', { ...ride.him, ...speed, rise: THROWN.up });
}

/** One step of him, after the stairs have rolled. */
export function rideOn(ride: Ride, roll: Roll, hasBumped: boolean): Ride {
  if (ride.stage === 'lets go') return ride;
  // At the door they need him no longer.
  if (roll.arrival) return enter(ride, 'lets go');
  if (ride.stage === 'comes') return comeTo(ride, roll);
  return hasBumped ? bump(ride, roll) : push(ride, roll);
}
