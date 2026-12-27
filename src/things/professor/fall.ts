/** He swings back, stands for a moment and falls. Then the real professor leaps onto the pedestal, and when he has landed all is well. */
export const FALL_STEPS = 62;
export const LEAP = { from: 54, steps: 44 };
export const DONE = LEAP.from + LEAP.steps;

const LYING = Math.PI / 2;
/** So quickly he gets faster. */
const HASTE = 4.2;

/**
 * How far he leans back so many steps after the last strip has come off, `from` is how far he did then.
 * He moves like a stick that stands on its end: slowly as long as he is upright, then faster and faster.
 */
export function leanAt(from: number, fallen: number): number {
  const part = Math.min(1, fallen / FALL_STEPS);
  const back = from * Math.sinh(HASTE * (1 - part)) + LYING * Math.sinh(HASTE * part);
  return back / Math.sinh(HASTE);
}
