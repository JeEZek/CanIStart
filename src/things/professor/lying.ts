import { smooth } from '../../core/curves.ts';
import { FACE, inside, type Mark } from './outline.ts';
import { beside, FRONT, type Spot, seenFromHim } from './places.ts';
import { SLOPE, topAt } from './wayDown.ts';

/** Up to this height one steps onto the board from the ground, and so far before its edge it already rises, so that nobody jerks. */
const STEPS = { high: 0.45, wide: 0.24 };
/** In the middle of the hole one stands on the ground. From there on he climbs out, so far. */
const PIT = { flat: 0.2, wide: 0.3 };

/** Which point of the board comes down here. */
export function markAt(spot: Spot): Mark {
  const { across, before } = seenFromHim(spot);
  return { across, up: (before - FRONT) / Math.cos(SLOPE) };
}

/** The other way round. */
export const placeOf = ({ across, up }: Mark): Spot => beside(across, FRONT + up * Math.cos(SLOPE));

/** How far this place is under the board when it lies there. Outside it is less than 0. */
export const coveredAt = (spot: Spot): number => inside(markAt(spot));

/** How high one stands on the board. Beside it there is only the ground. */
export function floorOn(spot: Spot, hasHole: boolean): number {
  const mark = markAt(spot);
  const covered = inside(mark);
  const top = topAt(mark.up);
  if (covered < 0) {
    const isStep = top < STEPS.high && covered > -STEPS.wide;
    return isStep ? top * (1 + covered / STEPS.wide) : Number.NEGATIVE_INFINITY;
  }
  if (!hasHole) return top;
  const away = Math.hypot(mark.across - FACE.across, mark.up - FACE.up);
  return top * smooth((away - PIT.flat) / PIT.wide);
}
