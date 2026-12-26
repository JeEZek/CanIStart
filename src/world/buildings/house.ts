import type { Mesh } from 'three/webgpu';
import { type Block, buildBlocks } from '../../shared/blocks.ts';
import { dice } from '../dice.ts';

const WIDE = 2.4;
const DEEP = 2;
const HIGH = 1.65;
/** The house stands a little in the ground, because the ground is not flat. */
const SUNK = 0.3;
const WALL = 0xf0e0be;
const ROOF_BOARD = 0xb5432e;
const DOOR = 0x2f7f80;
const BEAM = 0x7a5233;
const WOOD = 0xf3e7cd;
const STONE = 0xb9a88c;
const LAMP = 0xff9a2e;
const EIGHTH = Math.PI / 4;

const X = WIDE / 2;
const Z = DEEP / 2;

const ROOF = { rows: 5, boards: 7, thick: 0.05, eaves: 0.3, front: 0.2 };

/** Rows of short boards like the scales of a fish. */
function roof(): Block[] {
  const roll = dice(13);
  const slope = X * Math.SQRT2 + ROOF.eaves;
  const long = slope / ROOF.rows;
  const wide = (DEEP + ROOF.front * 2) / ROOF.boards;
  return [-1, 1].flatMap((side) =>
    Array.from({ length: ROOF.rows * ROOF.boards }, (_, i): Block => {
      const down = (Math.floor(i / ROOF.boards) + 0.5) * long * Math.SQRT1_2;
      return {
        size: [long * 1.25, ROOF.thick, wide * 0.96],
        at: [
          side * (down + 0.05),
          HIGH + X - down + 0.03 + roll() * 0.015,
          ((i % ROOF.boards) - (ROOF.boards - 1) / 2) * wide,
        ],
        // A board lies on the next one below.
        turn: [0, 0, -side * (EIGHTH - 0.05)],
        colour: ROOF_BOARD,
      };
    }),
  );
}

/** Beams around the front or the back, with the slanting ones that hold it together. */
const frame = (z: number): Block[] => [
  { size: [WIDE + 0.08, 0.12, 0.07], at: [0, HIGH - 0.06, z], colour: BEAM },
  ...[-1, 1].flatMap((side): Block[] => [
    { size: [0.13, HIGH + SUNK, 0.09], at: [side * X, -SUNK, z], colour: BEAM },
    { size: [0.07, 1.5, 0.06], at: [side * 0.98, 0.1, z], colour: BEAM, turn: [0, 0, side * 0.24] },
    { size: [0.07, 0.95, 0.06], at: [side * 0.4, HIGH, z], colour: BEAM, turn: [0, 0, side * 0.5] },
  ]),
];

/** A warm window with a cross and two shutters. `turned` puts it on one of the side walls. */
function pane(x: number, y: number, z: number, turned: boolean): Block[] {
  const place = (aside: number, up: number, out: number): Block['at'] =>
    turned ? [x + Math.sign(x) * out, y + up, z + aside] : [x + aside, y + up, z + out];
  const size = (wide: number, high: number, thick: number): Block['size'] =>
    turned ? [thick, high, wide] : [wide, high, thick];
  const wood = (wide: number, high: number, aside: number, up: number): Block => ({
    size: size(wide, high, 0.07),
    at: place(aside, up, 0.03),
    colour: WOOD,
  });
  return [
    { size: size(0.52, 0.6, 0.05), at: place(0, 0, 0.02), colour: LAMP },
    wood(0.64, 0.06, 0, -0.05),
    wood(0.64, 0.06, 0, 0.59),
    wood(0.05, 0.6, 0, 0),
    wood(0.52, 0.04, 0, 0.29),
    ...[-0.4, 0.4].map(
      (aside): Block => ({
        size: size(0.17, 0.62, 0.05),
        at: place(aside, 0, 0.03),
        colour: DOOR,
      }),
    ),
  ];
}

/** A small house with plaster, beams, a coloured roof and warm windows. It looks along Z. */
export function createHouse(): Mesh {
  const slanted = WIDE * Math.SQRT1_2;
  return buildBlocks([
    { size: [WIDE, HIGH + SUNK, DEEP], at: [0, -SUNK, 0], colour: WALL },
    {
      size: [slanted, slanted, DEEP - 0.01],
      at: [0, HIGH - slanted / 2, 0],
      colour: WALL,
      turn: [0, 0, EIGHTH],
    },
    { size: [WIDE + 0.16, 0.12 + SUNK, DEEP + 0.16], at: [0, -SUNK, 0], colour: STONE },
    ...frame(Z),
    ...frame(-Z),
    ...pane(0.5, 0.62, Z, false),
    ...pane(X, 0.62, 0, true),
    ...pane(-X, 0.62, 0, true),
    { size: [0.3, 0.3, 0.06], at: [0, 1.9, Z], colour: LAMP },
    { size: [0.56, 1.12, 0.06], at: [-0.48, 0.1, Z + 0.02], colour: DOOR },
    { size: [0.08, 1.2, 0.1], at: [-0.8, 0.1, Z + 0.03], colour: WOOD },
    { size: [0.08, 1.2, 0.1], at: [-0.16, 0.1, Z + 0.03], colour: WOOD },
    { size: [0.8, 0.09, 0.14], at: [-0.48, 1.26, Z + 0.03], colour: WOOD },
    { size: [0.8, 0.16, 0.34], at: [-0.48, -0.06, Z + 0.2], colour: STONE },
    ...roof(),
    { size: [0.34, 1.1, 0.34], at: [0.6, 2.1, -0.35], colour: STONE },
    { size: [0.42, 0.09, 0.42], at: [0.6, 3.18, -0.35], colour: BEAM },
  ]);
}
