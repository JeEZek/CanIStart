import { arc, smooth } from '../../core/curves.ts';
import { type Grip, handsOf, type Point, stretchOf } from '../../core/grab.ts';
import { STEP_SECONDS } from '../../core/steps.ts';
import { RUN_SPEED, type Walker } from '../../core/walk.ts';
import { floorAt } from './floor.ts';
import { follow, REST, type Spring, swing } from './spring.ts';
import { DOOR, FIRST, LONG, pointFrom, RAIL, seenFrom, spotAt, WIDE } from './track.ts';

/** The jump into the place at the door. After it nothing moves any more. */
interface Hop {
  readonly from: number;
  readonly high: number;
  readonly steps: number;
}

export interface Stairs {
  /** How far they have rolled along the walls. 0 is the middle of the blank wall. */
  readonly way: number;
  /** Metres a second. */
  readonly speed: number;
  /** The ends of the left and the right rail. A rail always reaches to its end, however far that is. */
  readonly rails: readonly Spring[];
  /** The rail on his side. This is the one that he can take or holds. */
  readonly chosen: number;
  /** It has just slipped out of his hands. */
  readonly hasSlipped: boolean;
  /** How long and how hard he has pulled, from 0 to 1. */
  readonly strain: number;
  /** How far they lean, in radians. They swing like on a spring. */
  readonly lean: number;
  readonly swing: number;
  readonly hop: Hop | null;
  readonly steps: number;
}

const ROLLS_ON = 0.95;
const HOP_STEPS = 22;
/** Nearly around the corner they already see the door and jump into place by themselves, not very high. */
const CATCHES = DOOR - 2.2;
const INTO_PLACE = 0.55;
/** Over the head of the visitor. */
const OVER_HIM = 1.5;
/** They stop in front of the visitor. Something lower than this rolls under his feet. */
const STOPS = 0.4;
const SPRING = { pull: 0.12, rest: 0.86, lean: 0.03 };

const SIDES = [-1, 1];
/** Nearer to the middle than this he keeps the rail that he has. */
const MIDDLE = 0.15;
/** So far away from the end of a rail he can stand before it stretches, and here he pulls with all his weight. */
const LEASH = { free: 0.35, most: 1.05 };
/** Where the stairs do not follow him, for example at the end of the wall, it slips out of his hands here. */
const SLIPS = 2.8;
/** The stairs are heavy: he has to pull for a moment until they give way. Then they roll off so fast. */
const STRAIN = { haste: 0.045, gives: 0.85, speed: 1.8 };
/** Whoever holds a rail and runs against them pushes them. */
const PUSHES = 4.5;
/** The door is on the right, and towards the camera is nearly as good. */
const FRONT = 0.4;
/** How the rails move when nobody holds them. */
const SNAPS = { pull: 190, brake: 6 };
/** So near he touches them. */
const CLOSE = 0.35;

/** Where the end of a rail is when nobody pulls it. */
function homeOf(way: number, high: number, rail: number): Point {
  const spot = spotAt(way);
  const { x, z } = pointFrom(spot, spot.turn, (SIDES[rail] ?? 1) * RAIL.aside, RAIL.out);
  return { x, y: RAIL.high + high, z };
}

export const start: Stairs = {
  way: 0,
  speed: 0,
  rails: SIDES.map((_, rail) => ({ at: homeOf(0, 0, rail), speed: REST.speed })),
  chosen: 1,
  hasSlipped: false,
  strain: 0,
  lean: 0,
  swing: 0,
  hop: null,
  steps: 0,
};

export const isRepaired = ({ hop }: Stairs): boolean => hop !== null && hop.steps >= HOP_STEPS;

/** Where somebody can stand on them. While they jump, nowhere. */
export const standsAt = (stairs: Stairs): number | null =>
  stairs.hop && !isRepaired(stairs) ? null : stairs.way;

export function gripOf({ way, rails, chosen, hasSlipped, hop }: Stairs): Grip | null {
  const rail = rails[chosen];
  if (hop || hasSlipped || !rail) return null;
  // Only the last jump tears it out of his hands so hard that he falls over.
  const isSoft = way < CATCHES - 0.1;
  return { at: rail.at, root: homeOf(way, 0, chosen), ...LEASH, isSoft };
}

function sway({ lean, swing }: Stairs, speed: number) {
  const next = (swing + (-speed * SPRING.lean - lean) * SPRING.pull) * SPRING.rest;
  return { lean: lean + next, swing: next };
}

/** How high they are in their jump, `later` steps after the last step. */
export function heightOf({ hop }: Stairs, later = 0): number {
  if (!hop) return 0;
  return hop.high * arc(Math.min(1, (hop.steps + later) / HOP_STEPS));
}

function hopOn(stairs: Stairs, hop: Hop): Stairs {
  const steps = hop.steps + 1;
  const way = hop.from + (DOOR - hop.from) * smooth(steps / HOP_STEPS);
  return { ...stairs, way, speed: 0, ...sway(stairs, 0), hop: { ...hop, steps } };
}

/** Kirill does it himself: from wherever they are they jump to the door at once. */
export const finish = (stairs: Stairs): Stairs =>
  stairs.hop ? stairs : { ...stairs, hop: { from: stairs.way, high: OVER_HIM, steps: 0 } };

/** They roll on until the visitor is in their way, and near the door they jump into place. */
function rollOn(stairs: Stairs, visitor: Walker): Stairs {
  if (stairs.hop) return hopOn(stairs, stairs.hop);
  const way = Math.max(FIRST, stairs.way + stairs.speed * STEP_SECONDS);
  if (floorAt(way, visitor) - visitor.y > STOPS) return { ...stairs, speed: 0, ...sway(stairs, 0) };
  const speed = stairs.speed * ROLLS_ON;
  const hop = way > CATCHES ? { from: way, high: INTO_PLACE, steps: 0 } : null;
  return { ...stairs, way, speed, ...sway(stairs, speed), hop };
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

/** One step. He always holds the rail on his side, so in front of the stairs he changes his hands. */
export function step(stairs: Stairs, visitor: Walker, isHeld: boolean): Stairs {
  const { aside, out } = seenFrom(spotAt(stairs.way), visitor);
  const chosen = Math.abs(aside) < MIDDLE ? stairs.chosen : Number(aside > 0);
  const grip = isHeld ? gripOf({ ...stairs, chosen }) : null;
  const home = homeOf(stairs.way, 0, chosen);
  const [x, z] = [visitor.x - home.x, visitor.z - home.z];
  const away = { x, z, far: Math.hypot(x, z) || 1 };
  const isBeside = Math.abs(aside) < WIDE / 2 + CLOSE && out > -CLOSE && out < LONG + CLOSE;

  const effort = grip ? effortOf(visitor, away, isBeside) : 0;
  const strain = stairs.strain + (Math.abs(effort) - stairs.strain) * STRAIN.haste;
  const gives = strain > STRAIN.gives;
  const pulled = gives ? { ...stairs, speed: Math.sign(effort) * STRAIN.speed } : stairs;
  const next = rollOn(pulled, visitor);
  const rails = stairs.rails.map((rail, i) =>
    grip && i === chosen && !next.hop
      ? follow(rail, handsOf(visitor, stretchOf(grip, visitor)))
      : swing(rail, homeOf(next.way, heightOf(next), i), SNAPS),
  );
  return {
    ...next,
    rails,
    chosen,
    hasSlipped: grip?.isSoft === true && away.far > SLIPS,
    strain: gives ? 0 : strain,
    steps: stairs.steps + 1,
  };
}
