/** Goes from 0 to 1 with a soft start and a soft end. Before it stays at 0, after it at 1. */
export function smooth(part: number): number {
  const inside = Math.min(1, Math.max(0, part));
  return inside * inside * (3 - 2 * inside);
}

/** The height of a jump: 0 when it begins, 1 in the middle, 0 when it lands. */
export const arc = (part: number): number => 4 * part * (1 - part);

const HASTE = 0.12;

/** One step of the game closer to the goal, fast at first and slower at the end. */
export const closer = (from: number, to: number): number => from + (to - from) * HASTE;
