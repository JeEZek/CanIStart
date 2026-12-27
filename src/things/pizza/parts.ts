import { Group, type Mesh } from 'three/webgpu';
import { type Block, buildBlocks } from '../../shared/blocks.ts';
import { createPlate } from '../../shared/board.ts';
import {
  BLUE,
  DARK_GREY,
  GREY,
  INK,
  LEAVES,
  LIGHT_GREY,
  ORANGE,
  RED,
  SKIN,
  WHITE,
  YELLOW,
} from '../../shared/colours.ts';
import { LONG, SLICES, TOP } from './layout.ts';
import { LABEL } from './texts.ts';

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

/** The bottle stands on its zero point. */
export function buildBottle(): Group {
  const bottle = new Group();
  const label = createPlate(0.92, 0.42, [LABEL], WHITE);
  label.position.set(0, 0.62, 0.47);
  bottle.add(
    buildBlocks([
      { size: [0.86, 1.2, 0.86], at: [0, 0, 0], colour: WHITE },
      { size: [1, 0.56, 0.9], at: [0, 0.34, 0], colour: BLUE },
      { size: [0.6, 0.16, 0.6], at: [0, 1.2, 0], colour: LIGHT_GREY },
      { size: [0.4, 0.2, 0.4], at: [0, 1.36, 0], colour: BLUE },
      { size: [0.18, 0.32, 0.18], at: [0, 1.56, 0], colour: BLUE },
    ]),
    label,
  );
  return bottle;
}

/** A guest with his arms stretched out along Z. He stands on his zero point. */
export const buildGuest = (): Mesh =>
  buildBlocks([
    { size: [0.14, 0.34, 0.16], at: [-0.11, 0, 0], colour: DARK_GREY },
    { size: [0.14, 0.34, 0.16], at: [0.11, 0, 0], colour: DARK_GREY },
    { size: [0.42, 0.42, 0.26], at: [0, 0.32, 0], colour: WHITE },
    { size: [0.1, 0.1, 0.5], at: [-0.25, 0.58, 0.22], colour: WHITE },
    { size: [0.1, 0.1, 0.5], at: [0.25, 0.58, 0.22], colour: WHITE },
    { size: [0.12, 0.12, 0.12], at: [-0.25, 0.57, 0.5], colour: SKIN },
    { size: [0.12, 0.12, 0.12], at: [0.25, 0.57, 0.5], colour: SKIN },
    { size: [0.36, 0.32, 0.34], at: [0, 0.76, 0], colour: SKIN },
    { size: [0.4, 0.12, 0.38], at: [0, 1.04, -0.02], colour: DARK_GREY },
    { size: [0.06, 0.08, 0.02], at: [-0.09, 0.9, 0.17], colour: INK },
    { size: [0.06, 0.08, 0.02], at: [0.09, 0.9, 0.17], colour: INK },
  ]);

/** One piece of glue: a thread along Z from its zero point, 1 long, 1 wide and 1 high. */
export function buildGlue(): Mesh {
  return buildBlocks([{ size: [1, 1, 1], at: [0, -0.5, 0.5], colour: WHITE }]);
}
