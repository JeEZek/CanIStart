import type { Circle } from '../../core/walk.ts';
import { postsAround } from '../../shared/posts.ts';
import { CHIMNEY, FOLDS, FULL, fromHouse, type Ground, HALF, TOP, toHouse } from './frame.ts';
import type { Facade } from './logic.ts';
import { isWall } from './walls.ts';

/** The roof of the whole house with its boards: half of it, and from where to where it goes. It falls by 45 degrees. */
const ROOF = { wide: 2.02, from: -0.3, to: FULL + 0.16 };
const EAVES = TOP - ROOF.wide;
/** So far beside the ridge he can still stand. */
const NARROW = 0.15;
/** One stands on the bricks of the chimney, around its pot. */
const BRICKS = { radius: 0.24, top: 3.98, isFlat: true };
const POST = 0.05;
/** The walls end just below the roof, also where it is high. Else he would catch an edge there that nobody sees. */
const topAt = (x: number): number => Math.max(EAVES, TOP - Math.abs(x) - 0.2);
/** The door stands open, and a child looks out of it. */
const DOOR = [-0.3, -0.5, -0.7].map((deep) => ({ x: deep / 3 - 1.17, deep, radius: POST }));
const CHILD = { x: -0.7, deep: -0.24, radius: 0.12 };

/** What stands in the way once it is whole. */
export const WHOLE: readonly Circle[] = [
  ...postsAround(HALF, FULL / 2).map(({ x, z }) => ({ x, deep: z + FULL / 2, radius: POST })),
  ...DOOR,
  CHILD,
]
  .map(({ radius, ...at }): Circle => ({ ...fromHouse(at), radius, top: topAt(at.x) }))
  .concat({ ...fromHouse({ x: CHIMNEY.x, deep: -CHIMNEY.z }), ...BRICKS });

/** It stands there like a house of the village. For whoever is still inside, it does not. */
export const isClosed = ({ folds, isCaught }: Facade): boolean => folds === FOLDS && !isCaught;

/** How far beside the ridge this place of the roof is, to the right above 0. Null is beside the roof. */
function asideOf(place: Ground): number | null {
  const { x, deep } = toHouse(place);
  return Math.abs(x) < ROOF.wide && deep > ROOF.from && deep < ROOF.to ? x : null;
}

/** How high one stands on the roof. A wall that is still folded is only ground that is too high for everybody. */
export function floorAt(facade: Facade, place: Ground): number {
  const nothing = Number.NEGATIVE_INFINITY;
  if (facade.isCaught) return nothing;
  if (!isClosed(facade)) return isWall(toHouse(place), facade.edge.at) ? TOP : nothing;
  const aside = asideOf(place);
  return aside === null ? nothing : TOP - Math.abs(aside);
}

/** The way down where the roof is too steep to stand on it. */
export function slopeAt(facade: Facade, place: Ground): Ground | null {
  const aside = isClosed(facade) ? asideOf(place) : null;
  if (aside === null || Math.abs(aside) < NARROW) return null;
  const [from, to] = [fromHouse({ x: 0, deep: 0 }), fromHouse({ x: Math.sign(aside), deep: 0 })];
  return { x: to.x - from.x, z: to.z - from.z };
}
