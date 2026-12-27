/** The board of the robot's sign, and how far up its middle is. */
export const SIGN = { width: 2.7, height: 1.3, middle: 1.5 };

/** Where a sign stands and where it looks, in radians. 0 is along Z. */
interface Spot {
  readonly x: number;
  readonly z: number;
  readonly turn?: number;
}

const RADIUS = 0.3;
/** So far before the ends of the board the last circles have their middle. */
const END = 0.4;
/** About so far they are from each other. */
const APART = 0.95;

/** What nobody can walk through at a sign: circles in a row along its board. One of them is in the middle. */
export function solidSign({ x, z, turn = 0 }: Spot) {
  const last = SIGN.width / 2 - END;
  const count = Math.round(last / APART) * 2 + 1;
  return Array.from({ length: count }, (_, i) => {
    const aside = last * ((i * 2) / (count - 1) - 1);
    return { x: x + aside * Math.cos(turn), z: z - aside * Math.sin(turn), radius: RADIUS };
  });
}
