import type { Model } from '../../shared/model.ts';
import { type Dog, heightOf } from './dog.ts';

/** How its legs run and how its tail wags. */
const RUN = { pace: 6.5, angle: 0.75 };
const WAG = { pace: 14, angle: 0.55 };
/** When it sits, its hips are down, its breast is up, and its hind legs come to the front. */
const SIT = { down: 0.29, lean: 0.7, hind: 0.62 };
const MOST_TURN = 1.75;
const EARS = 0.9;

/** The worried Dalmatian of the firemen. */
export function createHound(model: Model) {
  const parts = model.parts([
    ...(['dog', 'dogBody', 'dogHead', 'dogTail', 'dogEarL', 'dogEarR'] as const),
    ...(['dogLegFL', 'dogLegFR', 'dogLegHL', 'dogLegHR'] as const),
  ]);
  const { dog, dogBody, dogHead, dogTail, dogEarL, dogEarR } = parts;
  const { dogLegFL, dogLegFR, dogLegHL, dogLegHR } = parts;
  const hips = dogBody.position.y;
  return {
    /** `lift` is how high the ground below it is. */
    draw(now: number, state: Dog, lift: number) {
      const { sat, jumped, x, y, z, turn, gaze, way, low } = state;
      const high = heightOf(state);
      dog.position.set(x, y + high + lift, z);
      dog.rotation.y = turn;
      const isRunning = sat === 0 && jumped === 0;
      const swing = isRunning ? Math.sin(way * RUN.pace) * RUN.angle : jumped > 0 ? 0.35 : 0;
      dogBody.position.y = hips - SIT.down * low;
      dogBody.rotation.x = -SIT.lean * low - (jumped > 0 ? 0.25 : 0);
      dogLegFL.rotation.x = swing + SIT.lean * low;
      dogLegFR.rotation.x = -swing + SIT.lean * low;
      dogLegHL.rotation.x = -swing - SIT.hind * low;
      dogLegHR.rotation.x = swing - SIT.hind * low;
      const looks = Math.atan2(Math.sin(gaze - turn), Math.cos(gaze - turn));
      dogHead.rotation.x = SIT.lean * low;
      dogHead.rotation.y = low * Math.max(-MOST_TURN, Math.min(MOST_TURN, looks));
      dogTail.rotation.z =
        Math.sin(now * WAG.pace) * WAG.angle * (isRunning || jumped > 0 ? 1 : 0.5);
      dogEarL.rotation.z = high * EARS;
      dogEarR.rotation.z = -high * EARS;
    },
  };
}
