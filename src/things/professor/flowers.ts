import { Vector3 } from 'three/webgpu';
import { arc, smooth } from '../../core/curves.ts';
import type { Model } from '../../shared/model.ts';
import { markAt, placeOf } from './lying.ts';
import type { Fan } from './people.ts';
import { beside, PEDESTAL_HIGH, type Spot, TURN } from './places.ts';
import { SLAM } from './wayDown.ts';

/** In the end they lie at his feet, along the pedestal, and show their blossoms to everybody. */
const LAID = [
  { across: -1.42, turn: -0.3 },
  { across: 0.62, turn: 0.1 },
  { across: 1.5, turn: 0.7 },
  { across: -1, turn: -0.2 },
  { across: -0.58, turn: 0.15 },
  { across: 1.05, turn: 0.3 },
].map(({ across, turn }) => ({ ...beside(across, 0.02), turn: TURN + turn }));
const LIES = { high: 0.14, tilt: 1.25 };
/** Those on the ground lie a little higher, so that one sees them. */
const ON_THE_GROUND = 0.24;
const FLIES = { waits: 0.13, seconds: 0.6, high: 1.5 };
/** The board blows them away before it hits the ground, to both sides of its middle. In steps. */
const BLOWN = { before: 14, steps: 34, high: 0.9, middle: 0.18, aside: 1.9 };
const X = new Vector3(1, 0, 0);
const Y = new Vector3(0, 1, 0);

/** Where one of them lands beside the board. */
function besideIt(home: Vector3): Spot {
  const { across, up } = markAt(home);
  const side = Math.sign(across - BLOWN.middle);
  return placeOf({ across: BLOWN.middle + side * BLOWN.aside, up });
}

/** Three bunches in the hands of the people and three on the ground. In the end all of them belong to the real one. */
export function createFlowers(model: Model, fans: readonly Fan[]) {
  const views = Object.values(model.parts(LAID.map((_, i) => `flower${i}`)));
  const bunches = views.map((view, i) => {
    const fan = fans[i];
    // In the file everybody looks to the camera and holds his flowers.
    const home = view.position.clone();
    if (fan) home.sub(fan.body.position).sub(fan.waist.position);
    const goal = LAID[i] ?? { x: 0, z: 0, turn: 0 };
    return { view, home, fan, goal, aside: besideIt(home), side: i % 2 ? 0.5 : -0.4 };
  });
  const at = new Vector3();

  return {
    /** `fallen`: for how many steps the board has been falling. `cheer`: since the repair, in seconds. */
    draw(fallen: number, cheer: number, now: number) {
      const blown = Math.min(1, Math.max(0, (fallen - SLAM + BLOWN.before) / BLOWN.steps));
      bunches.forEach(({ view, home, fan, goal, aside, side }, i) => {
        const part = Math.min(1, Math.max(0, (cheer - i * FLIES.waits) / FLIES.seconds));
        const way = smooth(part);
        at.copy(home);
        if (fan) {
          at.applyAxisAngle(X, fan.waist.rotation.x).add(fan.waist.position);
          at.applyAxisAngle(Y, fan.body.rotation.y).add(fan.body.position);
        } else {
          at.set(aside.x, home.y, aside.z).lerp(home, (1 - blown) ** 2);
          at.y = ON_THE_GROUND + BLOWN.high * arc(blown);
        }
        const turn = fan ? fan.body.rotation.y : side;
        const tilt = fan ? fan.waist.rotation.x + 0.2 : LIES.tilt + blown * Math.PI * 2;
        view.position.set(
          at.x + (goal.x - at.x) * way,
          at.y + (PEDESTAL_HIGH + LIES.high - at.y) * way + FLIES.high * arc(part),
          at.z + (goal.z - at.z) * way,
        );
        view.rotation.set(
          tilt + (LIES.tilt + Math.PI * 2 - tilt) * way,
          turn + (goal.turn - turn) * way,
          Math.sin(now * 3 + i) * 0.05 * (1 - way),
          'YXZ',
        );
      });
    },
  };
}
