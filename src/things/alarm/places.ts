import type { Circle } from '../../core/walk.ts';
import { solidSign } from '../../shared/sign.ts';
import type { Way } from './ways.ts';

/** The bell hangs here, a little behind the zero point, so that it does not hide who swings on it. */
export const PIVOT = { y: 4.15, z: -0.5 };
/** The rope is tied to its edge, in front and to the left. This is seen from the point where it hangs. */
export const TIE = { x: -0.687, y: -1.36, z: 0.618 };

/** Two posts carry its roof. They stand behind it, so the space around the sock stays free. */
const POSTS: readonly Circle[] = [-1.5, 1.5].map((x) => ({ x, z: -1.55, radius: 0.3 }));
export const HOUSE = { x: 3.1, z: -3.3 };
/** Behind everybody who comes from the left. */
export const SIGN_AT = { x: -5.6, z: -1.3, turn: 0.25 };
/** The pillow lies on this side of the bed. */
export const BEDS = [
  { x: -3, z: -2.9, side: -1 },
  { x: 4.6, z: -0.95, side: 1 },
] as const;
/** The hydrant stands beside the left post, and the hose lies on its roll beside it. */
export const HYDRANT: Way = { x: -2.35, z: -1.15 };

const row = (x: number, z: number, sides: readonly number[], radius: number): readonly Circle[] =>
  sides.map((side) => ({ x: x + side, z, radius }));
/** Whoever stands on a bed sinks in a little, also if somebody sleeps in it. */
const BED = { radius: 0.55, high: 0.75 };

/** What nobody can walk through. */
export const OBSTACLES: readonly Circle[] = [
  ...POSTS,
  // Over its head end with the helmet nobody jumps.
  ...BEDS.flatMap(({ x, z, side }) => [
    ...row(x, z, [0.7 * side], BED.radius),
    ...row(x, z, [0, -0.7 * side], BED.radius).map((part) => ({
      ...part,
      top: BED.high,
      isFlat: true,
    })),
  ]),
  ...row(HOUSE.x, HOUSE.z, [-0.6, 0.6], 1.05),
  { x: HYDRANT.x + 0.12, z: HYDRANT.z + 0.12, radius: 0.36 },
  ...solidSign(SIGN_AT),
];
