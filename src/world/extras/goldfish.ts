import { type BufferGeometry, ExtrudeGeometry, Group, Mesh, Shape } from 'three/webgpu';
import { closer } from '../../core/curves.ts';
import { STEP_SECONDS } from '../../core/steps.ts';
import { createPlate } from '../../shared/board.ts';
import { createBubble } from '../../shared/bubble.ts';
import { leaveEmpty } from '../../shared/letters.ts';
import type { Models } from '../../shared/model.ts';
import { carve, glue, NO_WOOD, POLISHED } from '../../shared/wood.ts';
import { shortTurn } from './alive.ts';
import { glaze } from './bowl.ts';
import type { Extra } from './contract.ts';
import { GOLDFISH, GOLDFISH_PLATE } from './texts.ts';

const HEARS = 4;
const OAK = 0xb47c48;
const BRASS = 0xd09a34;
const CHAMFER = 0.014;

/** She swims in circles, so far from the middle and so fast. */
const CIRCLE = { radius: 0.09, pace: 0.9 };
/** For a guest she comes to the glass and looks at him with one eye. */
const GREETS = { near: 0.07, aside: 0.6 };
const FLOATS = { high: 0.03, leans: 0.08, pace: 2.1 };
const TAIL = { angle: 0.35, pace: 7, hasty: 13 };
const FINS = { open: 0.15, angle: 0.4, pace: 5 };
const MOUTH = { opens: 0.4, pace: 9 };
const WEED = { bends: 0.12, pace: 1.1 };

/** A board that lies flat, its middle is in the middle of its lower side. The fibres run along its width. */
function saw(width: number, high: number, deep: number, y: number): BufferGeometry {
  const [w, d] = [width / 2 - CHAMFER, deep / 2 - CHAMFER];
  const outline = new Shape().moveTo(-d, -w).lineTo(d, -w).lineTo(d, w).lineTo(-d, w);
  const board = new ExtrudeGeometry(outline, {
    depth: high - CHAMFER * 2,
    bevelThickness: CHAMFER,
    bevelSize: CHAMFER,
    bevelSegments: 1,
  });
  return leaveEmpty(
    carve(board, OAK, POLISHED)
      .rotateZ(Math.PI / 2)
      .rotateX(-Math.PI / 2)
      .translate(0, y + CHAMFER, 0),
  );
}

/** The outline of a sheet around its middle. */
const sheetOf = (width: number, height: number): Shape =>
  new Shape()
    .moveTo(-width / 2, -height / 2)
    .lineTo(width / 2, -height / 2)
    .lineTo(width / 2, height / 2)
    .lineTo(-width / 2, height / 2);

/** The stand of the bowl, with a brass plate as if it were a prize. */
function buildStand(): Mesh {
  const plate = createPlate(1.02, 0.46, GOLDFISH_PLATE, BRASS);
  const frame = leaveEmpty(
    carve(
      new ExtrudeGeometry(sheetOf(1.1, 0.54), {
        depth: 0.02,
        bevelSize: 0.01,
        bevelThickness: 0.01,
        bevelSegments: 1,
      }),
      BRASS,
      NO_WOOD,
    ),
  );
  const stand = new Mesh(
    glue([
      plate.geometry.translate(0, 0.51, 0.452),
      frame.translate(0, 0.51, 0.41),
      saw(1.38, 0.2, 1, -0.06),
      saw(1.22, 0.78, 0.84, 0.13),
      saw(1.38, 0.12, 1, 0.9),
    ]),
    plate.material,
  );
  stand.castShadow = stand.receiveShadow = true;
  return stand;
}

/** A goldfish in a glass. You are best friends, but she gets to know you again every time you come. */
export function createGoldfish({ goldfish: model }: Models): Extra {
  const { fish, tail, mouth, finL, finR, weed0, weed1, weed2 } = model.parts([
    ...(['fish', 'tail', 'mouth', 'finL', 'finR'] as const),
    ...(['weed0', 'weed1', 'weed2'] as const),
  ]);
  const weeds = [weed0, weed1, weed2];
  glaze(model.view);
  const middle = fish.position.y;
  const bubble = createBubble(GOLDFISH);
  bubble.view.position.set(0, 2, 0);
  let steps = 0;
  /** How far she has swum in her circle, and how much she cares about a guest, from 0 to 1. */
  let way = 0;
  let cares = 0;
  return {
    view: new Group().add(buildStand(), model.view, bubble.view),
    obstacles: [{ x: 0, z: 0, radius: 0.75 }],
    step(visitor) {
      steps++;
      const isNear = Math.hypot(visitor.x, visitor.z) < HEARS;
      cares = closer(cares, Number(isNear));
      way += STEP_SECONDS * CIRCLE.pace * (1 - cares);
      const guest = Math.atan2(visitor.x, visitor.z);
      const goal = isNear ? guest + GREETS.aside : way + Math.PI / 2;
      fish.rotation.y += closer(0, shortTurn(goal - fish.rotation.y));
      const [to, far] = isNear ? [guest, GREETS.near] : [way, CIRCLE.radius];
      fish.position.x = closer(fish.position.x, Math.sin(to) * far);
      fish.position.z = closer(fish.position.z, Math.cos(to) * far);
      bubble.step(isNear);
    },
    draw(share) {
      const now = (steps + share) * STEP_SECONDS;
      fish.position.y = middle + Math.sin(now * FLOATS.pace) * FLOATS.high;
      fish.rotation.z = Math.sin(now * FLOATS.pace * 0.6) * FLOATS.leans;
      tail.rotation.y =
        Math.sin(now * TAIL.pace) * TAIL.angle * (1 - cares) +
        Math.sin(now * TAIL.hasty) * TAIL.angle * cares;
      const flap = FINS.open + Math.sin(now * FINS.pace) * FINS.angle;
      finL.rotation.y = -flap;
      finR.rotation.y = flap;
      mouth.scale.setScalar(1 + Math.max(0, Math.sin(now * MOUTH.pace)) * MOUTH.opens * cares);
      weeds.forEach((weed, i) => {
        weed.rotation.z = Math.sin(now * WEED.pace + i * 2) * WEED.bends;
      });
      bubble.draw();
    },
  };
}
