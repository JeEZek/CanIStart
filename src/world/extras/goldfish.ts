import { type BufferGeometry, ExtrudeGeometry, Group, Mesh, Shape } from 'three/webgpu';
import { STEP_SECONDS } from '../../core/steps.ts';
import { buildBlocks } from '../../shared/blocks.ts';
import { createPlate } from '../../shared/board.ts';
import { createBubble } from '../../shared/bubble.ts';
import { INK, ORANGE, WATER } from '../../shared/colours.ts';
import { leaveEmpty } from '../../shared/letters.ts';
import { carve, glue, NO_WOOD, POLISHED } from '../../shared/wood.ts';
import type { Extra } from './contract.ts';
import { GOLDFISH, GOLDFISH_PLATE } from './texts.ts';

const HEARS = 4;
const SWIMS_AT = 1.45;
const OAK = 0xb47c48;
const BRASS = 0xd09a34;
const CHAMFER = 0.014;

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
export function createGoldfish(): Extra {
  const view = new Group();
  const fish = buildBlocks([
    { size: [0.42, 0.26, 0.16], at: [0, -0.13, 0], colour: ORANGE },
    { size: [0.2, 0.2, 0.08], at: [-0.28, -0.1, 0], colour: ORANGE, turn: [0, 0, Math.PI / 4] },
    { size: [0.06, 0.06, 0.18], at: [0.12, -0.01, 0], colour: INK },
  ]);
  const bubble = createBubble(GOLDFISH);
  bubble.view.position.set(0, 2, 0);
  view.add(
    buildStand(),
    fish,
    bubble.view,
    buildBlocks([
      // The glass is open at the front, so that everybody sees the fish.
      { size: [1, 0.8, 0.06], at: [0, 1.02, -0.32], colour: WATER },
      { size: [1, 0.12, 0.6], at: [0, 1.02, 0], colour: WATER },
    ]),
  );
  let steps = 0;
  return {
    view,
    obstacles: [{ x: 0, z: 0, radius: 0.75 }],
    step({ x, z }) {
      steps++;
      bubble.step(Math.hypot(x, z) < HEARS);
    },
    draw(share) {
      const now = (steps + share) * STEP_SECONDS;
      fish.position.set(Math.sin(now * 1.3) * 0.2, SWIMS_AT + Math.sin(now * 2.1) * 0.05, 0);
      fish.rotation.y = Math.cos(now * 1.3) > 0 ? 0 : Math.PI;
      bubble.draw();
    },
  };
}
