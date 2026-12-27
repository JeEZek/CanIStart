import { arc, smooth } from '../../core/curves.ts';
import { STEP_SECONDS } from '../../core/steps.ts';
import type { Walker } from '../../core/walk.ts';
import { clamp, touch } from './touch.ts';
import { wayToDoor } from './track.ts';

/** The hop into the place at the door. After it nothing moves any more. */
interface Hop {
  readonly from: number;
  readonly to: number;
  readonly high: number;
  readonly steps: number;
}

export interface Stairs {
  /** How far they have rolled along the walls. 0 is the middle of the blank wall. */
  readonly way: number;
  /** The part of it that they rolled in the last step. */
  readonly moved: number;
  /** Metres a second. */
  readonly speed: number;
  /** His body has pushed them in the last step. */
  readonly isPushed: boolean;
  /** How far they lean, in radians. They swing like on a spring. */
  readonly lean: number;
  readonly swing: number;
  readonly hop: Hop | null;
}

const FASTEST_ROLL = 5.5;
const ROLLS_ON = 0.95;
/** So near to the door, on the right wall already, they jump into place by themselves. */
const CATCHES = 1.3;
const HOP_STEPS = 22;
const INTO_PLACE = 0.55;
/** Over the head of the visitor. */
const OVER_HIM = 1.5;
/** Whoever pushed them towards the door and slid off has not lost it: they roll on for about a metre. */
const SLID_OFF = 3.4;
const SPRING = { pull: 0.12, rest: 0.86, lean: 0.03 };

export const start: Stairs = {
  way: 0,
  moved: 0,
  speed: 0,
  isPushed: false,
  lean: 0,
  swing: 0,
  hop: null,
};

export const isRepaired = ({ hop }: Stairs): boolean => hop !== null && hop.steps >= HOP_STEPS;

function sway({ lean, swing }: Stairs, speed: number) {
  const next = (swing + (-speed * SPRING.lean - lean) * SPRING.pull) * SPRING.rest;
  return { lean: lean + next, swing: next };
}

/** How high they are in a hop, `later` steps after the last step. */
export function heightOf({ hop }: Stairs, later = 0): number {
  if (!hop) return 0;
  return hop.high * arc(Math.min(1, (hop.steps + later) / HOP_STEPS));
}

function hopOn(stairs: Stairs, hop: Hop): Stairs {
  const steps = hop.steps + 1;
  const way = hop.from + (hop.to - hop.from) * smooth(steps / HOP_STEPS);
  const moved = way - stairs.way;
  return { ...stairs, way, moved, speed: 0, ...sway(stairs, 0), hop: { ...hop, steps } };
}

const hopToDoor = (way: number, high: number): Hop => ({
  from: way,
  to: way + wayToDoor(way),
  high,
  steps: 0,
});

/** Kirill does it himself: from wherever they are they hop to the door at once. */
export const finish = (stairs: Stairs): Stairs =>
  stairs.hop ? stairs : { ...stairs, hop: hopToDoor(stairs.way, OVER_HIM) };

/** How fast they roll on in the moment when he slides off. A push away from the door gets no help. */
function slideOff({ way, speed, isPushed }: Stairs): number {
  const door = Math.sign(wayToDoor(way));
  return isPushed && speed * door > 0 ? door * Math.max(SLID_OFF, Math.abs(speed)) : speed;
}

/** One step: the stairs roll on, his body pushes them, and near the door they click into place. */
export function step(stairs: Stairs, visitor: Walker): Stairs {
  if (stairs.hop) return hopOn(stairs, stairs.hop);
  const rolled = stairs.way + stairs.speed * STEP_SECONDS;
  const push = touch(rolled, visitor);
  const isPushed = push !== 0;
  const way = rolled + push;
  const moved = way - stairs.way;
  const speed = isPushed ? clamp(moved / STEP_SECONDS, FASTEST_ROLL) : slideOff(stairs) * ROLLS_ON;
  const hop = Math.abs(wayToDoor(way)) < CATCHES ? hopToDoor(way, INTO_PLACE) : null;
  return { way, moved, speed, isPushed, ...sway(stairs, speed), hop };
}
