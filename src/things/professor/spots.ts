import type { Point } from '../../core/grab.ts';
import type { Circle } from '../../core/walk.ts';
import { solidSign } from '../../shared/sign.ts';

interface Spot {
  readonly x: number;
  readonly z: number;
}

/** The pedestal and the cardboard are turned, so that everybody sees how thin he is, and the evening sun shines on him. */
export const TURN = -0.5;
const cos = Math.cos(TURN);
const sin = Math.sin(TURN);

/** So high the famous one stands, and so high the real one. */
export const PEDESTAL_HIGH = 0.62;
export const PILE_HIGH = 1;
/** So far before the middle of the pedestal he stands, and there the pedestal ends. */
export const FRONT = 0.2;
export const RIM = 0.57;

/** A place seen from the turned pedestal: `across` along it, `before` in front of it. */
export const beside = (across: number, before: number): Spot => ({
  x: across * cos + before * sin,
  z: before * cos - across * sin,
});

/** The other way round. */
export const seenFromHim = ({ x, z }: Spot) => ({
  across: x * cos - z * sin,
  before: x * sin + z * cos,
});

/** Here the long sides of the pedestal end and it gets round. */
export const STRAIGHT = 1.35;
/** So many circles in a row that he slides along it. */
export const PEDESTAL: readonly Circle[] = [-3, -2, -1, 0, 1, 2, 3].map((i) => ({
  ...beside((i / 3) * STRAIGHT, 0),
  radius: 0.45,
}));

/** A strip of tape on his gown. */
export interface Tape {
  /** So far to his side it comes to his lower edge, and so much farther with every meter down. */
  readonly low: number;
  readonly slope: number;
  /** So high it begins. */
  readonly high: number;
}

/** Nothing but these holds him. They go down over the pedestal, and their loose ends hang over its rim. */
export const TAPES: readonly Tape[] = [
  { low: -1, slope: -0.42, high: 0.95 },
  { low: 0.13, slope: 0.05, high: 0.56 },
  { low: 1, slope: 0.42, high: 0.92 },
];
/** The loose end reaches so far before him, and one takes it so high above the ground. */
const LOOSE = { before: 1.25, high: 0.06 };

/** How far to the side a strip is, so far below his lower edge, or before it on the pedestal. */
export const acrossAt = ({ low, slope }: Tape, down: number): number => low + slope * down;

const put = (across: number, before: number, y: number): Point => ({
  ...beside(across, before),
  y,
});

/** Where the strips are taken when nobody has touched them. */
export const ENDS = TAPES.map((tape) =>
  put(acrossAt(tape, LOOSE.before - FRONT), LOOSE.before, LOOSE.high),
);

/** Does the straight way to a loose end lead through the pedestal? If it only meets one of its round ends, one slides around it. */
export function isHidden(from: Spot, end: Spot): boolean {
  const here = seenFromHim(from);
  const there = seenFromHim(end);
  const part = here.before / (here.before - there.before);
  return here.before < 0 && Math.abs(here.across + (there.across - here.across) * part) < STRAIGHT;
}

/** Where a strip is still fastened when so much of it has come off, from 0 to 1. */
export function rootOf(i: number, part: number): Point {
  const tape = TAPES[i] ?? { low: 0, slope: 0, high: 0 };
  const up = tape.high * part;
  return put(acrossAt(tape, -up), FRONT, PEDESTAL_HIGH + up);
}

export const BOOKS: Circle = { x: -3.2, z: -1.1, radius: 0.5 };
/** They leave room for somebody who pulls, and stand so far before him that the camera looks over them. */
export const FANS: readonly Spot[] = [
  { x: -2.4, z: 2.8 },
  { x: -3.8, z: 2.7 },
  { x: 3.35, z: 1.75 },
];
/** So far back that it does not hide who pulls to this side, and so far aside that his shadow does not fall on it. */
export const SIGN_AT = { x: 4.8, z: 0.45, turn: -0.25 };

const AROUND: readonly Circle[] = [
  BOOKS,
  ...FANS.map((fan) => ({ ...fan, radius: 0.25 })),
  ...solidSign(SIGN_AT),
];

/** While the famous one stands on the pedestal. */
export const OBSTACLES: readonly Circle[] = [...PEDESTAL, ...AROUND];

/** The real one leaves room for somebody beside him. On his books there is the note now. */
export const AFTER_IT: readonly Circle[] = [
  { x: 0, z: 0, radius: 0.25 },
  ...PEDESTAL.map((part) => ({ ...part, top: PEDESTAL_HIGH, isFlat: true })),
  ...AROUND,
];
