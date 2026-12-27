export interface Point {
  readonly x: number;
  readonly y: number;
  readonly z: number;
}

/** Half of the palm: at the fingers, at the wrist, and to the front. */
export const PALM = { half: 0.63, narrow: 0.24, deep: 0.17, high: 0.9 };
/** The whole hand is built in small. It leans back on the ball in its foot. */
export const SIZE = 1.16;
export const TOP = { ball: 0.7, palm: 0.12, lean: -0.12 };
/** The long finger in the middle, from the hand to the tip. The others are a part of it. */
export const LONG = [0.41, 0.32, 0.25];

export const EXTRA_FINGERS = 3;
const FINGERS = 4 + EXTRA_FINGERS;
/** The fingers stand on a circle and spread like a fan, up to this angle on both sides. */
const FAN = 0.65;
const CIRCLE = (PALM.half - 0.09) / Math.sin(FAN);
const SHORTER = 0.2;
/** A finger of a relaxed hand bends to the front, so far at its tip. */
const BEND = 0.1;

interface Finger {
  readonly x: number;
  readonly y: number;
  readonly turn: number;
  /** Its length, as a part of the longest one. */
  readonly long: number;
}

const ALL_FINGERS = Array.from({ length: FINGERS }, (_, slot): Finger => {
  const side = (slot * 2) / (FINGERS - 1) - 1;
  const angle = side * FAN;
  return {
    x: CIRCLE * Math.sin(angle),
    y: PALM.high + CIRCLE * (Math.cos(angle) - 1),
    turn: -angle,
    long: 1 - SHORTER * Math.abs(side) ** 1.8,
  };
});

export const RIGHT_FINGERS = ALL_FINGERS.filter((_, slot) => slot % 2 === 0);

/** Where a finger that does not belong there grows out of the hand, and where its tip is. */
interface Home {
  readonly root: Point;
  /** Out of the hand, 1 long. */
  readonly out: Point;
  readonly tip: Point;
  readonly long: number;
}

const cos = Math.cos(TOP.lean);
const sin = Math.sin(TOP.lean);

export const HOMES = ALL_FINGERS.filter((_, slot) => slot % 2 === 1).map((finger): Home => {
  const high = finger.y + TOP.palm;
  const long = LONG.reduce((sum, part) => sum + part) * finger.long * SIZE;
  const root = { x: finger.x * SIZE, y: (TOP.ball + high * cos) * SIZE, z: high * sin * SIZE };
  const up = Math.cos(finger.turn);
  const out = { x: -Math.sin(finger.turn), y: up * cos, z: up * sin };
  const tip = {
    x: root.x + out.x * long,
    y: root.y + out.y * long,
    z: root.z + out.z * long + BEND,
  };
  return { root, out, tip, long };
});
