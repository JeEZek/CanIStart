import { STEP_SECONDS } from '../../core/steps.ts';
import { RUN_SPEED, type Walker } from '../../core/walk.ts';
import { lookTo, moveHim } from './body.ts';
import { floorAt } from './floor.ts';
import { OBSTACLES } from './obstacles.ts';
import { type Beside, besideAt, keepAway, LONG, type Point, placeAt, WIDE } from './track.ts';

/** So much faster he gets in every step. So near to his place he already turns to the stairs. */
const HURRIES = 0.65;
const ARRIVES = 0.5;
/** He goes around the lower end of the stairs, so far away from their middle and from the wall. */
const CORNER = { aside: WIDE / 2 + 0.45, out: LONG + 0.5 };
/** Whoever stands at the wall first comes out from there. */
const AT_WALL = 0.3;
const NEARLY = 0.15;
/** So much room his body needs beside the house, the sign and the picnic. */
const BODY = 0.25;
/** The ground is not quite flat. In one step he only gets a part of the way down to where the stairs stand. */
const COMES_DOWN = { part: 0.15, most: 0.1 };

/** Where he has to run first to get to a place beside the stairs, so that he runs neither through them nor through the house. */
function detour(from: Beside, to: Beside): Beside | null {
  const side = Math.sign(to.aside);
  const isOnThem = Math.abs(from.aside) < WIDE / 2 && from.out > 0 && from.out < LONG;
  if (isOnThem) return { aside: from.aside, out: CORNER.out };
  const isBeside = Math.abs(from.aside) > CORNER.aside - NEARLY;
  if (from.out < AT_WALL - NEARLY) {
    // Between the platform and the wall there is only a way to the side.
    const aside = isBeside ? from.aside : (Math.sign(from.aside) || side) * CORNER.aside;
    return { aside, out: isBeside ? AT_WALL : from.out };
  }
  if (from.aside * side > 0 && isBeside) return null;
  const isOnOtherSide = from.aside * side < -WIDE / 2 && from.out < CORNER.out - NEARLY;
  return { aside: (isOnOtherSide ? -side : side) * CORNER.aside, out: CORNER.out };
}

export const comeDown = ({ y }: Walker): number =>
  y - Math.min(COMES_DOWN.most, y * COMES_DOWN.part);

/**
 * One step closer to a place beside the stairs, where he looks at them. If he stands on them, he first runs down the
 * steps. `way` is how far they have rolled.
 */
export function come(him: Walker, way: number, place: Beside, look: number) {
  const now = besideAt(way, him);
  const first = detour(now, place);
  const to = first ?? place;
  const far = Math.hypot(to.aside - now.aside, to.out - now.out);
  const pace = Math.min(RUN_SPEED, Math.hypot(him.speedX, him.speedZ) + HURRIES);
  const part = Math.min(1, (pace * STEP_SECONDS) / (far || 1));
  const wanted = placeAt(way, {
    aside: now.aside + (to.aside - now.aside) * part,
    out: now.out + (to.out - now.out) * part,
  });
  const at = OBSTACLES.reduce<Point>(
    (point, circle) => keepAway(point, circle, circle.radius + BODY),
    wanted,
  );
  const ahead = Math.atan2(at.x - him.x, at.z - him.z);
  const turn = lookTo(him.turn, !first && far < ARRIVES ? look : ahead);
  const high = Math.max(comeDown(him), floorAt(way, at));
  return { him: moveHim(him, at, high, turn), isThere: !first && part === 1 };
}
