import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { Mesh } from 'three/webgpu';
import { type Block, buildBlocks } from '../../shared/blocks.ts';
import { RED } from '../../shared/colours.ts';
import { FLOOR, HALF, POSTS, PROP_OUT, WALL_THICK, WALL_TOP } from '../map.ts';
import { DARK_WOOD, WOOD } from './colours.ts';

const WIDE = HALF * 2;
const HIGH = WALL_TOP - FLOOR;
/** Between the boards and the cloth, so that they do not flicker. */
const GAP = 0.15;
const PROP_HIGH = 13;
const BEHIND = -HALF - WALL_THICK;

/** Raw boards behind the painted cloth of the back wall. */
const boards: Block = {
  size: [WIDE + 1, HIGH, WALL_THICK - GAP],
  at: [0, FLOOR, BEHIND + (WALL_THICK - GAP) / 2],
  colour: WOOD,
};

/** What holds a wall from outside. */
const frame: readonly Block[] = [
  ...[0.6, 7.5, 14.5].map(
    (y): Block => ({
      size: [WIDE + 1, 0.5, 0.2],
      at: [0, FLOOR + y, BEHIND - 0.1],
      colour: DARK_WOOD,
    }),
  ),
  ...POSTS.flatMap((x): Block[] => [
    { size: [0.5, HIGH, 0.3], at: [x, FLOOR, BEHIND - 0.15], colour: DARK_WOOD },
    {
      size: [0.35, 0.35, PROP_OUT],
      at: [x, FLOOR, BEHIND - PROP_OUT / 2],
      colour: DARK_WOOD,
    },
    {
      size: [0.35, Math.hypot(PROP_OUT, PROP_HIGH), 0.35],
      at: [x, FLOOR + PROP_HIGH / 2 - Math.hypot(PROP_OUT, PROP_HIGH) / 2, BEHIND - PROP_OUT / 2],
      colour: DARK_WOOD,
      turn: [Math.atan2(PROP_OUT, PROP_HIGH), 0, 0],
    },
  ]),
];

/** The batten from which the sky hangs, with its clamps. */
const crown: readonly Block[] = [
  { size: [WIDE + 1.6, 0.8, 0.9], at: [0, WALL_TOP - 0.3, -HALF - 0.1], colour: WOOD },
  ...Array.from(
    { length: 12 },
    (_, i): Block => ({
      size: [0.7, 1.5, 1.2],
      at: [-44 + i * 8, WALL_TOP - 0.7, -HALF - 0.1],
      colour: RED,
    }),
  ),
];

const quarter = Math.PI / 2;

/** One wall for every turn: 0 is the one at the back. All of them are one mesh without a shadow. */
function build(blocks: readonly Block[], turns: readonly number[]): Mesh {
  const wall = buildBlocks(blocks);
  const walls = turns.map((turn) => wall.geometry.clone().rotateY(turn));
  // From inside it must look like a real sky, and a real sky has no shadow.
  return new Mesh(mergeGeometries(walls), wall.material);
}

interface Wood {
  /** Apart from the others, because it can stand between the camera and somebody outside. */
  readonly back: Mesh;
  readonly sides: Mesh;
}

/** The truth behind the sky: raw boards, posts and props. */
export function createWood(): Wood {
  const wall = [boards, ...frame, ...crown];
  return { back: build(wall, [0]), sides: build(wall, [quarter, -quarter]) };
}
