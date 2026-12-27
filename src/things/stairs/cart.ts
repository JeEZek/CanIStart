import { Quaternion, Vector3 } from 'three/webgpu';
import type { Model } from '../../shared/model.ts';
import type { Stairs } from './logic.ts';
import { heightOf } from './roll.ts';
import { RAIL, spotAt } from './track.ts';

/** The radius of a wheel, as in the model. */
const WHEEL = 0.235;
const WHEELS = ['wheel0', 'wheel1', 'wheel2', 'wheel3'] as const;
const UP = new Vector3(0, 1, 0);

/** They shiver from time to time while nobody has touched them. */
const shiverOf = ({ roll }: Stairs, now: number): number =>
  roll.way === 0 ? Math.max(0, Math.sin(now * 2.2)) * Math.sin(now * 38) * 0.025 : 0;

/** The stairs on their wheels. Their rails are of rubber, so they reach to the hands of the visitor. */
export function createCart(model: Model) {
  const { stairs: place, cart, railL, railR } = model.parts(['stairs', 'cart', 'railL', 'railR']);
  const wheels = Object.values(model.parts(WHEELS));
  const rails = [railL, railR];
  const end = new Vector3();
  const old = new Vector3();
  const upright = new Quaternion();
  return {
    draw(before: Stairs, now: Stairs, share: number, seconds: number) {
      const way = before.roll.way + (now.roll.way - before.roll.way) * share;
      const spot = spotAt(way);
      place.position.set(spot.x, heightOf(now.roll, share - 1), spot.z);
      place.rotation.y = spot.turn;
      cart.rotation.z = now.lean + shiverOf(now, seconds);
      upright.copy(cart.quaternion).invert();
      rails.forEach((rail, i) => {
        const from = before.rails[i]?.at;
        const to = now.rails[i]?.at;
        if (!from || !to) return;
        end.copy(from).lerp(old.copy(to), share).sub(place.position);
        end.applyAxisAngle(UP, -spot.turn).applyQuaternion(upright);
        rail.position.set(end.x + (i ? -1 : 1) * RAIL.aside, end.y - RAIL.high, end.z - RAIL.out);
      });
      for (const wheel of wheels) wheel.rotation.z = -way / WHEEL;
    },
  };
}
