import { Group } from 'three/webgpu';
import { arc } from '../../core/curves.ts';
import { STEP_SECONDS } from '../../core/steps.ts';
import { createPlate } from '../../shared/board.ts';
import { layRod, mount } from '../../shared/cut.ts';
import type { Models } from '../../shared/model.ts';
import { SAWN } from '../../shared/wood.ts';
import { FALL_SECONDS } from '../fall.ts';
import type { Extra } from './contract.ts';
import { BRICK } from './texts.ts';

/** The posts of the rope stand so far to the sides, to the front and to the back. */
const SIDE = 1.15;
const DEEP = 1;
/** The sign stands behind the rope. */
const SIGN = -1.31;
const CARRIER = { aside: 1, high: 2.2, wide: [0.055, 0.048], colour: 0xe9c190 } as const;
/** So close his body touches the rope or the sign. Whoever comes to the brick crosses this border first. */
const TOUCHES = 0.45;
const FALL_STEPS = Math.ceil(FALL_SECONDS / STEP_SECONDS);
/** The brick needs two small hops, one to the side and one back. */
const HOPS = { steps: 36, high: 0.3, aside: 0.4, tilt: 0.35 };

const SIDES = [-1, 1];

const isTouching = (x: number, z: number) =>
  Math.abs(x) < SIDE + TOUCHES && z < DEEP + TOUCHES && z > SIGN - TOUCHES;

/**
 * One old brick that everybody is afraid of, and they are right: who touches it fells the whole forest.
 * It is the only red one in the world.
 */
export function createBrick({ brick: model }: Models): Extra {
  const plate = createPlate(2.7, 0.8, BRICK);
  plate.position.set(0, 1.6, SIGN + 0.075);
  const carriers = SIDES.map((side) => {
    const x = side * CARRIER.aside;
    return layRod([x, -0.1, SIGN], [x, CARRIER.high, SIGN], CARRIER.wide, CARRIER.colour, SAWN);
  });
  const sign = mount(plate, carriers);
  // A thin board inside of it, a part of the model, throws its shadow.
  sign.castShadow = false;
  const { brick } = model.parts(['brick']);
  /** Steps since the last touch. */
  let since = FALL_STEPS;
  let wasTouching = false;
  let wasRising = false;
  return {
    view: new Group().add(model.view, sign),
    // The rope holds nobody back. Only the posts, the sign and the brick itself do.
    obstacles: [
      ...SIDES.flatMap((x) =>
        SIDES.map((z) => ({ x: x * SIDE, z: z * DEEP, radius: 0.12, top: 0.95 })),
      ),
      ...[-1, -0.5, 0, 0.5, 1].map((x) => ({ x, z: SIGN, radius: 0.12 })),
      ...[-0.3, 0, 0.3].map((x) => ({ x, z: 0, radius: 0.22, top: 0.29, isFlat: true })),
    ],
    get fellsForest() {
      return since < FALL_STEPS;
    },
    step({ x, z, rise }) {
      const isNow = isTouching(x, z);
      const isRising = rise > 0;
      const isAsked = isNow && (!wasTouching || (isRising && !wasRising));
      since = isAsked && since >= FALL_STEPS ? 0 : since + 1;
      wasTouching = isNow;
      wasRising = isRising;
    },
    draw(share) {
      const part = Math.min(1, (since + share) / HOPS.steps);
      brick.position.x = arc(part) * HOPS.aside;
      brick.position.y = arc((part * 2) % 1) * HOPS.high;
      brick.rotation.z = Math.sin(part * Math.PI * 2) * HOPS.tilt;
    },
  };
}
