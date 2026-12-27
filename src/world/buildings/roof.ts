import { dice } from '../dice.ts';
import { DEEP, HIGH, type Part, WIDE, WOOD } from './plan.ts';

const EIGHTH = Math.PI / 4;
const X = WIDE / 2;
const ROOF = { rows: 5, boards: 7, thick: 0.05, eaves: 0.3, front: 0.2 };
const SLOPE = X * Math.SQRT2 + ROOF.eaves;
/** The light boards along the front and the back edge, and the round piece on top. */
const VERGE = { thick: 0.05, high: 0.12 };
const RIDGE = 0.13;
/** How bright the boards are, all together. */
const USUAL = 227;

/** Rows of short boards like the scales of a fish. Every board has its own brightness. */
function scales(): Part[] {
  const roll = dice(13);
  const slope = SLOPE;
  const long = slope / ROOF.rows;
  const wide = (DEEP + ROOF.front * 2) / ROOF.boards;
  return [-1, 1].flatMap((side) =>
    Array.from({ length: ROOF.rows * ROOF.boards }, (_, i): Part => {
      const down = (Math.floor(i / ROOF.boards) + 0.5) * long * Math.SQRT1_2;
      const grey = Math.round(255 * (0.78 + roll() * 0.22));
      return {
        size: [long * 1.25, ROOF.thick, wide * 0.96],
        at: [
          side * (down + 0.05),
          HIGH + X - down + 0.03 + roll() * 0.015,
          ((i % ROOF.boards) - (ROOF.boards - 1) / 2) * wide,
        ],
        // A board lies on the next one below.
        turn: [0, 0, -side * (EIGHTH - 0.05)],
        colour: grey * 0x010101,
        paint: 'roof',
      };
    }),
  );
}

/** Light wood closes the roof at its edges and on its top. */
function edges(): Part[] {
  const z = DEEP / 2 + ROOF.front;
  const middle = (SLOPE / 2) * Math.SQRT1_2;
  const verges = [-1, 1].flatMap((side) =>
    [-z, z].map(
      (at): Part => ({
        size: [SLOPE, VERGE.high, VERGE.thick],
        at: [side * middle, HIGH + X - middle - VERGE.high / 2 - 0.02, at],
        turn: [0, 0, -side * EIGHTH],
        colour: WOOD,
      }),
    ),
  );
  // Two beams, one of them on its corner, look like a round one.
  const ridge = [0, EIGHTH].map(
    (turn): Part => ({
      size: [RIDGE, RIDGE, z * 2 + 0.12],
      at: [0, HIGH + X, 0],
      turn: [0, 0, turn],
      colour: WOOD,
    }),
  );
  return [...verges, ...ridge];
}

export const roof = (): Part[] => [...scales(), ...edges()];

/** From far away nobody sees the single boards. */
export function farRoof(): Part[] {
  const middle = (SLOPE / 2) * Math.SQRT1_2;
  const slopes = [-1, 1].map(
    (side): Part => ({
      size: [SLOPE, ROOF.thick * 2, DEEP + ROOF.front * 2],
      at: [side * (middle + 0.05), HIGH + X - middle, 0],
      turn: [0, 0, -side * EIGHTH],
      colour: USUAL * 0x010101,
      paint: 'roof',
    }),
  );
  return [...slopes, ...edges()];
}
