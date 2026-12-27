import { Group } from 'three/webgpu';
import { arc } from '../../core/curves.ts';
import { STEP_SECONDS } from '../../core/steps.ts';
import { type Block, buildBlocks } from '../../shared/blocks.ts';
import { createPlate, nail } from '../../shared/board.ts';
import { DARK_GREY, LIGHT_GREY, RED, YELLOW } from '../../shared/colours.ts';
import { FALL_SECONDS } from '../fall.ts';
import type { Extra } from './contract.ts';
import { BRICK } from './texts.ts';

/** The posts stand so far to the sides, to the front and to the back. */
const SIDE = 1.15;
const DEEP = 1;
const POST = 0.8;
/** The rope hangs down so far in the middle. */
const SAG = 0.14;
const ROPE = 0.07;
/** The sign stands behind the rope. */
const SIGN = -1.31;
/** So close his body touches the rope or the sign. Whoever comes to the brick crosses this border first. */
const TOUCHES = 0.45;
const FALL_STEPS = Math.ceil(FALL_SECONDS / STEP_SECONDS);
/** The brick needs two small hops, one to the side and one back. */
const HOPS = { steps: 36, high: 0.3, aside: 0.4, tilt: 0.35 };

const post = (x: number, z: number): Block[] => [
  { size: [0.34, 0.06, 0.34], at: [x, 0, z], colour: DARK_GREY },
  { size: [0.09, POST + 0.1, 0.09], at: [x, -0.1, z], colour: DARK_GREY },
  { size: [0.16, 0.16, 0.16], at: [x, POST, z], colour: YELLOW },
];

/** Half of a rope between two posts. It hangs lowest in the middle. */
const rope = (half: number) => ({
  long: Math.hypot(half, SAG) + ROPE / 2,
  y: POST - SAG / 2 - ROPE / 2,
  slope: Math.atan2(SAG, half),
});

const wide = rope(SIDE);
const deep = rope(DEEP);
const SIDES = [-1, 1];

const ropes = SIDES.flatMap((a) =>
  SIDES.flatMap((b): Block[] => [
    {
      size: [wide.long, ROPE, ROPE],
      at: [(a * SIDE) / 2, wide.y, b * DEEP],
      colour: RED,
      turn: [0, 0, a * wide.slope],
    },
    {
      size: [ROPE, ROPE, deep.long],
      at: [b * SIDE, deep.y, (a * DEEP) / 2],
      colour: RED,
      turn: [-a * deep.slope, 0, 0],
    },
  ]),
);

const isTouching = (x: number, z: number) =>
  Math.abs(x) < SIDE + TOUCHES && z < DEEP + TOUCHES && z > SIGN - TOUCHES;

/**
 * One old brick that everybody is afraid of, and they are right: who touches it fells the whole forest.
 * It is the only red one in the world.
 */
export function createBrick(): Extra {
  const plate = createPlate(2.7, 0.8, BRICK);
  plate.position.set(0, 1.6, SIGN + 0.06);
  const brick = buildBlocks([
    { size: [0.95, 0.3, 0.48], at: [0, -0.02, 0], colour: RED, turn: [0, 0.18, 0] },
  ]);
  const fence = buildBlocks([
    ...SIDES.flatMap((x) => SIDES.flatMap((z) => post(x * SIDE, z * DEEP))),
    ...ropes,
    { size: [2.8, 0.9, 0.06], at: [0, 1.15, SIGN], colour: LIGHT_GREY },
    { size: [0.12, 1.3, 0.08], at: [-1, -0.1, SIGN - 0.01], colour: DARK_GREY },
    { size: [0.12, 1.3, 0.08], at: [1, -0.1, SIGN - 0.01], colour: DARK_GREY },
  ]);
  /** Steps since the last touch. */
  let since = FALL_STEPS;
  let wasTouching = false;
  let wasRising = false;
  return {
    view: new Group().add(brick, nail(plate, fence)),
    // The rope holds nobody back. Only the posts, the sign and the brick itself do.
    obstacles: [
      ...SIDES.flatMap((x) => SIDES.map((z) => ({ x: x * SIDE, z: z * DEEP, radius: 0.12 }))),
      ...[-1, -0.5, 0, 0.5, 1].map((x) => ({ x, z: SIGN, radius: 0.12 })),
      ...[-0.3, 0, 0.3].map((x) => ({ x, z: 0, radius: 0.22 })),
    ],
    get fellsForest() {
      return since < FALL_STEPS;
    },
    step({ x, z, rise }) {
      const isNow = isTouching(x, z);
      const isRising = rise > 0;
      const isAsked = isNow && (!wasTouching || (isRising && !wasRising));
      since = isAsked && since >= FALL_STEPS ? 0 : since + 1;
      wasTouching = isNow;
      wasRising = isRising;
    },
    draw(share) {
      const part = Math.min(1, (since + share) / HOPS.steps);
      brick.position.x = arc(part) * HOPS.aside;
      brick.position.y = arc((part * 2) % 1) * HOPS.high;
      brick.rotation.z = Math.sin(part * Math.PI * 2) * HOPS.tilt;
    },
  };
}
