import { Group, type Mesh } from 'three/webgpu';
import { type Block, buildBlocks } from '../../shared/blocks.ts';
import { DARK_GREY, LIGHT_GREY, ORANGE } from '../../shared/colours.ts';
import { WHEEL } from './logic.ts';

const WIDE = 0.34;
const OUT = 0.68;

/** A bar through the middle of the wheel. Its two ends are two flat sides of the wheel. */
interface Bar {
  readonly angle: number;
  readonly side: number;
}

function evenSides(bars: number): Bar[] {
  const side = 2 * WHEEL * Math.tan(Math.PI / bars / 2);
  return Array.from({ length: bars }, (_, i) => ({ angle: (i * Math.PI) / bars, side }));
}

/** From square to round, one shape for every time the corners are ground off. */
const SHAPES = [2, 4, 8, 12].map(evenSides);

function buildPair(bars: readonly Bar[], isRound: boolean): Mesh {
  const colour = isRound ? DARK_GREY : ORANGE;
  const blocks = [-OUT, OUT].flatMap((z): Block[] => [
    ...bars.map(
      ({ angle, side }): Block => ({
        size: [WHEEL * 2, side, WIDE],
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
