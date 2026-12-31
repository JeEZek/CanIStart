import type { Noise } from '../../shared/noise.ts';
import { createStay } from '../../shared/stay.ts';
import { CLOUD, fromHouse, type Ground } from './frame.ts';
import type { Facade } from './logic.ts';

/** So near one hears the rain, and for so many steps. The next breath of it comes after some of them. */
const RAIN = { near: 8, steps: 840, breath: 46 };
/** So many steps after the last fold the cloud is empty. */
const STOPS = 80;
const HOUSE: Ground = { x: 0, z: 0 };

/** One fold after the other slams open, each of them a little higher, and over the family it rains. */
export function createNoises() {
  const stay = createStay(RAIN.near, RAIN.steps);
  const cloud = fromHouse(CLOUD);
  return (before: Facade, now: Facade, him: Ground): readonly Noise[] => {
    const all: Noise[] = [];
    const { folds, isBumped, age, steps } = now;
    if (folds > before.folds)
      all.push({ name: 'facade-fold', at: HOUSE, pitch: 0.86 + 0.09 * folds });
    if (isBumped && !before.isBumped) all.push({ name: 'facade-bump', at: HOUSE });
    const loud = stay(Math.hypot(him.x - cloud.x, him.z - cloud.z));
    if (age <= STOPS && loud > 0 && steps % RAIN.breath === 0)
      all.push({ name: 'facade-rain', at: cloud, loud });
    return all;
  };
}
