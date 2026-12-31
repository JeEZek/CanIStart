export interface Point {
  readonly x: number;
  readonly z: number;
}

/** The middle of a small world inside of the large one, and how it is turned. */
export interface Spot extends Point {
  readonly turn: number;
}

/** A point of a small world in the coordinates of the large one. */
export function toWorld({ x, z, turn }: Spot, point: Point): Point {
  const cos = Math.cos(turn);
  const sin = Math.sin(turn);
  return { x: x + point.x * cos + point.z * sin, z: z - point.x * sin + point.z * cos };
}

/** The other way round. */
export function toThing({ x, z, turn }: Spot, point: Point): Point {
  const cos = Math.cos(turn);
  const sin = Math.sin(turn);
  const right = point.x - x;
  const near = point.z - z;
  return { x: right * cos - near * sin, z: right * sin + near * cos };
}
