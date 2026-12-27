import { type BufferGeometry, SphereGeometry } from 'three/webgpu';
import { carve, glue, POLISHED } from '../../shared/wood.ts';
import { DARK_WOOD, HONEY, turnWood } from './fingers.ts';

/** Half of the palm: at the fingers, at the wrist, and to the front. */
export const PALM = { half: 0.63, narrow: 0.24, deep: 0.17, high: 0.9 };
const ROWS = 14;
const SIDES = 28;
/** Up to here the palm gets wider, above it gets round. Both are parts of its height. */
const WIDEST = 0.62;
/** Below 1 a circle becomes a rounded box. */
const SQUARE = 0.72;

/** The turned foot: height and radius. */
const FOOT = [
  [-0.1, 0.27],
  [0.02, 0.3],
  [0.07, 0.3],
  [0.11, 0.245],
  [0.3, 0.225],
  [0.5, 0.235],
  [0.53, 0.27],
  [0.58, 0.28],
  [0.63, 0.25],
  [0.65, 0.1],
] as const;
const BALL = { radius: 0.2, high: 0.7 };
/** The thick muscle below the thumb. */
const THUMB = { radius: 0.17, x: -0.42, y: 0.28, z: 0.05, turn: 0.45 };

/** How wide the palm is at a height between 0 and 1, and how much is left of it where it gets round. */
function outline(high: number) {
  const { half, narrow } = PALM;
  const grown = Math.sin((Math.min(1, high / WIDEST) * Math.PI) / 2);
  const top = Math.max(0, (high - WIDEST) / (1 - WIDEST));
  const bottom = Math.max(0, 1 - high / 0.1);
  const left = Math.sqrt((1 - top ** 2.6) * (1 - bottom ** 2 * 0.75));
  return { wide: (narrow + (half - narrow) * grown) * left, left };
}

const squared = (part: number) => Math.sign(part) * Math.abs(part) ** SQUARE;

/** A flat shield with round edges, broad where the fingers are. Its lower end is the zero point. */
export function createPalm(): BufferGeometry {
  // More rows where it gets round.
  const heights = Array.from(
    { length: ROWS + 1 },
    (_, i) => (1 - Math.cos((i / ROWS) * Math.PI)) / 2,
  );
  const shape = turnWood(
    heights.map((high) => [high, 1] as const),
    SIDES,
  );
  const place = shape.getAttribute('position');
  for (let i = 0; i < place.count; i++) {
    const { wide, left } = outline(place.getY(i));
    place.setXYZ(
      i,
      squared(place.getX(i)) * wide,
      place.getY(i) * PALM.high,
      squared(place.getZ(i)) * PALM.deep * left ** 0.7,
    );
  }
  shape.computeVertexNormals();
  const { radius, x, y, z, turn } = THUMB;
  const muscle = carve(new SphereGeometry(radius, 14, 9), HONEY, POLISHED)
    .scale(0.95, 1.35, 0.72)
    .rotateZ(turn)
    .translate(x, y, z);
  // The seam of the lathe lies at the back.
  return glue([carve(shape.rotateY(Math.PI), HONEY, POLISHED), muscle]);
}

/** What the palm stands on: a turned foot with a dark ball in it. */
export const createFoot = (): BufferGeometry[] => [
  carve(turnWood(FOOT, 18), HONEY, POLISHED),
  carve(new SphereGeometry(BALL.radius, 16, 8), DARK_WOOD, POLISHED).translate(0, BALL.high, 0),
];
