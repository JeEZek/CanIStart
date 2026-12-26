import { STEP_SECONDS } from '../../core/steps.ts';
import type { Walker } from '../../core/walk.ts';
import { PIVOT } from './places.ts';

/** How far the sock is out. It only ever goes further, never back. */
export interface Slip {
  /** So many pulls have moved the sock, and so many steps ago was the last one. */
  readonly pulls: number;
  readonly sincePull: number;
  /** From 0 to 1. `shown` follows it with a jerk. */
  readonly slipped: number;
  readonly shown: number;
}

/** After the last pull the sock hangs by its edge, slides the rest alone and shoots away. */
export const PULLS = 4;
const PER_PULL = 0.31;
const SLIDES = (1 - PER_PULL * (PULLS - 1)) / (1.65 / STEP_SECONDS);
/** Two pulls at once would look like one. */
const GAP_STEPS = 36;
const JERKS = 0.3;
const LONG_AGO = 1000;
/** Torn out at once, the sock needs so many steps to come out of the bell. */
const TEARS_STEPS = 10;

/** The lowest point of the sock below the point where the bell hangs, and how far it slides. */
export const SOCK = { tip: 2.25, way: 1.27 };
/** The leg hangs behind the rope, the foot looks to the right. */
const FOOT = { from: -0.7, to: 1.8, deep: 0.8 };
const TALL = 1.03;

export const stuck: Slip = { pulls: 0, sincePull: LONG_AGO, slipped: 0, shown: 0 };

export const canPull = ({ pulls, sincePull }: Slip): boolean =>
  pulls < PULLS && sincePull >= GAP_STEPS;

/** One pull: the sock is out by a clear step, and stays there. */
export function pull<Kind extends Slip>(alarm: Kind): Kind {
  if (!canPull(alarm)) return alarm;
  const pulls = alarm.pulls + 1;
  const slipped = pulls < PULLS ? pulls * PER_PULL : alarm.slipped;
  return { ...alarm, pulls, slipped, sincePull: 0 };
}

export function slide<Kind extends Slip>(alarm: Kind): Kind {
  const { pulls, slipped, shown } = alarm;
  const next = pulls < PULLS ? slipped : Math.min(1, slipped + SLIDES);
  return {
    ...alarm,
    slipped: next,
    shown: shown + (next - shown) * JERKS,
    sincePull: alarm.sincePull + 1,
  };
}

/** The sock is torn out: only the last bit is left, and it slides that alone. */
export function tearOut<Kind extends Slip>(alarm: Kind): Kind {
  const almost = 1 - SLIDES * TEARS_STEPS;
  if (alarm.slipped >= almost) return alarm;
  return { ...alarm, pulls: PULLS, slipped: almost, sincePull: 0 };
}

/** Is he below the sock? */
export const isUnderSock = ({ x, z }: Walker): boolean =>
  x > FOOT.from && x < FOOT.to && Math.abs(z - PIVOT.z) < FOOT.deep;

/** Does the sock hang so low that he runs into it, or does he jump high enough? */
export const isAtSock = ({ slipped }: Slip, visitor: Walker): boolean =>
  isUnderSock(visitor) && visitor.y + TALL > PIVOT.y - SOCK.tip - slipped * SOCK.way;
