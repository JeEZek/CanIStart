/** A point of the world in meters. X goes to the right, Z towards the camera, and on the paper that is down. */
export interface Point {
  readonly x: number;
  readonly z: number;
}

/** What has to be checked: which drawing belongs to it, and what is written beside it. */
interface Task extends Point {
  readonly name: string;
  readonly text: string;
}

/** Everything that Kirill has drawn on his map. */
export interface Plan {
  /** The land reaches so far to every side. */
  readonly half: number;
  readonly lake: readonly Point[];
  /** The middle of the village, and all roads. */
  readonly square: readonly Point[];
  readonly roads: readonly (readonly Point[])[];
  /** Here the car drives around. */
  readonly ring: Point & { readonly radius: number };
  readonly shop: Point;
  readonly lighthouse: Point;
  readonly houses: readonly Point[];
  readonly trees: readonly (Point & { readonly isFir?: boolean })[];
  /** In the order of the list. */
  readonly tasks: readonly Task[];
}

/** A point of the drawing. */
export type Spot = readonly [x: number, y: number];

/** From the world to the drawing. */
export type Frame = (point: Point) => Spot;

/** The size of the drawing. How large one sees it, the window says. */
export const WIDTH = 292;
export const HEIGHT = 250;
/** The land on the paper. */
const LAND = { left: 10, top: 16, wide: WIDTH - 20, high: HEIGHT - 30 };
/** The middle, where everything has to be checked, is drawn so much larger than the forest around it. */
const MIDDLE = 0.2;

export function frameOf(half: number): Frame {
  /** 0 is one edge of the land, 1 the other one. */
  const part = (at: number): number => {
    const inside = Math.max(-1, Math.min(1, at / half));
    return (at / half + MIDDLE * Math.sin(Math.PI * inside) + 1) / 2;
  };
  return ({ x, z }) => [LAND.left + part(x) * LAND.wide, LAND.top + part(z) * LAND.high];
}
