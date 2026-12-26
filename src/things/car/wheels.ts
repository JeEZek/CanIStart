import { Group, type Mesh } from 'three/webgpu';
import { type Block, buildBlocks } from '../../shared/blocks.ts';
import { DARK_GREY, LIGHT_GREY, ORANGE } from '../../shared/colours.ts';
import { WHEEL } from './logic.ts';

const WIDE = 0.34;
const OUT = 0.68;

/** A bar through the middle of the wheel. Its two ends are two flat sides of the wheel. */
interface Bar {
  readonly angle: number;
  readonly reach: number;
  readonly side: number;
}

/** A square whose corners are cut off. `cut` is how far the cut is from the middle. */
function cutSquare(cut: number): Bar[] {
  const rest = cut * Math.SQRT2 - WHEEL;
  const corner = (WHEEL - rest) * Math.SQRT2;
  return [0, 1, 2, 3].map((i) => ({
    angle: (i * Math.PI) / 4,
    reach: i % 2 ? cut : WHEEL,
    side: i % 2 ? corner : rest * 2,
  }));
}

function evenSides(bars: number): Bar[] {
  const side = 2 * WHEEL * Math.tan(Math.PI / bars / 2);
  return Array.from({ length: bars }, (_, i) => ({
    angle: (i * Math.PI) / bars,
    reach: WHEEL,
    side,
  }));
}

/** From square to round, one shape for every time the corners are ground off. */
const SHAPES: readonly (readonly Bar[])[] = [
  [{ angle: 0, reach: WHEEL, side: WHEEL * 2 }],
  cutSquare(WHEEL * 1.24),
  cutSquare(WHEEL * 1.12),
  evenSides(4),
  evenSides(6),
  evenSides(8),
  evenSides(12),
];

function buildPair(bars: readonly Bar[], isRound: boolean): Mesh {
  const colour = isRound ? DARK_GREY : ORANGE;
  const blocks = [-OUT, OUT].flatMap((z): Block[] => [
    ...bars.map(
      ({ angle, reach, side }): Block => ({
        size: [reach * 2, side, WIDE],
        at: [0, -side / 2, z],
        colour,
        turn: [0, 0, angle],
      }),
    ),
    { size: [0.26, 0.26, WIDE + 0.06], at: [0, -0.13, z], colour: LIGHT_GREY },
  ]);
  return buildBlocks(blocks);
}

interface Axles {
  readonly views: readonly Group[];
  show(grinds: number, quarters: number): void;
}

/** Two axles with two wheels each. */
export function createAxles(): Axles {
  const pairs = SHAPES.map((bars, i) => buildPair(bars, i === SHAPES.length - 1));
  const views = [-0.78, 0.78].map((x) => {
    const axle = new Group();
    axle.position.set(x, WHEEL, 0);
    axle.add(...pairs.map((pair) => pair.clone()));
    return axle;
  });
  return {
    views,
    show(grinds, quarters) {
      for (const axle of views) {
        axle.rotation.z = (-quarters * Math.PI) / 2;
        axle.children.forEach((pair, i) => {
          pair.visible = i === grinds;
        });
      }
    },
  };
}
