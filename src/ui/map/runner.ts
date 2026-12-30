import { closer } from '../../core/curves.ts';
import { STEP_SECONDS } from '../../core/steps.ts';
import type { Walker } from '../../core/walk.ts';
import { nearTurn } from '../edge.ts';
import { clamp, mix } from './motion.ts';
import { frameOf, type Spot } from './plan.ts';

/** The visitor on the map. `turn` 0 looks towards the camera, on paper that is down. */
export interface Runner {
  readonly spot: Spot;
  readonly turn: number;
  /** How far he has run. */
  readonly way: number;
  readonly isRunning: boolean;
  readonly seconds: number;
}

/** So far from the middle of a drawing his head hides nothing of it. */
const ROOM = 37;
/** Whoever has left the land is drawn at its edge, at the front so many meters before it. */
const IN_FRONT = 2;
/** Slower than this he only comes to a stop. */
const RUNS = 0.6;

/** So far he stands aside, so that his head does not hide what has to be checked. */
function giveWay([x, y]: Spot, drawings: readonly Spot[]): Spot {
  let [right, down] = [0, 0];
  for (const [dx, dy] of drawings) {
    const away = Math.hypot(x - dx, y - dy);
    if (away === 0 || away >= ROOM) continue;
    const pushed = ((ROOM - away) * 0.7) / away;
    right += (x - dx) * pushed;
    down += (y - dy) * pushed;
  }
  return [right, down];
}

/** Follows him from step to step, and says where he is between two of them. */
export function createRunner(half: number, drawings: readonly Spot[]) {
  const frame = frameOf(half);
  let aside: Spot | null = null;
  let now: Runner | null = null;
  let before: Runner | null = null;
  return {
    step({ x, z, turn, way, speedX, speedZ }: Walker): void {
      const at = frame({ x: clamp(x, -half, half), z: clamp(z, -half, half + IN_FRONT) });
      const [right, down] = giveWay(at, drawings);
      aside = aside ? [closer(aside[0], right), closer(aside[1], down)] : [right, down];
      before = now;
      now = {
        spot: [at[0] + aside[0], at[1] + aside[1]],
        turn: before ? nearTurn(before.turn, turn) : turn,
        way,
        isRunning: Math.hypot(speedX, speedZ) > RUNS,
        seconds: (before?.seconds ?? 0) + STEP_SECONDS,
      };
    },
    /** `share` says how far the game is on its way to the next step. */
    at(share: number): Runner | null {
      if (!now || !before) return now;
      return {
        spot: [mix(before.spot[0], now.spot[0], share), mix(before.spot[1], now.spot[1], share)],
        turn: mix(before.turn, now.turn, share),
        way: mix(before.way, now.way, share),
        isRunning: now.isRunning,
        seconds: mix(before.seconds, now.seconds, share),
      };
    },
  };
}
