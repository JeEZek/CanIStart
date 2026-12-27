import { type Grip, handsOf, type Point, stretchOf } from '../../core/grab.ts';
import { STEP_SECONDS } from '../../core/steps.ts';
import { RUN_SPEED, type Walker } from '../../core/walk.ts';
import { CATCHES, giveWay, heightOf, isAtDoor, jump, type Roll, rollOn, STANDS } from './roll.ts';
import { follow, REST, type Spring, swing } from './spring.ts';
import { LONG, pointFrom, RAIL, seenFrom, spotAt, WIDE } from './track.ts';

export interface Stairs {
  readonly roll: Roll;
  /** The ends of the left and the right rail. A rail always reaches to its end, however far that is. */
  readonly rails: readonly Spring[];
  /** The rail on his side. This is the one that he can take or holds. */
  readonly chosen: number;
  /** It has just slipped out of his hands. */
  readonly hasSlipped: boolean;
  /** How long and how hard he has pulled, from 0 to 1. */
  readonly strain: number;
  /** How far they lean, for every meter of their height. */
  readonly lean: Spring;
  readonly steps: number;
}

const SIDES = [-1, 1];
/** Nearer to the middle than this he keeps the rail that he has. */
const MIDDLE = 0.15;
/** So far away from the end of a rail he can stand before it stretches, and here he pulls with all his weight. */
const LEASH = { free: 0.35, most: 1.05 };
/** Where the stairs do not follow him, for example at the end of the wall, it slips out of his hands here. */
const SLIPS = 2.8;
/** The stairs are heavy: he has to pull for a moment until they give way. */
const STRAIN = { haste: 0.045, gives: 0.85 };
/** Whoever holds a rail and runs against them pushes them. */
const PUSHES = 4.5;
/** The door is on the right, and towards the camera is nearly as good. */
const FRONT = 0.4;
/** Over the head of the visitor. */
const OVER_HIM = 1.5;
/** From here the rail on his side notices him and beckons. */
const NOTICES = 5.6;
const BECKONS = { far: 0.16, haste: 0.16 };
/** How the rails move when nobody holds them, and how the stairs rock. */
const SNAPS = { pull: 190, brake: 6 };
const BENDS = { pull: 70, brake: 11 };
const ROCKS = { pull: 150, brake: 5 };
/** How far they lean to him when he pulls, how much their top stays behind the wheels, and how they feel a bump. */
const LEANS = { pulled: 0.18, lags: 0.09, touched: 0.012 };
/** So near he touches them. */
const CLOSE = 0.35;

/** Where the end of a rail is when nobody pulls it. */
function homeOf(roll: Roll, { at }: Spring, rail: number): Point {
  const spot = spotAt(roll.way);
  const { x, z } = pointFrom(spot, spot.turn, (SIDES[rail] ?? 1) * RAIL.aside, RAIL.out);
  return { x: x + at.x * RAIL.high, y: RAIL.high + heightOf(roll), z: z + at.z * RAIL.high };
}

export const start: Stairs = {
  roll: STANDS,
  rails: SIDES.map((_, rail) => ({ at: homeOf(STANDS, REST, rail), speed: REST.speed })),
  chosen: 1,
  hasSlipped: false,
  strain: 0,
  lean: REST,
  steps: 0,
};

export const isRepaired = ({ roll }: Stairs): boolean => isAtDoor(roll);

export function gripOf({ roll, rails, chosen, hasSlipped, lean }: Stairs): Grip | null {
  const rail = rails[chosen];
  if (roll.hop || hasSlipped || !rail) return null;
  // Only the last jump tears it out of his hands so hard that he falls over.
  const isSoft = roll.way < CATCHES - 0.1;
  return { at: rail.at, root: homeOf(roll, lean, chosen), ...LEASH, isSoft };
}

/** Where he is, seen from the end of the rail on his side. */
interface Away {
  readonly x: number;
  readonly z: number;
  readonly far: number;
}

/** Beside them he pushes them to where he runs. Farther away he pulls them to himself. Plus is towards the door. */
function effortOf({ speedX, speedZ }: Walker, { x, z, far }: Away, isBeside: boolean): number {
  if (isBeside) return ((speedX + speedZ * FRONT) / RUN_SPEED) * PUSHES;
  const tight = Math.max(0, far - LEASH.free) / (LEASH.most - LEASH.free);
  return x + z * FRONT > 0 ? tight : -tight;
}

/** They lean to him while he pulls, and rock when the wheels change their speed or when somebody runs into them. */
function rock({ lean, strain, roll }: Stairs, next: Roll, away: Away, bump: Point): Spring {
  const { turn } = spotAt(roll.way);
  const kick = ((next.moved - roll.moved) / STEP_SECONDS) * LEANS.lags;
  const { x, z } = lean.speed;
  const speed = { x: x - kick * Math.cos(turn), y: 0, z: z + kick * Math.sin(turn) };
  const pulled = (strain * LEANS.pulled) / away.far;
  const to = { x: away.x * pulled + bump.x, y: 0, z: away.z * pulled + bump.z };
  return swing({ at: lean.at, speed }, to, ROCKS);
}

/** One step. He always holds the rail on his side, so in front of the stairs he changes his hands. */
export function step(stairs: Stairs, visitor: Walker, isHeld: boolean): Stairs {
  const steps = stairs.steps + 1;
  const { roll: before, lean } = stairs;
  const { aside, out } = seenFrom(spotAt(before.way), visitor);
  const chosen = Math.abs(aside) < MIDDLE ? stairs.chosen : Number(aside > 0);
  const grip = isHeld ? gripOf({ ...stairs, chosen }) : null;
  const home = homeOf(before, lean, chosen);
  const [x, z] = [visitor.x - home.x, visitor.z - home.z];
  const away = { x, z, far: Math.hypot(x, z) || 1 };
  const isBeside = Math.abs(aside) < WIDE / 2 + CLOSE && out > -CLOSE && out < LONG + CLOSE;

  const effort = grip ? effortOf(visitor, away, isBeside) : 0;
  const wanted = before.jerk ? 0 : Math.abs(effort);
  const strain = stairs.strain + (wanted - stairs.strain) * STRAIN.haste;
  const gives = strain > STRAIN.gives;
  const roll = rollOn(gives ? giveWay(before, Math.sign(effort)) : before, visitor);

  const rails = stairs.rails.map((rail, i) => {
    const place = homeOf(roll, lean, i);
    if (i !== chosen || roll.hop) return swing(rail, place, SNAPS);
    if (grip) return follow(rail, handsOf(visitor, stretchOf(grip, visitor)));
    if (away.far > NOTICES) return swing(rail, place, SNAPS);
    const wave = Math.sin(steps * BECKONS.haste) * BECKONS.far;
    return swing(rail, { ...place, x: place.x + wave }, BENDS);
  });
  const bumps = isBeside && !roll.hop ? LEANS.touched : 0;
  const bump = { x: visitor.speedX * bumps, y: 0, z: visitor.speedZ * bumps };
  return {
    roll,
    rails,
    chosen,
    hasSlipped: grip?.isSoft === true && !roll.jerk && away.far > SLIPS,
    strain: gives ? 0 : strain,
    lean: rock(stairs, roll, away, bump),
    steps,
  };
}

/** Kirill does it himself: from wherever they are they jump to the door at once. */
export const finish = (stairs: Stairs): Stairs =>
  stairs.roll.hop ? stairs : { ...stairs, strain: 0, roll: jump(stairs.roll, OVER_HIM) };
