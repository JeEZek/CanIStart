import type { Mesh } from 'three/webgpu';
import { type Block, buildBlocks } from '../../shared/blocks.ts';
import { DARK_GREY, GREY, LEAVES, ORANGE, RED, WHITE, YELLOW } from '../../shared/colours.ts';
import { LONG, SLICES, TOP } from './layout.ts';

const THICK = 0.1;
const STRIPS = 5;
/** So wide is a slice at a distance of 1 from its tip, with a small gap to the next one. */
const WIDENS = Math.tan(Math.PI / SLICES) * 2 * 0.93;
const CRUST = { deep: 0.28, high: 0.2 };
const CHEESE = LONG - CRUST.deep;

/** Four long boxes through one middle: round enough for a table. */
function disc(radius: number, y: number, high: number, colour: number): Block[] {
  const turn = Math.PI / SLICES;
  const size = [2 * radius * Math.sin(turn), high, 2 * radius * Math.cos(turn)] as const;
  return [0, 1, 2, 3].map((i) => ({ size, at: [0, y, 0], colour, turn: [0, i * turn * 2, 0] }));
}

export const buildTable = (): Mesh =>
  buildBlocks([
    ...disc(2, TOP - 0.12, 0.12, GREY),
    ...[-1, 1].flatMap((x) =>
      [-1, 1].map(
        (z): Block => ({ size: [0.2, TOP - 0.1, 0.2], at: [x, 0, z], colour: DARK_GREY }),
      ),
    ),
  ]);

/** A slice that points along Z. Its tip is at the zero point. */
export function buildSlice(): Mesh {
  const long = CHEESE / STRIPS;
  const strips = Array.from({ length: STRIPS }, (_, i): Block => {
    const end = (i + 0.8) * long;
    return { size: [end * WIDENS, THICK, long], at: [0, 0, (i + 0.5) * long], colour: YELLOW };
  });
  return buildBlocks([
    ...strips,
    { size: [LONG * WIDENS, CRUST.high, CRUST.deep], at: [0, 0, LONG - 0.14], colour: LEAVES },
    { size: [0.24, 0.05, 0.24], at: [-0.16, THICK, 0.95], colour: RED, turn: [0, 0.4, 0] },
    { size: [0.24, 0.05, 0.24], at: [0.24, THICK, 1.38], colour: RED },
  ]);
}

/** Lies over the crust of the slice that he can take. */
export const buildOrangeCrust = (): Mesh =>
  buildBlocks([
    {
      size: [LONG * WIDENS + 0.04, CRUST.high + 0.04, CRUST.deep + 0.04],
      at: [0, -0.02, LONG - 0.14],
      colour: ORANGE,
    },
  ]);

/** One piece of glue: a thread along Z from its zero point, 1 long, 1 wide and 1 high. */
export function buildGlue(): Mesh {
  return buildBlocks([{ size: [1, 1, 1], at: [0, -0.5, 0.5], colour: WHITE }]);
}
