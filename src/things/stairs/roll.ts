import { arc, smooth } from '../../core/curves.ts';
import type { Walker } from '../../core/walk.ts';
import { floorAt } from './floor.ts';
import { DOOR, FIRST } from './track.ts';

/** The wheels have given way. A moment later they are stuck again. */
interface Jerk {
  /** 1 is towards the door, -1 back. */
  readonly to: number;
  readonly steps: number;
}

/** The jump into the place at the door. After it nothing moves any more. */
interface Hop {
  readonly from: number;
  readonly high: number;
  readonly steps: number;
}

export interface Roll {
  /** How far they have rolled along the walls. 0 is the middle of the blank wall. */
  readonly way: number;
  /** The part of it that they rolled in the last step. */
  readonly moved: number;
  readonly jerk: Jerk | null;
  readonly hop: Hop | null;
}

const JERK = { far: 0.7, steps: 30 };
const HOP_STEPS = 22;
/** Nearly around the corner they already see the door and jump into place by themselves, not very high. */
export const CATCHES = DOOR - 2.2;
const INTO_PLACE = 0.55;
/** They stop in front of the visitor. Something lower than this rolls under his feet. */
const STOPS = 0.4;

export const STANDS: Roll = { way: 0, moved: 0, jerk: null, hop: null };

export const isAtDoor = ({ hop }: Roll): boolean => hop !== null && hop.steps >= HOP_STEPS;

/** Where somebody can stand on them. While they jump, nowhere. */
export const standsAt = (roll: Roll): number | null =>
  roll.hop && !isAtDoor(roll) ? null : roll.way;

/** How high they are in their jump, `later` steps after the last step. */
export const heightOf = ({ hop }: Roll, later = 0): number =>
  hop ? hop.high * arc(Math.min(1, Math.max(0, hop.steps + later) / HOP_STEPS)) : 0;

/** The wheels let go, and they roll a little. */
export const giveWay = (roll: Roll, to: number): Roll => ({ ...roll, jerk: { to, steps: 0 } });

export const jump = ({ way, moved }: Roll, high: number): Roll => ({
  way,
  moved,
  jerk: null,
  hop: { from: way, high, steps: 0 },
});

/** One step of the wheels. */
export function rollOn(roll: Roll, visitor: Walker): Roll {
  const { way, jerk, hop } = roll;
  if (hop) {
    const steps = hop.steps + 1;
    const to = hop.from + (DOOR - hop.from) * Math.min(1, steps / HOP_STEPS);
    return { way: to, moved: to - way, jerk: null, hop: { ...hop, steps } };
  }
  if (!jerk) return { ...roll, moved: 0 };
  const steps = jerk.steps + 1;
  const part = smooth(steps / JERK.steps) - smooth(jerk.steps / JERK.steps);
  const to = Math.max(FIRST, way + jerk.to * JERK.far * part);
  if (floorAt(to, visitor) - visitor.y > STOPS) return { ...roll, moved: 0, jerk: null };
  const rolled = { way: to, moved: to - way, jerk: steps < JERK.steps ? { ...jerk, steps } : null };
  return to > CATCHES ? jump({ ...rolled, hop }, INTO_PLACE) : { ...rolled, hop };
}
