/** A direction on the ground, or a place there. */
export interface Way {
  readonly x: number;
  readonly z: number;
}

export const farFrom = (from: Way, { x, z }: Way): number => Math.hypot(x - from.x, z - from.z);
export const angleTo = (from: Way, { x, z }: Way): number => Math.atan2(x - from.x, z - from.z);

/** The shorter way round from one angle to another one. */
export const shortWay = (from: number, to: number): number =>
  Math.atan2(Math.sin(to - from), Math.cos(to - from));

/** The next place on a circle around somebody, on the side that is nearer to the goal. `far` is one step. */
export function goAround(from: Way, him: Way, to: Way, far: number, radius: number): Way {
  const angle = angleTo(him, from);
  const side = Math.sign(shortWay(angle, angleTo(him, to))) || 1;
  const next = angle + (side * far) / radius;
  const away = Math.min(radius, farFrom(him, from) + far);
  return { x: him.x + Math.sin(next) * away, z: him.z + Math.cos(next) * away };
}
