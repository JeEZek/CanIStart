import type { Walker } from '../../core/walk.ts';
import { knotOf, TIED } from './loop.ts';
import { pushOf, type Spot, seenFrom, standAt } from './road.ts';

/** The car and how somebody has pulled it until now. */
interface Pulled {
  readonly way: number;
  readonly isHeld: boolean;
  /** To where it came from. */
  readonly isBack: boolean;
}

/** How hard he pulls now, from 0 to 1. */
interface Pull {
  readonly hard: number;
  readonly isBack: boolean;
}

/** The car would rather roll ahead. It only rolls back for somebody who is so many meters farther back than its bumper. */
const BACK = { from: 1, until: 0 };
/** Even with all its weight the car does not get any farther away from him, because then the rope is at its end. */
const REACHES = 2.9;
/** Whoever runs against the car while he holds the rope is at least so fast. */
const AGAINST = 0.3;

const farFrom = (way: number, him: Spot): number => {
  const { at } = knotOf({ way, y: 0 });
  return Math.hypot(him.x - at.x, him.z - at.z);
};

/** Does the rope hold the car back, so that it does not roll to this place? */
export const isHeldBack = (car: Pulled, him: Spot, way = car.way): boolean =>
  car.isHeld && farFrom(way, him) >= Math.max(REACHES, farFrom(car.way, him));

/** How he runs by himself, seen from the car. The rope also draws him back to the bumper, but that is not his own effort. */
function effortOf({ way }: Pulled, him: Walker): Walker {
  const { at } = knotOf({ way, y: 0 });
  const far = farFrom(way, him) || 1;
  const x = (him.x - at.x) / far;
  const z = (him.z - at.z) / far;
  const drawn = Math.min(0, him.speedX * x + him.speedZ * z);
  return {
    ...him,
    ...seenFrom(standAt(way), him),
    speedX: him.speedX - x * drawn,
    speedZ: him.speedZ - z * drawn,
  };
}

/**
 * Only the part of his pull along the road counts, so this says to which side it goes. It is generous: to the left,
 * to the camera and away from it all mean ahead. If the car itself is in his way, he takes it along to where he runs.
 * `stretch` says how tight the rope is.
 */
export function pullOf(car: Pulled, him: Walker, stretch: number): Pull {
  if (!car.isHeld) return { hard: 0, isBack: false };
  const back = seenFrom(standAt(car.way), him).x - TIED.x;
  if (isHeldBack(car, him)) return { hard: stretch, isBack: back > 0 };
  const effort = effortOf(car, him);
  const push = pushOf(effort);
  if (Math.abs(push.x) + Math.abs(push.z) > AGAINST) return { hard: 1, isBack: effort.speedX > 0 };
  return { hard: stretch, isBack: back > (car.isBack ? BACK.until : BACK.from) };
}
