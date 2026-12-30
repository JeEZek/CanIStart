import { BUILDING } from './building.ts';
import type { Drawing } from './drawing.ts';
import { ENDING } from './ending.ts';
import { level } from './level.ts';
import { createDice, type Wave } from './wave.ts';

export type Drawn = keyof typeof BUILDING | keyof typeof ENDING;
export const DRAWINGS: Readonly<Record<Drawn, Drawing>> = { ...BUILDING, ...ENDING };

/** So loud is what has 0 decibels. */
const ZERO = -26;

/** One take of a drawing. It is the same every time. */
export function drawTake(name: Drawn, take: number): Wave {
  const { draw, db } = DRAWINGS[name];
  const dice = createDice(name.length * 977 + take * 31 + 5);
  return level(draw(dice, take), ZERO + db);
}
