import { type Noise, QUIET } from '../../shared/noise.ts';
import type { Moment } from './moment.ts';

/** He wants to run faster than this, and only such a part of it is left, but a moment ago he has still been faster. */
const STOPS = { from: 2.6, left: 0.4, ran: 0.7 };
/** So much of how fast he has been is remembered from step to step. */
const REMEMBERS = 0.9;
/** So many steps later he may bump into something again. */
const RESTS = 48;

/** He runs into something that does not give way. */
export function createBumps() {
  let ran = 0;
  let rests = 0;
  return (now: Moment, before: Moment): readonly Noise[] => {
    const { him, act, grasp } = now;
    const wants = Math.hypot(him.speedX, him.speedZ);
    const runs = Math.hypot(him.x - before.him.x, him.z - before.him.z) * 60;
    const isStopped = wants > STOPS.from && runs < wants * STOPS.left && ran > wants * STOPS.ran;
    ran = Math.max(runs, ran * REMEMBERS);
    rests--;
    if (!isStopped || rests > 0 || act || grasp.isHolding) return QUIET;
    rests = RESTS;
    return [{ name: 'bump', loud: Math.min(1, 0.3 + wants / 7) }];
  };
}
