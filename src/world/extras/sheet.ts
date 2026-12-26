import { Group, Mesh } from 'three/webgpu';
import { createPlate } from '../../shared/board.ts';
import { leaveEmpty } from '../../shared/letters.ts';
import type { Models } from '../../shared/model.ts';
import { createMatch } from '../../shared/sticks.ts';
import { glue } from '../../shared/wood.ts';
import type { Extra } from './contract.ts';
import { SHEET } from './texts.ts';

const SIGN = { x: -2.1, y: 1.2, z: 0.6, width: 1.5, height: 0.75 };
const POST = { thick: 0.1, low: -0.1 };
const FOOT = { x: 0.75, z: 1.05 };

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
  return {
    view: new Group().add(model.view, buildSign()),
    obstacles: [
      { x: SIGN.x, z: SIGN.z, radius: 0.2 },
      { x: -0.35, z: 0, radius: 0.95 },
      { x: 0.55, z: 0, radius: 0.95 },
      { x: FOOT.x, z: FOOT.z, radius: 0.45 },
      { x: 1.7, z: 0.3, radius: 0.35 },
      { x: 2.4, z: 0.3, radius: 0.35 },
    ],
  };
}
