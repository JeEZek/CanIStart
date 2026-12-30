import { arc } from '../../core/curves.ts';
import type { Wish } from '../../core/input.ts';
import { STEP_SECONDS } from '../../core/steps.ts';
import { JUMP_SPEED, RUN_SPEED, type Walker } from '../../core/walk.ts';
import { lookTo, moveHim } from './body.ts';
import { come, comeDown } from './coming.ts';
import { fly, hasLanded, sit } from './flight.ts';
import type { Roll } from './roll.ts';
import { DOOR, HALF, placeAt, spotAt } from './track.ts';

/** What he does with the stairs, one after the other. */
type Stage = 'comes' | 'pushes' | 'hops on' | 'rides' | 'flies' | 'sits' | 'lets go';

export interface Ride {
  readonly stage: Stage;
  /** Steps since this stage began. */
  readonly steps: number;
  /** -1: he pushes against the left rail, towards the door. 1: against the right one, back to the end of the wall. */
  readonly side: number;
  readonly him: Walker;
  /** Where he was when this stage began. */
  readonly from: Walker;
  /** So many steps ago somebody wanted him to push for the last time. */
  readonly rests: number;
}

/** Here he pushes against a rail, and here he stands on the lowest step. */
const PUSHES = { aside: 1.08, out: 2.02 };
const STANDS = { aside: 0.16, out: 1.9, high: 0.35 };
/** So fast his feet run on the spot while the wheels are stuck. */
const SLIPS = 8 * STEP_SECONDS;
/** Whoever taps still pushes for so many steps after every tap. A little later his hands let go. */
const RESTS = { pushes: 12, holds: 27 };
/** Who wants to run away has let go so many steps ago. */
const LETS_GO = 9;
/** A finger that has only moved a little does not want to run. */
const CLEARLY = 0.35;
/** At the corner he hops on them if they are so fast and the door is not too near. On his way he goes around the rail. */
const HOPS = { speed: 2, from: HALF, until: DOOR - 1.6, steps: 22, high: 0.42, around: 0.32 };
/** The end of the wall throws him back so fast and so high, and when he leaves the ride he hops off so high. */
const THROWN = { back: 2.6, up: 1.6 };
const HOPS_OFF = 3.4;
/** After so many steps on the blanket he runs or jumps away if somebody wants it, and at last he stands up by himself. */
const SITS = { runs: 32, jumps: 60, most: 150 };

const enter = (ride: Ride, stage: Stage, him = ride.him): Ride => ({
  ...ride,
  stage,
  steps: 0,
  him,
  from: him,
});
const goOn = (ride: Ride, him: Walker): Ride => ({ ...ride, steps: ride.steps + 1, him });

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
  steps: 0,
  side,
  him,
  from: him,
  rests: 0,
});

export const isPushing = ({ stage, rests }: Ride): boolean =>
  stage === 'pushes' && rests < RESTS.pushes;
export const isRiding = ({ stage }: Ride): boolean => stage === 'hops on' || stage === 'rides';

/** He is free again, and runs or jumps from here. */
function leave(ride: Ride, { right, ahead }: Wish, rise: number): Ride {
  const speed = { speedX: right * RUN_SPEED, speedZ: -ahead * RUN_SPEED };
  return enter(ride, 'lets go', { ...ride.him, ...speed, rise });
}

/** What he wants, before the stairs roll on. null: he runs by himself again. */
export function ask(ride: Ride, visitor: Walker, wish: Wish): Ride | null {
  const { stage, him, steps } = ride;
  // If he is somewhere else, the story has taken him away.
  if (stage === 'lets go' || Math.hypot(visitor.x - him.x, visitor.z - him.z) > 0.01) return null;
  const runs = wantsToRun(wish);
  const wantsAway = runs && (stage === 'comes' || isAway(him, wish));
  // Whoever has his hands on them also pushes when he only runs against them.
  const goesOn = wantsToPush(wish) || (stage === 'pushes' && runs && !wantsAway);
  const now = { ...ride, rests: goesOn ? 0 : ride.rests + 1 };
  if (stage === 'flies') return now;
  if (stage === 'sits') {
    const jumps = wish.jump && steps > SITS.jumps;
    const goes = jumps || (runs && steps > SITS.runs) || steps > SITS.most;
    return goes ? leave(now, wish, jumps ? JUMP_SPEED : 0) : now;
  }
  if (wantsAway && now.rests > LETS_GO) return leave(now, wish, isRiding(now) ? HOPS_OFF : 0);
  return isRiding(now) || now.rests < RESTS.holds ? now : enter(now, 'lets go');
}

