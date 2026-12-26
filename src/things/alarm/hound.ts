import type { Model } from '../../shared/model.ts';
import { type Dog, heightOf } from './dog.ts';

/** How its legs run and how its tail wags. */
const RUN = { pace: 6.5, angle: 0.75 };
const WAG = { pace: 14, angle: 0.55 };
const EARS = 0.9;

/** The worried Dalmatian of the firemen. */
export function createHound(model: Model) {
  const parts = model.parts([
    ...(['dog', 'dogBody', 'dogTail', 'dogEarL', 'dogEarR'] as const),
    ...(['dogLegFL', 'dogLegFR', 'dogLegHL', 'dogLegHR'] as const),
  ]);
  const { dog, dogBody, dogTail, dogEarL, dogEarR } = parts;
  const { dogLegFL, dogLegFR, dogLegHL, dogLegHR } = parts;
  return {
    draw(now: number, state: Dog) {
      const { jumped, x, z, turn } = state;
      const high = heightOf(state);
      dog.position.set(x, high, z);
      dog.rotation.y = turn;
      const isRunning = jumped === 0;
      const swing = isRunning ? Math.sin(x * RUN.pace) * RUN.angle : 0.35;
      dogBody.rotation.x = isRunning ? 0 : -0.25;
      dogLegFL.rotation.x = swing;
      dogLegFR.rotation.x = -swing;
      dogLegHL.rotation.x = -swing;
      dogLegHR.rotation.x = swing;
      dogTail.rotation.z = Math.sin(now * WAG.pace) * WAG.angle;
      dogEarL.rotation.z = high * EARS;
      dogEarR.rotation.z = -high * EARS;
    },
  };
}
