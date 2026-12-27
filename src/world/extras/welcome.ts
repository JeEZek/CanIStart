import { Color, Euler, Group, Matrix4, Quaternion, TorusGeometry, Vector3 } from 'three/webgpu';
import { STEP_SECONDS } from '../../core/steps.ts';
import { layRod } from '../../shared/cut.ts';
import { repeat } from '../../shared/many.ts';
import type { Models } from '../../shared/model.ts';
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
/** On the left and on the right pole, how they lean and how long their strings are. */
const BALLOONS = [
  { colour: 0xf2ae22, lean: 0.62, near: 0.1, size: 0.96 },
  { colour: 0xd9331f, lean: 0.02, near: 0.02, size: 1.16 },
  { colour: 0x2f7fb0, lean: -0.6, near: 0.22, size: 0.92 },
].flatMap((balloon) => [-1, 1].map((side) => ({ ...balloon, side })));
/** They swing in the wind: how far and how fast, and each of them a little later than the one before. */
const SWING = { angle: 0.07, pace: 1.7, later: 1.9 };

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
export function createWelcome({ welcome }: Models): Extra {
  const banner = createBanner(BANNER, WELCOME, [-1, 1].flatMap(buildPole));
  banner.view.position.set(0, LOWER + BANNER.height / 2, FRONT);
  const balloons = repeat(welcome.mesh('balloon'), BALLOONS.length);
  // Their shadows fall so far away that nobody knows whose they are.
  balloons.castShadow = false;
  BALLOONS.forEach(({ colour }, i) => {
    balloons.setColorAt(i, new Color(colour));
  });
  const place = new Matrix4();
  const at = new Vector3();
  const lean = new Euler();
  const turn = new Quaternion();
  const size = new Vector3();
  let steps = 0;
  return {
    view: new Group().add(banner.view, balloons),
    obstacles: [-POLE.aside, POLE.aside].map((x) => ({ x, z: 0, radius: 0.18 })),
    step() {
      steps++;
    },
    draw(share) {
      const now = (steps + share) * STEP_SECONDS;
      banner.draw(now);
      BALLOONS.forEach((balloon, i) => {
        const swing = now * SWING.pace + i * SWING.later;
        lean.set(
          balloon.near + Math.sin(swing * 0.8) * SWING.angle,
          0,
          balloon.lean + Math.sin(swing) * SWING.angle,
        );
        at.set(balloon.side * POLE.aside, POLE.high - 0.06, 0);
        place.compose(at, turn.setFromEuler(lean), size.setScalar(balloon.size));
        balloons.setMatrixAt(i, place);
      });
      balloons.instanceMatrix.needsUpdate = true;
    },
  };
}
