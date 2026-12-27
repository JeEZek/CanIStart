import type { Model } from '../../shared/model.ts';
import { createMan, JUMPS } from './man.ts';
import { BEDS } from './places.ts';
import { createSleep } from './sleep.ts';

/** Here they land and spray the water. */
export const HOSES = [
  { x: 1.98, z: -1 },
  { x: 2.78, z: -1.05 },
] as const;
/** The second fireman is a little slower. In seconds. */
const LATER = 0.12;
export const HOSES_START = JUMPS + LATER;

/** Two firemen who sleep until the bell rings. */
export function createCrew(model: Model) {
  const men = [createMan(model, 1, BEDS[0], HOSES[0]), createMan(model, 2, BEDS[1], HOSES[1])];
  const sleep = createSleep(model);
  return {
    /**
     * `since` counts the seconds after the repair. `shake` is how much the bell disturbs them in their sleep, and
     * `sleeps` goes to 0 when they open their eyes for a moment.
     */
    draw(now: number, since: number, shake: number, sleeps: number) {
      men.forEach((man, i) => {
        man.draw(now, since - i * LATER, shake, sleeps);
      });
      sleep.draw(now, since, shake, sleeps);
    },
  };
}
