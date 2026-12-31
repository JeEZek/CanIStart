import { type Noise, QUIET } from '../../shared/noise.ts';
import { STEP_LENGTH } from '../../world/visitor/moves.ts';
import type { Moment } from './moment.ts';
import { stepAt } from './underfoot.ts';

/** His foot touches the ground a little before his weight is on it, this part of a step. */
const TOUCHES = 0.2;
/** Going up so fast is a jump. */
const JUMPS = 4;
/** Falling slower than this is only a stair, and so fast he is at the end of a usual jump. */
const FALLS = { least: 2.2, usual: 4.8, most: 1.3 };
/** When he comes down he is still so high above the ground. */
const ABOVE = 0.28;
/** With his knees still bent he does not run on for so many steps of the game. */
const LANDS = 7;
/** So fast he runs loudest, in meters per second. */
const RUNS = 4.5;
/** One foot sounds a little lower than the other. */
const LEFT = 0.95;

/** Does he use his own feet for it? */
const isOnFeet = ({ act }: Moment): boolean =>
  act === null || act.deed === 'pushes' || act.deed === 'tugs';

/** His feet: every time one of them touches the ground, also when he only runs on the spot. */
export function createFeet() {
  let landed = LANDS;

  function land({ him }: Moment, fell: number): readonly Noise[] {
    const hard = Math.min(FALLS.most, fell / FALLS.usual);
    landed = 0;
    return [
      { name: 'land', loud: 0.35 + 0.65 * hard },
      { name: stepAt(him.x, him.y - ABOVE, him.z), loud: 0.5 + 0.7 * hard, pitch: 0.88 },
    ];
  }

  return (now: Moment, before: Moment): readonly Noise[] => {
    const { him, act } = now;
    landed++;
    if (him.rise > JUMPS && before.him.rise <= 0 && !act) return [{ name: 'jump' }];
    const fell = him.rise === 0 ? -before.him.rise : 0;
    if (fell > FALLS.least && !act) return land(now, fell);
    if (him.rise !== 0) return QUIET;
    const foot = ({ him: { way } }: Moment) => Math.floor(way / STEP_LENGTH + TOUCHES);
    if (foot(now) !== foot(before)) {
      if (!isOnFeet(now) || landed <= LANDS) return QUIET;
      const fast = Math.min(1, Math.hypot(him.speedX, him.speedZ) / RUNS);
      const loud = act ? 0.8 : 0.45 + 0.55 * fast;
      return [{ name: stepAt(him.x, him.y, him.z), loud, pitch: foot(now) % 2 ? 1 : LEFT }];
    }
    const slipped = ({ grasp }: Moment) => Math.floor(grasp.slipped / STEP_LENGTH);
    if (slipped(now) <= slipped(before)) return QUIET;
    return [{ name: stepAt(him.x, him.y, him.z), loud: 0.5, pitch: 1.04 }];
  };
}
