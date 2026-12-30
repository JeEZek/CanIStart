import type { Circle, Land } from './walk.ts';

/** Half of his body. */
const BODY = 0.3;
/** So far beside an edge his foot still finds room. */
const FOOT = 0.1;
/** Whoever lets go of an edge is pushed away from it by this in one step. It is more than he runs, so nobody gets in. */
const PUSHES = 0.1;

export interface Spot {
  readonly x: number;
  readonly z: number;
}

const between = (one: Spot, other: Spot): number => Math.hypot(one.x - other.x, one.z - other.z);

/** The land with only what is so near that he can touch it. */
export const lookAround = (land: Land, at: Spot, reach: number): Land => ({
  heightAt: (x, z) => land.heightAt(x, z),
  slopeAt: (x, z) => land.slopeAt?.(x, z) ?? null,
  obstacles: land.obstacles.filter((circle) => between(circle, at) < circle.radius + reach),
});

/**
 * So near he gets to the middle of a thing when his feet are at this height. Above it nothing stops him, and just below
 * its edge there is still little that does. So whoever steps off it is not pushed away at once.
 */
function roomAt({ radius, top = Number.POSITIVE_INFINITY }: Circle, feet: number): number {
  const below = Math.min(1, (top - feet) / BODY);
  return below > 0 ? radius + FOOT + (BODY - FOOT) * below : 0;
}

/** Puts him beside everything that is higher than his feet. */
export function pushOut(at: Spot, feet: number, obstacles: readonly Circle[]): Spot {
  let { x, z } = at;
  for (const circle of obstacles) {
    const away = Math.hypot(x - circle.x, z - circle.z);
    const room = roomAt(circle, feet);
    if (away >= room || away === 0) continue;
    const to = circle.top === undefined ? room : Math.min(room, away + PUSHES);
    x = circle.x + ((x - circle.x) / away) * to;
    z = circle.z + ((z - circle.z) / away) * to;
  }
  return { x, z };
}

/** Does this way lead against something that ends above his feet, but lower than `reach`? */
export const isAgainst = (
  from: Spot,
  to: Spot,
  feet: number,
  reach: number,
  obstacles: readonly Circle[],
): boolean =>
  obstacles.some((circle) => {
    const { top = Number.POSITIVE_INFINITY } = circle;
    if (top <= feet || top >= reach) return false;
    const away = between(to, circle);
    return away < roomAt(circle, feet) && away < between(from, circle);
  });

/** What is below his feet. */
export interface Floor {
  readonly y: number;
  /** It is too round or too narrow to stand on it. */
  readonly slippery?: Circle;
}

/** The ground, or the top of something that his feet are above. */
export function findFloor({ heightAt, obstacles }: Land, at: Spot, feet: number): Floor {
  let floor: Floor = { y: heightAt(at.x, at.z) };
  for (const circle of obstacles) {
    const { radius, top = Number.POSITIVE_INFINITY, isFlat } = circle;
    if (top > feet || top <= floor.y || between(at, circle) > radius + FOOT) continue;
    floor = isFlat ? { y: top } : { y: top, slippery: circle };
  }
  return floor;
}
