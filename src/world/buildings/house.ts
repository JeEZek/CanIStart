import type { BufferGeometry } from 'three/webgpu';
import { type Block, buildBlocks } from '../../shared/blocks.ts';
import { paint } from './paint.ts';
import { BEAM, DEEP, HIGH, type Part, SUNK, WIDE, WOOD } from './plan.ts';
import { roof } from './roof.ts';
import { shadeWalls, WALL_LINES } from './shade.ts';

const STONE = 0xb9a88c;
const LAMP = 0xff9a2e;
const PLAIN = 0xffffff;
const EIGHTH = Math.PI / 4;
const CORNERS_OF_BOX = 24;

const X = WIDE / 2;
const Z = DEEP / 2;

/** Beams around the front or the back, with the slanting ones that hold it together. */
const frame = (z: number): Part[] => [
  { size: [WIDE + 0.08, 0.12, 0.07], at: [0, HIGH - 0.06, z], colour: BEAM },
  ...[-1, 1].flatMap((side): Part[] => [
    { size: [0.13, HIGH + SUNK, 0.09], at: [side * X, -SUNK, z], colour: BEAM },
    { size: [0.07, 1.5, 0.06], at: [side * 0.98, 0.1, z], colour: BEAM, turn: [0, 0, side * 0.24] },
    { size: [0.07, 0.95, 0.06], at: [side * 0.4, HIGH, z], colour: BEAM, turn: [0, 0, side * 0.5] },
  ]),
];

/** A warm window with a cross and two shutters. `turned` puts it on one of the side walls. */
function pane(x: number, y: number, z: number, turned: boolean): Part[] {
  const place = (aside: number, up: number, out: number): Block['at'] =>
    turned ? [x + Math.sign(x) * out, y + up, z + aside] : [x + aside, y + up, z + out];
  const size = (wide: number, high: number, thick: number): Block['size'] =>
    turned ? [thick, high, wide] : [wide, high, thick];
  const wood = (wide: number, high: number, aside: number, up: number): Part => ({
    size: size(wide, high, 0.07),
    at: place(aside, up, 0.03),
    colour: WOOD,
  });
  return [
    { size: size(0.52, 0.6, 0.05), at: place(0, 0, 0.02), colour: LAMP, paint: 'light' },
    wood(0.64, 0.06, 0, -0.05),
    wood(0.64, 0.06, 0, 0.59),
    wood(0.05, 0.6, 0, 0),
    wood(0.52, 0.04, 0, 0.29),
    ...[-0.4, 0.4].map(
      (aside): Part => ({
        size: size(0.17, 0.62, 0.05),
        at: place(aside, 0, 0.03),
        colour: PLAIN,
        paint: 'door',
      }),
    ),
  ];
}

/** A small house with plaster, beams, a coloured roof and light in its windows. It looks along Z. */
export function buildHouse(): BufferGeometry {
  const slanted = WIDE * Math.SQRT1_2;
  const parts: Part[] = [
    ...WALL_LINES.slice(1).map((top, i): Part => {
      const from = WALL_LINES[i] ?? 0;
      return { size: [WIDE, top - from, DEEP], at: [0, from, 0], colour: PLAIN, paint: 'wall' };
    }),
    {
      size: [slanted, slanted, DEEP - 0.01],
      at: [0, HIGH - slanted / 2, 0],
      colour: PLAIN,
      paint: 'wall',
      turn: [0, 0, EIGHTH],
    },
    { size: [WIDE + 0.16, 0.12 + SUNK, DEEP + 0.16], at: [0, -SUNK, 0], colour: STONE },
    ...frame(Z),
    ...frame(-Z),
    ...pane(0.5, 0.62, Z, false),
    ...pane(X, 0.62, 0, true),
    ...pane(-X, 0.62, 0, true),
    { size: [0.3, 0.3, 0.06], at: [0, 1.9, Z], colour: LAMP, paint: 'light' },
    { size: [0.56, 1.12, 0.06], at: [-0.48, 0.1, Z + 0.02], colour: PLAIN, paint: 'door' },
    { size: [0.08, 1.2, 0.1], at: [-0.8, 0.1, Z + 0.03], colour: WOOD },
    { size: [0.08, 1.2, 0.1], at: [-0.16, 0.1, Z + 0.03], colour: WOOD },
    { size: [0.8, 0.09, 0.14], at: [-0.48, 1.26, Z + 0.03], colour: WOOD },
    { size: [0.8, 0.16, 0.34], at: [-0.48, -0.06, Z + 0.2], colour: STONE },
    ...roof(),
    { size: [0.34, 1.1, 0.34], at: [0.6, 2.1, -0.35], colour: STONE },
    { size: [0.42, 0.09, 0.42], at: [0.6, 3.18, -0.35], colour: BEAM },
  ];
  const { geometry } = buildBlocks(parts);
  return paint(
    shadeWalls(geometry),
    parts.map((part) => [part.paint, CORNERS_OF_BOX] as const),
  );
}
