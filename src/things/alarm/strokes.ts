import type { Lean } from './spring.ts';

/** The bell has been heard: at which step of the game, and how loud, from 0 to 1. */
export interface Stroke {
  readonly at: number;
  readonly loud: number;
}

/** Of older ones one sees nothing any more. */
export const MOST = 5;
/** So fast it swings through its middle when it is loudest, and slower than this nobody hears it. */
const SPEED = { loudest: 5, least: 0.35 };

/** The newest one comes first. */
export const strike = (strokes: readonly Stroke[], at: number, loud: number): readonly Stroke[] => [
  { at, loud },
  ...strokes.slice(0, MOST - 1),
];

/** The free bell strikes whenever it swings through its middle. */
export function listen(
  strokes: readonly Stroke[],
  { x: from }: Lean,
  { x: to }: Lean,
  at: number,
): readonly Stroke[] {
  const speed = Math.abs(to.speed);
  const isStroke = from.at * to.at < 0 && speed > SPEED.least;
  return isStroke ? strike(strokes, at, Math.min(1, speed / SPEED.loudest)) : strokes;
}
