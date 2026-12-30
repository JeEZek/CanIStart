import { Group, Mesh } from 'three/webgpu';
import { closer } from '../../core/curves.ts';
import { STEP_SECONDS } from '../../core/steps.ts';
import { createPlate } from '../../shared/board.ts';
import { leaveEmpty } from '../../shared/letters.ts';
import type { Models } from '../../shared/model.ts';
import { createMatch } from '../../shared/sticks.ts';
import { glue } from '../../shared/wood.ts';
import { lookAt } from './alive.ts';
import type { Extra } from './contract.ts';
import { SHEET } from './texts.ts';

const SIGN = { x: -2.1, y: 1.2, z: 0.6, width: 1.5, height: 0.75 };
const POST = { thick: 0.1, low: -0.1 };
const FOOT = { x: 0.75, z: 1.05 };

/** It hides, but it has to breathe. */
const BREATH = { high: 0.012, wide: 0.02, pace: 1.3 };
/** From here on something under the sheet follows the visitor with its head, never quickly. */
const NOTICES = 8;
const HEAD = { turns: 0.3, nods: 0.03, pace: 0.8, slow: 0.35 };
/** The end of the tail swings, each joint a little later than the one before. */
const TAIL = { swings: 0.13, pace: 1.7, later: 0.8 };
/** It drums with its claws and then waits. */
const DRUMS = { every: 4.2, long: 1.3, pace: 14, later: 0.9, high: 0.3 };

/** Where the robot swears that it was not him. It is so thin that nobody misses its shadow. */
function buildSign(): Mesh {
  const { x, y, z, width, height } = SIGN;
  const plate = createPlate(width, height, SHEET);
  const post = createMatch(y + height / 2 - POST.low, POST.thick);
  const sign = new Mesh(
    glue([
      plate.geometry.translate(x, y, z + POST.thick),
      ...post.map((part) => leaveEmpty(part.translate(x, POST.low, z))),
    ]),
    plate.material,
  );
  sign.receiveShadow = true;
  return sign;
}

/** Something huge that was not here before. The robot has nothing to do with it. */
export function createSheet({ sheet: model }: Models): Extra {
  const { sheet, head, tail1, tail2, tail3, toe0, toe1, toe2 } = model.parts([
    ...(['sheet', 'head', 'tail1', 'tail2', 'tail3'] as const),
    ...(['toe0', 'toe1', 'toe2'] as const),
  ]);
  const tail = [tail1, tail2, tail3];
  const toes = [toe0, toe1, toe2];
  let steps = 0;
  return {
    view: new Group().add(model.view, buildSign()),
    obstacles: [
      { x: SIGN.x, z: SIGN.z, radius: 0.2 },
      { x: -0.35, z: 0, radius: 0.95 },
      { x: 0.55, z: 0, radius: 0.95 },
      { x: FOOT.x, z: FOOT.z, radius: 0.45, top: 0.35 },
      { x: 1.7, z: 0.3, radius: 0.35, top: 0.55 },
      { x: 2.4, z: 0.3, radius: 0.35, top: 0.85 },
    ],
    step(visitor) {
      steps++;
      const isNear = Math.hypot(visitor.x, visitor.z) < NOTICES;
      const goal = isNear ? lookAt(visitor, HEAD.turns) : 0;
      const { y } = head.rotation;
      head.rotation.y = y + (closer(y, goal) - y) * HEAD.slow;
    },
    draw(share) {
      const now = (steps + share) * STEP_SECONDS;
      const breath = Math.sin(now * BREATH.pace);
      sheet.scale.set(1 + breath * BREATH.wide, 1 + breath * BREATH.high, 1 + breath * BREATH.wide);
      head.rotation.x = Math.sin(now * HEAD.pace) * HEAD.nods;
      tail.forEach((joint, i) => {
        joint.rotation.y = Math.sin(now * TAIL.pace - i * TAIL.later) * TAIL.swings * i;
      });
      const drums = now % DRUMS.every;
      toes.forEach((toe, i) => {
        const beat = Math.sin(drums * DRUMS.pace - i * DRUMS.later);
        toe.rotation.x = drums < DRUMS.long ? -Math.max(0, beat) * DRUMS.high : 0;
      });
    },
  };
}
