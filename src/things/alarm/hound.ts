import { smooth } from '../../core/curves.ts';
import type { Model } from '../../shared/model.ts';
import { type Dog, heightOf, SITS_SECONDS } from './dog.ts';
import { HOUSE } from './places.ts';

/** How its legs run and how its tail wags. */
const RUN = { pace: 6.5, angle: 0.75 };
const WAG = { pace: 14, angle: 0.55 };
/** It sits down in so many seconds: its hips go down, its breast up, and its hind legs come to the front. */
const SIT = { seconds: 0.25, down: 0.29, lean: 0.7, hind: 0.62 };
/** While it sits, it looks at the fire, then at you, then at the fire again. In parts of this time. */
const LOOKS_AT_YOU = { from: 0.38, to: 0.68, turning: 0.05 };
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

  /** To which side it turns its head. */
  function lookAround({ x, z, turn, sat }: Dog): number {
    const part = sat / SITS_SECONDS;
    const { from, to, turning } = LOOKS_AT_YOU;
    const atYou = smooth((part - from) / turning) - smooth((part - to) / turning);
    const atFire = Math.atan2(HOUSE.x - x, HOUSE.z - z);
    const goal = atFire * (1 - atYou) - turn;
    return Math.max(-MOST_TURN, Math.min(MOST_TURN, goal));
  }

  return {
    /** `lift` is how high the ground below it is. */
    draw(now: number, state: Dog, lift: number) {
      const { sat, jumped, x, z, turn } = state;
      const high = heightOf(state);
      dog.position.set(x, high + lift, z);
      dog.rotation.y = turn;
      const sits = smooth(sat / SIT.seconds) * smooth((SITS_SECONDS - sat) / SIT.seconds);
      const isRunning = sat === 0 && jumped === 0;
      const swing = isRunning ? Math.sin(x * RUN.pace) * RUN.angle : jumped > 0 ? 0.35 : 0;
      dogBody.position.y = hips - SIT.down * sits;
      dogBody.rotation.x = -SIT.lean * sits - (jumped > 0 ? 0.25 : 0);
      dogLegFL.rotation.x = swing + SIT.lean * sits;
      dogLegFR.rotation.x = -swing + SIT.lean * sits;
      dogLegHL.rotation.x = -swing - SIT.hind * sits;
      dogLegHR.rotation.x = swing - SIT.hind * sits;
      dogHead.rotation.x = SIT.lean * sits;
      dogHead.rotation.y = sits * lookAround(state);
      dogTail.rotation.z =
        Math.sin(now * WAG.pace) * WAG.angle * (isRunning || jumped > 0 ? 1 : 0.5);
      dogEarL.rotation.z = high * EARS;
      dogEarR.rotation.z = -high * EARS;
    },
  };
}
