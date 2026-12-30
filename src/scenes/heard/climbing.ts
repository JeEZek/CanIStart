import { type Noise, QUIET } from '../../shared/noise.ts';
import type { Moment } from './moment.ts';
import { stepAt } from './underfoot.ts';

/** After this part of a climb he pulls himself up, and after this one it is nearly over. */
const PARTS = { heaves: 0.3, stands: 0.9 };
/** While he slides one hears it again after so many steps, and every time a little louder. */
const SLIDES = { every: 17, first: 0.5, more: 0.01 };

/** Up over an edge with both hands, and down a roof on his bottom. */
export function createClimbing() {
  let slid = 0;
  return ({ him }: Moment, { him: before }: Moment): readonly Noise[] => {
    slid = him.slides ? slid + 1 : 0;
    if (slid % SLIDES.every === 1)
      return [{ name: 'slide', loud: Math.min(1, SLIDES.first + SLIDES.more * slid) }];
    const [now, last] = [him.climb?.part ?? null, before.climb?.part ?? null];
    if (now !== null && last === null) return [{ name: 'climb' }];
    if (now !== null && last !== null && now >= PARTS.heaves && last < PARTS.heaves)
      return [{ name: 'heave' }];
    const isUp = now === null && last !== null && last > PARTS.stands;
    return isUp ? [{ name: stepAt(him.x, him.y, him.z), loud: 1.1 }] : QUIET;
  };
}
