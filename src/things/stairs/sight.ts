import type { Walker } from '../../core/walk.ts';
import { RAIL, ROOF } from './floor.ts';
import { treadAt } from './friend.ts';
import { WIDE } from './touch.ts';
import { HALF, HOUSE, seenFrom, spotAt } from './track.ts';

/** From his feet to the camera it goes up so much with every metre. */
const RISE = 4.6 / 9;
/** Half of him, and a little more, so that they clear up before he is gone. */
const HIS_SIDE = 0.4;
const FARTHEST = 4;
const PART = 0.25;

/** The house stands between him and the camera. */
export const isBehindHouse = ({ x, y, z }: Walker): boolean =>
  y < ROOF - 0.1 && z < HOUSE.z && z > HOUSE.z - 7 && Math.abs(x) < HALF * 2;

/** The stairs stand between him and the camera. It looks from the front, from Z. */
export function isBehindStairs(way: number, { x, y, z }: Walker): boolean {
  const spot = spotAt(way);
  const his = seenFrom(spot, { x, z });
  const isOnThem = Math.abs(his.aside) < WIDE / 2 && his.out > 0 && y > 0 && treadAt(his.out) > 0;
  if (isOnThem && y >= treadAt(his.out)) return false;
  for (let near = PART; near < FARTHEST; near += PART) {
    const { aside, out } = seenFrom(spot, { x, z: z + near });
    if (Math.abs(aside) > WIDE / 2 + HIS_SIDE || out < 0) continue;
    if (treadAt(out) > 0 && treadAt(out) + RAIL > y + near * RISE) return true;
  }
  return false;
}
