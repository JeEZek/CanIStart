import type { Point } from './input.ts';

/** A stick on the page that stays in its corner, for the left thumb on a phone. */
export interface Stick {
  /** Where its middle is. Null as long as nobody sees it, and then a finger pulls from wherever it comes down. */
  middle(): Point | null;
  /** Shows how far it is pushed to the right and ahead, from -1 to 1. Null: the thumb has let go. */
  show(push: { readonly right: number; readonly ahead: number } | null): void;
}

/** So far it can be pushed, in pixels. There he runs at full speed. */
export const REACH = 50;
/** So near to its middle a thumb takes it. Nobody looks at his thumb, so this is much more than one sees of it. */
const TAKES = 150;

export const isOnStick = (finger: Point, middle: Point): boolean =>
  Math.hypot(finger.x - middle.x, finger.y - middle.y) < TAKES;
