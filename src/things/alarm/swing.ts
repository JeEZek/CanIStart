import { STEP_SECONDS } from '../../core/steps.ts';

/** The sock and whoever hangs on it are one long pendulum. */
export interface Swing {
  /** Positive is to the right, in radians. */
  readonly angle: number;
  readonly speed: number;
  /** To this side it goes now, 1 is right. */
  readonly way: number;
  /** So many good swings he has made. */
  readonly goods: number;
  /** He has already pushed in this swing. */
  readonly isPushed: boolean;
}

/** So many good swings it needs. The last one goes to the right, there sleeps the fireman. */
export const NEEDS = 4;
/** So high it swings after every good one, in radians, and so fast it gets higher. */
const HEIGHTS = [0.3, 0.56, 0.8, 1, 1.18] as const;
const GAINS = 0.085;
/** Higher than this it never gets. */
export const HIGHEST = 1.32;
/** One swing takes about a second. */
const PACE = 12.5;
/** So clearly he has to press an arrow. */
const PRESSED = 0.3;

/** What it has gained or lost in height, as speed squared. */
const fallen = (angle: number): number => 2 * PACE * (1 - Math.cos(angle));
/** So fast it is in the middle after so many good swings. */
const fastest = (goods: number): number => Math.sqrt(fallen(HEIGHTS[goods] ?? 1.18));

/** It begins to the left, so the last good swing goes to the right. Whoever comes back goes on where he was. */
export function startSwing(goods: number): Swing {
  const way = goods % 2 === 0 ? -1 : 1;
  return { angle: 0, speed: way * fastest(goods), way, goods, isPushed: false };
}

/**
 * One step. One push on every way counts, and nobody can slow it down by mistake. `right` is what he presses.
 * If it `helps`, it pushes itself as soon as it is over the middle.
 */
export function swingOn(now: Swing, right: number, helps: boolean): Swing {
  const { angle, way } = now;
  const pushes = right * way > PRESSED || (helps && angle * way > 0);
  const isGood = !now.isPushed && pushes;
  const goods = now.goods + Number(isGood);
  const speed = now.speed - Math.sin(angle) * PACE * STEP_SECONDS;
  if (Math.sign(speed) !== way && Math.abs(angle) > 0.05)
    return { angle: angle + speed * STEP_SECONDS, speed, way: -way, goods, isPushed: false };
  const below = Math.sqrt(speed ** 2 + fallen(angle));
  const wanted = Math.max(below, Math.min(fastest(goods), below + GAINS));
  const faster = way * Math.sqrt(Math.max(speed ** 2, wanted ** 2 - fallen(angle)));
  return {
    angle: Math.max(-HIGHEST, Math.min(HIGHEST, angle + faster * STEP_SECONDS)),
    speed: faster,
    way,
    goods,
    isPushed: now.isPushed || isGood,
  };
}
