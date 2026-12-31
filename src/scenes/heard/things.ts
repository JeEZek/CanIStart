import { type Noise, QUIET } from '../../shared/noise.ts';
import type { Thing } from '../../things/contract.ts';
import type { Placed } from '../placing.ts';
import { toWorld } from '../spot.ts';

/** What the broken things tell from their own small worlds, told in the large one. */
export function noisesOfThings(all: Placed<Thing>['all']): readonly Noise[] {
  let found = QUIET;
  for (const { thing, spot } of all) {
    if (!thing.noises?.length) continue;
    const told = thing.noises.map(({ at, ...noise }) =>
      at ? { ...noise, at: toWorld(spot, at) } : noise,
    );
    found = [...found, ...told];
  }
  return found;
}
