import { dice } from '../dice.ts';
import { DEEP, HIGH, type Part, WIDE } from './plan.ts';

const EIGHTH = Math.PI / 4;
const X = WIDE / 2;
const ROOF = { rows: 5, boards: 7, thick: 0.05, eaves: 0.3, front: 0.2 };

/** Rows of short boards like the scales of a fish. Every board has its own brightness. */
export function roof(): Part[] {
  const roll = dice(13);
  const slope = X * Math.SQRT2 + ROOF.eaves;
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
