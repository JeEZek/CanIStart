import type { Circle } from '../core/walk.ts';
import { createHand } from '../things/hand/index.ts';
import { type Place, type Placed, putDown } from './placing.ts';

/** Where every broken thing stands, in the order in which the trail passes them. */
export const PLACES = {
  hand: { create: createHand, x: -5.5, z: 27.3, turn: 0.1, radius: 5 },
} satisfies Record<string, Place>;

const ALL: readonly Place[] = Object.values(PLACES);

/** The room that the broken things need. */
export const ROOM: readonly Circle[] = ALL;

interface Things extends Placed {
  /** Which ones are repaired, in the order of the table. */
  readonly done: readonly boolean[];
}

/** Puts every broken thing in its place and knows what is still to do. */
export function placeThings(): Things {
  const placed = putDown(ALL);
  const done = ALL.map(() => false);
  return {
    ...placed,
    done,
    step(visitor) {
      placed.step(visitor);
      placed.all.forEach(({ thing }, i) => {
        done[i] = thing.isRepaired;
      });
    },
  };
}
