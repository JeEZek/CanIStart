import type { Point } from '../../core/grab.ts';
import { CAR, groundAt, isInside } from './road.ts';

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
/** After so many steps it lies still. */
const SETTLES = 200;
/** So fast its loop flies when it comes off, in every step, and so much faster its other end. */
const TOSSED = { away: 0.035, up: 0.07, whips: 1.3 };

const heightAt = (spot: Point): number => Math.max(0, groundAt(spot)) + THICK;

/** Brings two points to their distance. With `isOnly` it only pushes them apart. */
function fit(one: Moving, other: Moving, long: number, isOnly: boolean): void {
  const x = other.x - one.x;
  const y = other.y - one.y;
  const z = other.z - one.z;
  const now = Math.hypot(x, y, z) || long;
  if (isOnly && now > long) return;
  const part = (now - long) / now / 2;
  one.x += x * part;
  one.y += y * part;
  one.z += z * part;
  other.x -= x * part;
  other.y -= y * part;
  other.z -= z * part;
}

/** It lies on the ground and around the car, not in them. */
function keepOut(point: Moving, carX: number): void {
  point.y = Math.max(point.y, heightAt(point));
  if (!isInside(CAR, carX, point)) return;
  const front = carX - CAR.long;
  if (point.x - front < CAR.wide - Math.abs(point.z)) point.x = front;
  else point.z = Math.sign(point.z) * CAR.wide;
}

/** One step of the rope. Without `tied` it has come off, without `draws` nobody touches it. */
export function moveRope(
  { at, before, link: old }: Rope,
  tied: Point | null,
  draws: Draws | null,
  carX: number,
): Rope {
  const points = at.map((point, i): Moving => {
    const last = before[i] ?? point;
    const keeps = point.y <= heightAt(point) ? KEEPS.ground : KEEPS.air;
    return {
      x: point.x + (point.x - last.x) * keeps,
      y: point.y + (point.y - last.y) * keeps - FALLS,
      z: point.z + (point.z - last.z) * keeps,
    };
  });
  const last = at.at(-1);
  const end = draws &&
    last && {
      x: last.x + (draws.to.x - last.x) * draws.haste,
      y: last.y + (draws.to.y - last.y) * draws.haste,
      z: last.z + (draws.to.z - last.z) * draws.haste,
    };
  const far = tied && end ? Math.hypot(end.x - tied.x, end.y - tied.y, end.z - tied.z) : 0;
  const link = Math.max(LINK, old - SHRINKS, (far * TIGHT) / LINKS);
  const [neck, tip] = [points[LINKS - LOOP_LINKS], points[LINKS]];
  for (let round = 0; round < ROUNDS; round++) {
    if (neck && tip) fit(neck, tip, LOOP_LINKS * link, true);
    points.forEach((one, i) => {
      const [next, afterNext] = [points[i + 1], points[i + 2]];
      if (afterNext) fit(one, afterNext, BENDS * link, true);
      if (next) fit(one, next, link, false);
    });
    for (const point of points) keepOut(point, carX);
    if (tied) Object.assign(points[0] ?? {}, tied);
    if (end) Object.assign(tip ?? {}, end);
  }
  return { at: points, before: at, link };
}

/** It has come off: it flies to one side and up, and its loose end whips over the loop. */
export const tossRope = ({ at, link }: Rope, side: number): Rope => ({
  at,
  link,
  before: at.map(({ x, y, z }, i) => {
    const fast = 1 + TOSSED.whips * (1 - i / LINKS);
    return { x: x - side * TOSSED.away * fast, y: y - TOSSED.up * fast, z };
  }),
});

/** It hangs down from the car and lies in a loose curve on the road, its loop on the side of the camera. */
export function layRope(tied: Point, carX: number): Rope {
  const down = tied.y - THICK;
  const at = Array.from({ length: LINKS + 1 }, (_, i) => {
    const lies = Math.max(0, i * LINK - down);
    return {
      x: tied.x - lies * 0.75,
      y: tied.y - Math.min(down, i * LINK),
      z: tied.z + lies * 0.55 + Math.sin(lies * 6) * 0.07,
    };
  });
  let rope: Rope = { at, before: at, link: LINK };
  for (let i = 0; i < SETTLES; i++) rope = moveRope(rope, tied, null, carX);
  return rope;
}
