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
/** So fast his hands close, and so fast a stretched rope gets short again. */
const CATCHES = 0.35;
const SHRINKS = 0.1;
/** Whoever pulls gets a little less rope than he needs. That makes it straight. */
const TIGHT = 0.96;
/** Below this no knot can sink, there is the sand. */
const GROUND = 0.16;
/** Whoever runs through the rope pushes it aside. */
const BODY = { radius: 0.34, high: 1.05 };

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
  const far = between(one, other) || 1;
  const off = 1 - long / far;
  for (const axis of ['x', 'y', 'z'] as const) {
    const way = (other[axis] - one[axis]) * off;
    one[axis] += way * (1 - share);
    other[axis] -= way * share;
  }
}

/** Nobody can stand inside of a rope. */
function pushAside(knot: Knot, { x, y, z }: Walker): void {
  const away = Math.hypot(knot.x - x, knot.z - z);
  if (away >= BODY.radius || away === 0 || knot.y > y + BODY.high) return;
  knot.x = x + ((knot.x - x) / away) * BODY.radius;
  knot.z = z + ((knot.z - z) / away) * BODY.radius;
}

/**
 * One step of the rope. It hangs at `tie`, `hands` hold its other end or nobody does, and `wind` moves that end.
 * It hangs through as long as the hands are near, and is straight as soon as they pull.
 */
export function swingChain(
  chain: Chain,
  tie: Point,
  hands: Point | null,
  visitor: Walker,
  wind: number,
): Chain {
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
    x: end.x + (hands.x - end.x) * CATCHES,
    y: end.y + (hands.y - end.y) * CATCHES,
    z: end.z + (hands.z - end.z) * CATCHES,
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
  for (const knot of knots) {
    if (!held) pushAside(knot, visitor);
    knot.y = Math.max(GROUND, knot.y);
  }
  return { knots, before: old, part };
}
