import type { Point } from '../../core/grab.ts';
import { CAR, groundAt, pointFrom, type Stand, seenFrom } from './road.ts';

/** A chain of points. The first one is tied to the car, the last one is the far end of the loop. */
export interface Rope {
  readonly at: readonly Point[];
  /** Where they were one step before. So the rope knows how fast it moves. */
  readonly before: readonly Point[];
  /** How long one link is now. Pulled, it gets longer at once, and shorter again only slowly. */
  readonly link: number;
}

/** Something draws the loop to a point, so much of the way in every step. */
export interface Draws {
  readonly to: Point;
  readonly haste: number;
}

/** The point to which it is tied, and the car that it does not go through. */
export interface Knot {
  readonly at: Point;
  readonly car: Stand;
}

type Moving = { -readonly [Axis in keyof Point]: Point[Axis] };

export const LINKS = 10;
/** So many of them at the end are the loop. It is stiff, so that it stays round. */
export const LOOP_LINKS = 3;
/** So long is one link when nobody pulls, and so much shorter it can get in one step. After a crash the rope is loose. */
export const LINK = 0.13;
const SHRINKS = 0.0006;
/** Pulled, it wants to be shorter than the way between its ends. So it is tight and hangs through only a little. */
const TIGHT = 0.95;
/** It is thick, so it never bends sharper than this: two links together stay so long, in links. */
const BENDS = 1.75;
export const THICK = 0.052;
/** In every step it falls so much faster, and keeps so much of its speed in the air and on the ground. */
const FALLS = 0.0052;
const KEEPS = { air: 0.97, ground: 0.6 };
/** So often the links pull at each other until all of them fit. */
const ROUNDS = 14;
/** How it lies on the road before the car, and after how many steps it lies still. */
const LIES = { ahead: 0.9, aside: 0.2 };
const SETTLES = 200;
/** So fast its loop flies when it comes off, in every step, and so much faster its other end. */
const TOSSED = { away: 0.035, up: 0.07, whips: 1.3 };

const heightAt = (spot: Point): number => Math.max(0, groundAt(spot)) + THICK;

/** Brings two points to their distance. */
function fit(one: Moving, other: Moving, long: number): void {
  const x = other.x - one.x;
  const y = other.y - one.y;
  const z = other.z - one.z;
  const now = Math.hypot(x, y, z) || long;
  const part = (now - long) / now / 2;
  one.x += x * part;
  one.y += y * part;
  one.z += z * part;
  other.x -= x * part;
  other.y -= y * part;
  other.z -= z * part;
}

/** The same, but they may be farther away from each other. So the rope is a little stiff. */
function spread(one: Moving, other: Moving, long: number): void {
  if (Math.hypot(other.x - one.x, other.y - one.y, other.z - one.z) < long) fit(one, other, long);
}

/** It lies on the ground and around the car, not in them. */
function keepOut(point: Moving, knot: Knot | null): void {
  point.y = Math.max(point.y, heightAt(point));
  if (!knot) return;
  const { car } = knot;
  const { x, z } = seenFrom(car, point);
  if (Math.abs(x) > CAR.long || Math.abs(z) > CAR.wide) return;
  const isInFront = x + CAR.long < CAR.wide - Math.abs(z);
  const out = isInFront ? { x: -CAR.long, z } : { x, z: Math.sign(z) * CAR.wide };
  Object.assign(point, pointFrom(car, { ...out, y: point.y }));
}

/** Falls and flies on as before. On the ground it soon lies still. */
function fly(point: Point, before: Point): Moving {
  const keeps = point.y <= heightAt(point) ? KEEPS.ground : KEEPS.air;
  return {
    x: point.x + (point.x - before.x) * keeps,
    y: point.y + (point.y - before.y) * keeps - FALLS,
    z: point.z + (point.z - before.z) * keeps,
  };
}

const closerTo = (from: Point, { to, haste }: Draws): Point => ({
  x: from.x + (to.x - from.x) * haste,
  y: from.y + (to.y - from.y) * haste,
  z: from.z + (to.z - from.z) * haste,
});

/** One step of the rope. Without a knot it has come off, without `draws` nobody touches it. */
export function moveRope(rope: Rope, knot: Knot | null, draws: Draws | null): Rope {
  const { at, before } = rope;
  const points = at.map((point, i) => fly(point, before[i] ?? point));
  const [first] = points;
  const neck = points[LINKS - LOOP_LINKS];
  const tip = points[LINKS];
  const old = at[LINKS];
  if (!first || !neck || !tip || !old) return rope;
  const end = draws && closerTo(old, draws);
  const tied = knot?.at;
  const far = tied && end ? Math.hypot(end.x - tied.x, end.y - tied.y, end.z - tied.z) : 0;
  const link = Math.max(LINK, rope.link - SHRINKS, (far * TIGHT) / LINKS);
  for (let round = 0; round < ROUNDS; round++) {
    spread(neck, tip, LOOP_LINKS * link);
    points.forEach((one, i) => {
      const next = points[i + 1];
      const afterNext = points[i + 2];
      if (afterNext) spread(one, afterNext, BENDS * link);
      if (next) fit(one, next, link);
    });
    for (const point of points) keepOut(point, knot);
    if (tied) Object.assign(first, tied);
    if (end) Object.assign(tip, end);
  }
  return { at: points, before: at, link };
}

/** It has come off: it flies to where the loop is and up, and its loose end whips over the loop. */
export function tossRope({ at, link }: Rope): Rope {
  const [tied, end] = [at[0], at[LINKS]];
  if (!tied || !end) return { at, before: at, link };
  const far = Math.hypot(end.x - tied.x, end.z - tied.z) || 1;
  const x = (end.x - tied.x) / far;
  const z = (end.z - tied.z) / far;
  const before = at.map((point, i) => {
    const fast = 1 + TOSSED.whips * (1 - i / LINKS);
    const away = TOSSED.away * fast;
    return { x: point.x - x * away, y: point.y - TOSSED.up * fast, z: point.z - z * away };
  });
  return { at, before, link };
}

/** It hangs down from the car and lies in a loose curve on the road, its loop a little nearer to the camera. */
export function layRope(knot: Knot): Rope {
  const { at: tied, car } = knot;
  const down = tied.y - THICK;
  const from = seenFrom(car, tied);
  const at = Array.from({ length: LINKS + 1 }, (_, i) => {
    const lies = Math.max(0, i * LINK - down);
    return pointFrom(car, {
      x: from.x - lies * LIES.ahead,
      y: tied.y - Math.min(down, i * LINK),
      z: from.z + lies * LIES.aside + Math.sin(lies * 6) * 0.07,
    });
  });
  let rope: Rope = { at, before: at, link: LINK };
  for (let i = 0; i < SETTLES; i++) rope = moveRope(rope, knot, null);
  return rope;
}
