import { STEP_SECONDS } from '../../core/steps.ts';
import type { Walker } from '../../core/walk.ts';
import type { Point } from './track.ts';

/** In every step he turns by this part of what is left. */
const TURNS = 0.25;

/** One step closer to where he should look, always the shorter way around. */
export const lookTo = (from: number, to: number, haste = TURNS): number =>
  from + Math.atan2(Math.sin(to - from), Math.cos(to - from)) * haste;

/** He is somewhere else now, and his speed and his feet follow from that. `slips`: so far they run at least, also on the spot. */
export function moveHim(him: Walker, to: Point, y: number, turn: number, slips = 0): Walker {
  const wayX = to.x - him.x;
  const wayZ = to.z - him.z;
  return {
    x: to.x,
    y,
    z: to.z,
    turn,
    speedX: wayX / STEP_SECONDS,
    speedZ: wayZ / STEP_SECONDS,
    rise: 0,
    way: him.way + Math.max(slips, Math.hypot(wayX, wayZ)),
  };
}
