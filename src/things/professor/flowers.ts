import { Vector3 } from 'three/webgpu';
import { arc, smooth } from '../../core/curves.ts';
import type { Model } from '../../shared/model.ts';
import type { Fan } from './people.ts';
import { beside, PEDESTAL_HIGH, TURN } from './places.ts';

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
/** Those in the grass lie higher, so that one sees them between the blades. */
const IN_THE_GRASS = 0.24;
const FLIES = { waits: 0.13, seconds: 0.6, high: 1.5 };
/** They jump when the cardboard hits the ground. */
const JUMP = { steps: 20, high: 0.35 };
const X = new Vector3(1, 0, 0);
const Y = new Vector3(0, 1, 0);

/** Three bunches in the hands of the people and three in the grass. In the end all of them belong to the real one. */
export function createFlowers(model: Model, fans: readonly Fan[]) {
  const views = Object.values(model.parts(LAID.map((_, i) => `flower${i}`)));
  const bunches = views.map((view, i) => {
    const fan = fans[i];
    // In the file everybody looks to the camera and holds his flowers.
    const home = view.position.clone();
    if (fan) home.sub(fan.body.position).sub(fan.waist.position);
    return { view, home, fan, goal: LAID[i] ?? { x: 0, z: 0, turn: 0 }, side: i % 2 ? 0.5 : -0.4 };
  });
  const at = new Vector3();

  return {
    /** `landed`: since the cardboard has hit the ground, in steps. `cheer`: since the repair, in seconds. */
    draw(landed: number, cheer: number, now: number) {
      const jump = JUMP.high * arc(Math.min(1, landed / JUMP.steps));
      bunches.forEach(({ view, home, fan, goal, side }, i) => {
        const part = Math.min(1, Math.max(0, (cheer - i * FLIES.waits) / FLIES.seconds));
        const way = smooth(part);
        at.copy(home);
        if (fan) {
          at.applyAxisAngle(X, fan.waist.rotation.x).add(fan.waist.position);
          at.applyAxisAngle(Y, fan.body.rotation.y).add(fan.body.position);
        } else at.setY(IN_THE_GRASS + jump);
        const turn = fan ? fan.body.rotation.y : side;
        const tilt = fan ? fan.waist.rotation.x + 0.2 : LIES.tilt + jump;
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
