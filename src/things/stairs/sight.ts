import type { Walker } from '../../core/walk.ts';
import { ROOF } from './floor.ts';
import { HALF, HOUSE } from './track.ts';

/** The house stands between him and the camera. */
export const isBehindHouse = ({ x, y, z }: Walker): boolean =>
  y < ROOF - 0.1 && z < HOUSE.z && z > HOUSE.z - 7 && Math.abs(x) < HALF * 2;
