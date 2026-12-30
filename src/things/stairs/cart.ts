import { Vector3 } from 'three/webgpu';
import type { Model } from '../../shared/model.ts';
import type { Stairs } from './logic.ts';
import { heightOf, tipOf } from './roll.ts';
import { spotAt } from './track.ts';

/** The radius of a wheel, as in the model. */
const WHEEL = 0.235;
const WHEELS = ['wheel0', 'wheel1', 'wheel2', 'wheel3'] as const;
const UP = new Vector3(0, 1, 0);

/** The stairs on their wheels. They are heavy and stiff, only the whole of them leans. */
export function createCart(model: Model) {
  const { stairs: place, cart } = model.parts(['stairs', 'cart']);
  const wheels = Object.values(model.parts(WHEELS));
  const lean = new Vector3();
  return {
    draw(before: Stairs, now: Stairs, share: number) {
      const way = before.roll.way + (now.roll.way - before.roll.way) * share;
      const spot = spotAt(way);
      place.position.set(spot.x, heightOf(now.roll, share - 1), spot.z);
      place.rotation.y = spot.turn;
      const [from, to] = [before.lean.at, now.lean.at];
      lean.set(from.x + (to.x - from.x) * share, 0, from.z + (to.z - from.z) * share);
      lean.applyAxisAngle(UP, -spot.turn);
      lean.x += tipOf(now.roll, share - 1);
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
