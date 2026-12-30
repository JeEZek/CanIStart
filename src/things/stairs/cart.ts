import { Vector3 } from 'three/webgpu';
import type { Model } from '../../shared/model.ts';
import type { Stairs } from './logic.ts';
import { heightOf, tipOf } from './roll.ts';
import { spotAt } from './track.ts';

/** The radius of a wheel, as in the model. */
const WHEEL = 0.235;
const WHEELS = ['wheel0', 'wheel1', 'wheel2', 'wheel3'] as const;
/** The more he strains them, the more they tremble. While nobody does, they only shiver from time to time. */
const TREMBLES = { far: 0.05, pace: 45 };
const SHIVERS = { far: 0.02, pace: 38, every: 2.2 };
const UP = new Vector3(0, 1, 0);

function shiverOf({ strain }: Stairs, seconds: number): number {
  const waits = Math.max(0, Math.sin(seconds * SHIVERS.every)) * SHIVERS.far;
  return (
    Math.sin(seconds * TREMBLES.pace) * strain ** 2 * TREMBLES.far +
    Math.sin(seconds * SHIVERS.pace) * Math.max(0, waits - strain)
  );
}

/** The stairs on their wheels. They are stiff, only the whole of them leans. */
export function createCart(model: Model) {
  const { stairs: place, cart } = model.parts(['stairs', 'cart']);
  const wheels = Object.values(model.parts(WHEELS));
  const old = new Vector3();
  const lean = new Vector3();
  return {
    draw(before: Stairs, now: Stairs, share: number, seconds: number) {
      const way = before.roll.way + (now.roll.way - before.roll.way) * share;
      const spot = spotAt(way);
      place.position.set(spot.x, heightOf(now.roll, share - 1), spot.z);
      place.rotation.y = spot.turn;
      lean.copy(before.lean.at).lerp(old.copy(now.lean.at), share).applyAxisAngle(UP, -spot.turn);
      lean.x += tipOf(now.roll, share - 1) - shiverOf(now, seconds);
      cart.rotation.x = lean.z;
      cart.rotation.z = -lean.x;
      // They tip over the wheels on the side to which they lean, and the others lose the ground.
      let lifts = 0;
      for (const { position } of wheels)
        lifts = Math.max(lifts, position.x * lean.x + position.z * lean.z);
      cart.position.y = lifts;
      for (const { position, rotation } of wheels) {
        position.y = WHEEL + lifts - position.x * lean.x - position.z * lean.z;
        rotation.z = -way / WHEEL;
      }
    },
  };
}
