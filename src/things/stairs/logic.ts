import type { Walker } from '../../core/walk.ts';
import { clamp, touch } from './touch.ts';
import { wayToDoor } from './track.ts';

export interface Stairs {
  /** How far they have come along the walls. 0 is the middle of the blank wall. */
  readonly way: number;
  /** The part of it that they came in the last step. */
  readonly moved: number;
}

/** So near to the door, on the right wall already, they slide into place by themselves. */
const CATCHES = 1.3;
/** Metres in one step. */
const SLIDES = 0.05;
const NEARLY = 0.001;

export const start: Stairs = { way: 0, moved: 0 };

export const isRepaired = ({ way }: Stairs): boolean => Math.abs(wayToDoor(way)) < NEARLY;

/** One step: his body pushes the stairs, and near the door they slide into place. */
export function step(stairs: Stairs, visitor: Walker): Stairs {
  const left = wayToDoor(stairs.way);
  const moved = Math.abs(left) < CATCHES ? clamp(left, SLIDES) : touch(stairs.way, visitor);
  return moved === 0 && stairs.moved === 0 ? stairs : { way: stairs.way + moved, moved };
}

/** From wherever they are they stand at the door at once. */
export const finish = (stairs: Stairs): Stairs =>
  isRepaired(stairs) ? stairs : { way: stairs.way + wayToDoor(stairs.way), moved: 0 };
