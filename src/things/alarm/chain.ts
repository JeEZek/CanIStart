import type { Point } from '../../core/grab.ts';
import { STEP_SECONDS } from '../../core/steps.ts';
import type { Walker } from '../../core/walk.ts';
import { PIVOT, TIE } from './places.ts';
import type { Lean } from './spring.ts';

/** A rope of equal parts and its wooden handle, which never bends. */
export interface Chain {
  /** The first knot is tied to the bell, the last one is where somebody holds the handle. */
  readonly knots: readonly Point[];
  /** The same one step ago. The difference is how fast they move. */
  readonly before: readonly Point[];
  /** Whoever pulls makes the rope longer. So long is one part of it now. */
  readonly part: number;
}

type Knot = { -readonly [Axis in keyof Point]: Point[Axis] };

export const ROPE = { parts: 5, part: 0.4, handle: 0.58 };
const FALLS = 18 * STEP_SECONDS ** 2;
/** So much of its speed is left after one step. */
const LIVELY = 0.975;
/** So often the parts pull at each other in one step. The more often, the less it looks like rubber. */
const ROUNDS = 12;
/** So fast a stretched rope gets short again. */
const SHRINKS = 0.1;
/** Whoever pulls gets a little less rope than he needs. That makes it straight. */
const TIGHT = 0.96;
/** Below this no knot can sink, there is the sand. */
const GROUND = 0.16;
/** The rope slides along the side of whoever runs through it, and gets only so much of his speed. */
const BODY = { radius: 0.3, high: 1.05, gives: 0.2 };

const between = (one: Point, other: Point): number =>
  Math.hypot(one.x - other.x, one.y - other.y, one.z - other.z);

/** Where the rope is tied while the bell leans. */
export function tieOf({ x, z }: Lean): Point {
  const [sinX, cosX] = [Math.sin(x.at), Math.cos(x.at)];
  const [sinZ, cosZ] = [Math.sin(z.at), Math.cos(z.at)];
  const y = TIE.x * sinX + TIE.y * cosX;
  return {
    x: TIE.x * cosX - TIE.y * sinX,
    y: PIVOT.y + y * cosZ + TIE.z * sinZ,
    z: PIVOT.z + TIE.z * cosZ - y * sinZ,
  };
}

/** Hangs straight down. */
export function hangDown({ x, y, z }: Point): Chain {
  const knots = Array.from({ length: ROPE.parts + 1 }, (_, i) => ({ x, y: y - i * ROPE.part, z }));
  knots.push({ x, y: y - ROPE.parts * ROPE.part - ROPE.handle, z });
  return { knots, before: knots, part: ROPE.part };
}

export const endOf = ({ knots }: Chain): Point => knots.at(-1) ?? { x: 0, y: 0, z: 0 };

/** Brings two knots so far apart as they have to be. `share` is what the second one does for it. */
function tighten(one: Knot, other: Knot, long: number, share: number): void {
  const off = 1 - long / (between(one, other) || 1);
  const [x, y, z] = [other.x - one.x, other.y - one.y, other.z - one.z];
  one.x += x * off * (1 - share);
  one.y += y * off * (1 - share);
  one.z += z * off * (1 - share);
  other.x -= x * off * share;
  other.y -= y * off * share;
  other.z -= z * off * share;
}

/** Nobody can stand inside of a rope. It moves out of his way to the side and never runs ahead of him. */
function letPass(knot: Knot, before: Knot, { x, y, z, turn }: Walker): void {
  const [aheadX, aheadZ] = [Math.sin(turn), Math.cos(turn)];
  const [toX, toZ] = [knot.x - x, knot.z - z];
  const ahead = toX * aheadX + toZ * aheadZ;
  const aside = toX * aheadZ - toZ * aheadX;
  if (Math.hypot(toX, toZ) >= BODY.radius || knot.y > y + BODY.high) return;
  const edge = Math.sqrt(BODY.radius ** 2 - ahead ** 2);
  const way = (aside < 0 ? -edge : edge) - aside;
  knot.x += aheadZ * way;
  knot.z -= aheadX * way;
  before.x += aheadZ * way * (1 - BODY.gives);
  before.z -= aheadX * way * (1 - BODY.gives);
}

/** What moves the rope in one step. */
interface Moved {
  /** Here it is tied to the bell. */
  readonly tie: Point;
  /** The hands that hold its other end, and which part of the way the handle goes to them in this step. */
  readonly hands: Point | null;
  readonly catches: number;
  readonly visitor: Walker;
  /** So far the wind moves its end to the right. */
  readonly wind: number;
}

/** One step of the rope. It hangs through as long as the hands are near, and is straight as soon as they pull. */
export function swingChain(chain: Chain, { tie, hands, catches, visitor, wind }: Moved): Chain {
  const { knots: old, before, part: long } = chain;
  const last = old.length - 1;
  const knots = old.map((at, i): Knot => {
    const from = before[i] ?? at;
    return {
      x: at.x + (at.x - from.x) * LIVELY + (wind * i) / last,
      y: at.y + (at.y - from.y) * LIVELY - FALLS,
      z: at.z + (at.z - from.z) * LIVELY,
    };
  });
  const end = endOf(chain);
  const held = hands && {
    x: end.x + (hands.x - end.x) * catches,
    y: end.y + (hands.y - end.y) * catches,
    z: end.z + (hands.z - end.z) * catches,
  };
  const part = held
    ? Math.max(ROPE.part, ((between(tie, held) - ROPE.handle) / ROPE.parts) * TIGHT)
    : long + (ROPE.part - long) * SHRINKS;

  knots[0] = { ...tie };
  if (held) knots[last] = held;
  for (let round = 0; round < ROUNDS; round++) {
    for (let i = 1; i <= last; i++) {
      const one = knots[i - 1];
      const other = knots[i];
      if (!one || !other) continue;
      const share = i === 1 ? 1 : i === last && held ? 0 : 0.5;
      tighten(one, other, i === last ? ROPE.handle : part, share);
    }
  }
  const from = old.map((at): Knot => ({ ...at }));
  knots.forEach((knot, i) => {
    const was = from[i];
    if (was && !held) letPass(knot, was, visitor);
    knot.y = Math.max(GROUND, knot.y);
  });
  return { knots, before: from, part };
}
