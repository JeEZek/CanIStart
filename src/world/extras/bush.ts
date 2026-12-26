import { Group } from 'three/webgpu';
import { type Block, buildBlocks } from '../../shared/blocks.ts';
import { createPlate } from '../../shared/board.ts';
import { FIR, INK, LIGHT_GREY, PAPER, RED, YELLOW } from '../../shared/colours.ts';
import type { Extra } from './contract.ts';
import { BUSH } from './texts.ts';

const TAG = { x: 0.95, y: 0.6, z: 1.05, width: 1.8, height: 0.86, tilt: 0.08 };
const LEAFY: readonly Block[] = [
  { size: [2.05, 1, 1.3], at: [-0.1, -0.1, 0], colour: FIR },
  { size: [1.8, 0.8, 1.6], at: [-0.1, 0, 0], colour: FIR },
  { size: [2.7, 0.7, 1], at: [-0.1, 0.05, 0], colour: FIR },
  { size: [1.9, 0.8, 1.2], at: [-0.15, 0.7, 0], colour: FIR },
  { size: [1.3, 0.7, 1.4], at: [-0.15, 0.6, 0], colour: FIR },
  { size: [1.2, 0.5, 0.9], at: [-0.1, 1.3, 0], colour: FIR },
];
const STARS = [
  [-1.24, 0.5, 0.52],
  [-0.88, 0.3, 0.82],
  [-0.55, 0.62, 0.82],
  [-0.92, 0.98, 0.62],
  [-0.1, 0.62, 0.82],
  [-0.6, 1.15, 0.72],
  [-0.15, 0.98, 0.72],
  [0.3, 1.16, 0.72],
  [0.65, 0.95, 0.62],
  [0.62, 1.35, 0.62],
  [-0.85, 1.38, 0.62],
  [-0.45, 1.58, 0.47],
  [0.2, 1.62, 0.47],
  [1.08, 0.66, 0.52],
] as const;

/** Two squares on top of each other look like a star. */
const star = ([x, y, z]: (typeof STARS)[number]): Block[] =>
  [0.2, 0.2 + Math.PI / 4].map((turn) => ({
    size: [0.15, 0.15, 0.06],
    at: [x, y - 0.075, z],
    colour: YELLOW,
    turn: [0, 0, turn],
  }));

/** A part of the tag, `right` of its middle, turned together with it. */
const onTag = (right: number, size: number, z: number, colour: number): Block => ({
  size: [size, size, 0.04],
  at: [
    TAG.x + right * Math.cos(TAG.tilt),
    TAG.y + right * Math.sin(TAG.tilt) - size / 2,
    TAG.z + z,
  ],
  colour,
  turn: [0, 0, TAG.tilt + Math.PI / 4],
});

/** The same bush as before, but now it glitters and has a price tag. */
export function createBush(): Extra {
  const view = new Group();
  const tag = createPlate(TAG.width, TAG.height, BUSH);
  tag.position.set(TAG.x, TAG.y, TAG.z + 0.05);
  tag.rotation.z = TAG.tilt;
  const edge = -TAG.width / 2;
  view.add(
    tag,
    buildBlocks([
      ...LEAFY,
      ...STARS.flatMap(star),
      {
        size: [TAG.width + 0.06, TAG.height + 0.06, 0.04],
        at: [TAG.x, TAG.y - TAG.height / 2 - 0.03, TAG.z],
        colour: LIGHT_GREY,
        turn: [0, 0, TAG.tilt],
      },
      onTag(edge, TAG.height * Math.SQRT1_2, 0.01, PAPER),
      onTag(edge - 0.18, 0.12, 0.03, INK),
      { size: [0.05, 0.75, 0.05], at: [-0.2, 0.48, TAG.z], colour: RED, turn: [0, 0, -0.15] },
    ]),
  );
  return {
    view,
    obstacles: [
      { x: -0.75, z: 0, radius: 0.75 },
      { x: 0, z: 0, radius: 0.8 },
      { x: 0.7, z: 0, radius: 0.7 },
      { x: 0.2, z: TAG.z, radius: 0.25 },
      { x: 0.8, z: TAG.z, radius: 0.35 },
      { x: 1.5, z: TAG.z, radius: 0.35 },
    ],
  };
}
