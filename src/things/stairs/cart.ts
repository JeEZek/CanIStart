import type { Model } from '../../shared/model.ts';
import { heightOf, type Stairs } from './logic.ts';
import { spotAt } from './track.ts';

/** The radius of a wheel, as in the model. */
const WHEEL = 0.235;
const WHEELS = ['wheel0', 'wheel1', 'wheel2', 'wheel3'] as const;

/** They shiver from time to time while nobody has touched them, and shake when he is wedged. */
function shiverOf({ way, wedged }: Stairs, now: number): number {
  if (wedged > 0) return Math.sin(now * 45) * 0.06;
  return way === 0 ? Math.max(0, Math.sin(now * 2.2)) * Math.sin(now * 38) * 0.025 : 0;
}

/** The stairs on their wheels. */
export function createCart(model: Model) {
  const { stairs: place, cart } = model.parts(['stairs', 'cart']);
  const wheels = Object.values(model.parts(WHEELS));
  return {
    draw(stairs: Stairs, now: number, share: number) {
      const way = stairs.way - stairs.moved * (1 - share);
      const spot = spotAt(way);
      place.position.set(spot.x, heightOf(stairs, share - 1), spot.z);
      place.rotation.y = spot.turn;
      cart.rotation.z = stairs.lean + shiverOf(stairs, now);
      for (const wheel of wheels) wheel.rotation.z = -way / WHEEL;
    },
  };
}