/** Where he looks while he pushes from this side. */
const turnAt = ({ way }: Roll, side: number): number => spotAt(way).turn - (side * Math.PI) / 2;

function comeTo(ride: Ride, roll: Roll): Ride {
  const place = { aside: ride.side * PUSHES.aside, out: PUSHES.out };
  const { him, isThere } = come(ride.him, roll.way, place, turnAt(roll, ride.side));
  return isThere ? enter(ride, 'pushes', him) : goOn(ride, him);
}

function push(ride: Ride, roll: Roll): Ride {
  const { him, side } = ride;
  const at = placeAt(roll.way, { aside: side * PUSHES.aside, out: PUSHES.out });
  const slips = roll.speed === 0 && isPushing(ride) ? SLIPS : 0;
  const moved = moveHim(him, at, comeDown(him), lookTo(him.turn, turnAt(roll, side)), slips);
  const isFast = side < 0 && ride.rests === 0 && roll.speed > HOPS.speed;
  const isThere = roll.way > HOPS.from && roll.way < HOPS.until;
  return isFast && isThere ? enter(ride, 'hops on', moved) : goOn(ride, moved);
}

/** Around the end of the rail and onto the lowest step. There he goes on looking to where they roll. */
function hopOn(ride: Ride, roll: Roll): Ride {
  const part = (ride.steps + 1) / HOPS.steps;
  const at = placeAt(roll.way, {
    aside: -PUSHES.aside + (STANDS.aside + PUSHES.aside) * part,
    out: PUSHES.out + (STANDS.out - PUSHES.out) * part + HOPS.around * arc(part),
  });
  const high = ride.from.y * (1 - part) + STANDS.high * part + HOPS.high * arc(part);
  const moved = moveHim(ride.him, at, high, lookTo(ride.him.turn, turnAt(roll, -1)));
  return part === 1 ? enter(ride, 'rides', moved) : goOn(ride, moved);
}

function stay(ride: Ride, roll: Roll): Ride {
  const turn = lookTo(ride.him.turn, turnAt(roll, -1));
  return goOn(ride, moveHim(ride.him, placeAt(roll.way, STANDS), STANDS.high, turn));
}

/** The wheels have bumped against the end of the wall and throw him back. */
function bump(ride: Ride, { way }: Roll): Ride {
  const { turn } = spotAt(way);
  const speed = { speedX: Math.cos(turn) * THROWN.back, speedZ: -Math.sin(turn) * THROWN.back };
  return enter(ride, 'lets go', { ...ride.him, ...speed, rise: THROWN.up });
}

/** The stairs have stopped, he has not. */
function flyOn(last: Ride): Ride {
  const ride = last.stage === 'flies' ? last : enter(last, 'flies');
  const next = goOn(ride, fly(ride.him, ride.from, ride.steps + 1));
  return hasLanded(next.steps) ? enter(next, 'sits') : next;
}

/** One step of him, after the stairs have rolled. */
export function rideOn(ride: Ride, roll: Roll, hasBumped: boolean): Ride {
  const { stage } = ride;
  if (stage === 'lets go') return ride;
  if (stage === 'sits') return goOn(ride, sit(ride.him, ride.steps));
  // Without him they can also get to the door.
  if (stage === 'comes') return roll.arrival ? enter(ride, 'lets go') : comeTo(ride, roll);
  if (roll.arrival) return flyOn(ride);
  if (hasBumped) return bump(ride, roll);
  if (stage === 'hops on') return hopOn(ride, roll);
  return stage === 'rides' ? stay(ride, roll) : push(ride, roll);
}
