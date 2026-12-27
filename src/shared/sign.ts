/** The board of the robot's sign, and how far up its middle is. */
export const SIGN = { width: 2.7, height: 1.3, middle: 1.5 };
/** By this name `scenes/signs.test.ts` finds every sign in the world and runs at it. */
export const SIGN_NAME = 'sign of the robot';

/** Where a sign stands and where it looks, in radians. 0 is along Z. */
interface Spot {
  readonly x: number;
  readonly z: number;
  readonly turn?: number;
}

/** How large the circles are. At both ends of the row they are smaller, so that one slides off there. */
const RADIUS = { row: 0.3, end: 0.25 };
/** So far before the ends of the board the last ones have their middle. */
const END = 0.4;
/** About so far they are from each other. In wider gaps whoever runs slanting at the sign would be caught. */
const APART = 0.24;

/** What nobody can walk through at a sign: circles in a row along its board. One of them is in the middle. */
export function solidSign({ x, z, turn = 0 }: Spot, width = SIGN.width) {
  const last = width / 2 - END;
  const count = Math.round(last / APART) * 2 + 1;
  return Array.from({ length: count }, (_, i) => {
    // First every second one. They push him out one after the other, and in the order of the row they would
    // also push him along it: nobody could stand there and read.
    const place = (i * 2) % count;
    const aside = last * ((place * 2) / (count - 1) - 1);
    return {
      x: x + aside * Math.cos(turn),
      z: z - aside * Math.sin(turn),
      radius: place === 0 || place === count - 1 ? RADIUS.end : RADIUS.row,
    };
  });
}
