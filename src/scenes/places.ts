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

/** Puts every broken thing in its place. */
export const placeThings = (): Placed => putDown(ALL);
