import type { Point } from '../../core/grab.ts';
import { STEP_SECONDS } from '../../core/steps.ts';

/** The roof, the window and the door of the house burn. The water puts them out in this order, and here it has to go. */
export const FIRES: readonly Point[] = [
  { x: 3.2, y: 2.55, z: -2.72 },
  { x: 3.54, y: 0.98, z: -2.05 },
  { x: 2.64, y: 0.42, z: -2.02 },
];
/** The water flies for a moment until it is there. In seconds, like everything here. */
export const FLIES = 0.4;
/** Every fire needs so long, and then the water needs so long until it is at the next one. */
export const PUTS_OUT = 1.3;
export const NEXT = 0.3;

/** When the water comes to a fire, counted from the moment when somebody aims at the first one. */
export const comesTo = (fire: number): number => FLIES + fire * (PUTS_OUT + NEXT);
/** Then everything is out. */
export const LAST = comesTo(FIRES.length);

/** What is left of a fire, from 1 to 0. `aimed` counts the steps in which water has been going to the house. */
export const leftOf = (fire: number, aimed: number): number =>
  Math.min(1, Math.max(0, 1 - (aimed * STEP_SECONDS - comesTo(fire)) / PUTS_OUT));

export const isOut = (aimed: number): boolean => aimed * STEP_SECONDS >= LAST;
