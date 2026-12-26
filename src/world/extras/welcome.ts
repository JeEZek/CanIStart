import { Group, TorusGeometry } from 'three/webgpu';
import { STEP_SECONDS } from '../../core/steps.ts';
import { type Block, buildBlocks } from '../../shared/blocks.ts';
import { BLUE, DARK_GREY, RED, YELLOW } from '../../shared/colours.ts';
import { layRod } from '../../shared/cut.ts';
import { carve, NO_WOOD, SAWN } from '../../shared/wood.ts';
import { createBanner } from './banner.ts';
import type { Extra } from './contract.ts';
import { WELCOME } from './texts.ts';

const POLE = { aside: 2.5, high: 3.5, wide: [0.1, 0.075], colour: 0xd9a26c } as const;
/** The lower edge of the banner. Somebody who jumps does not hit it. */
const LOWER = 2.2;
const BANNER = { width: 4.55, height: 1.1 };
/** So far in front of the poles the cloth hangs. */
const FRONT = 0.09;
const ROPE = { wide: [0.017, 0.017], colour: 0xb08a55 } as const;
const RING = { radius: 0.045, thick: 0.014, colour: 0xc8902e };
const BALLOONS = [
  { right: -0.36, up: 0.2, colour: YELLOW },
  { right: 0, up: 0.5, colour: RED },
  { right: 0.36, up: 0.12, colour: BLUE },
];

/** Three balloons on strings at the top of one pole. */
const balloons = (pole: number): Block[] =>
  BALLOONS.flatMap(({ right, up, colour }): Block[] => {
    const x = pole + right;
    const y = LOWER + BANNER.height + up;
    return [
      { size: [0.32, 0.4, 0.32], at: [x, y, 0.12], colour },
      { size: [0.24, 0.5, 0.24], at: [x, y - 0.05, 0.12], colour },
      {
        size: [0.03, Math.hypot(right, up), 0.03],
        at: [pole + right / 2, y - up / 2 - Math.hypot(right, up) / 2, 0.1],
        colour: DARK_GREY,
        turn: [0, 0, -Math.atan2(right, up)],
      },
    ];
  });

/** A pole and what ties the cloth to it, seen from the middle of the banner. */
function buildPole(side: number) {
  const { aside, high, wide, colour } = POLE;
  const x = side * aside;
  const middle = LOWER + BANNER.height / 2;
  const pole = layRod([x, -0.1 - middle, -FRONT], [x, high - middle, -FRONT], wide, colour, SAWN);
  const ties = [1, -1].flatMap((up) => {
    const corner = [
      side * (BANNER.width / 2 - 0.05),
      up * (BANNER.height / 2 - 0.05),
      0.02,
    ] as const;
    const ring = new TorusGeometry(RING.radius, RING.thick, 3, 9);
    const loop = new TorusGeometry(wide[1] + 0.02, ROPE.wide[0], 3, 9).rotateX(Math.PI / 2);
    const knot = [x, corner[1] + up * 0.03, -FRONT] as const;
    return [
      carve(ring, RING.colour, NO_WOOD).translate(...corner),
      carve(loop, ROPE.colour, NO_WOOD).translate(...knot),
      layRod(corner, [x, knot[1], 0], ROPE.wide, ROPE.colour, NO_WOOD, 5),
    ];
  });
  return [pole, ...ties];
}

/** A warm welcome in which nobody has filled in the name. The visitor runs through below it. */
export function createWelcome(): Extra {
  const banner = createBanner(BANNER, WELCOME, [-1, 1].flatMap(buildPole));
  banner.view.position.set(0, LOWER + BANNER.height / 2, FRONT);
  let steps = 0;
  return {
    view: new Group().add(
      banner.view,
      buildBlocks([...balloons(-POLE.aside), ...balloons(POLE.aside)]),
    ),
    obstacles: [-POLE.aside, POLE.aside].map((x) => ({ x, z: 0, radius: 0.18 })),
    step() {
      steps++;
    },
    draw(share) {
      banner.draw((steps + share) * STEP_SECONDS);
    },
  };
}
