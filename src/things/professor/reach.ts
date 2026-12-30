import { handsOf, type Point } from '../../core/grab.ts';
import { STILL, type Walker } from '../../core/walk.ts';
import { beside, FRONT, PEDESTAL_HIGH, type Spot, STRAIGHT, seenFromHim } from './places.ts';

/** The rope comes over the shoulder of the board here: across, up from its lower edge, and before its print. */
export const SHOULDER = { across: 0.62, up: 2.11, before: 0.05 };
/** From there to his hands. It never gets longer. */
export const LONG = 2.95;
/** Where the shoulder is when the board stands upright. */
export const REST: Point = {
  ...beside(SHOULDER.across, FRONT + SHOULDER.before),
  y: PEDESTAL_HIGH + SHOULDER.up,
};
/** The loose end lies on the stones, so far from there. */
export const LIES: Point = { ...beside(1.05, 2.05), y: 0.06 };
const LIES_FAR = Math.hypot(LIES.x - REST.x, LIES.z - REST.z);

const HANDS_HIGH = handsOf(STILL, 0).y;
/** So far before him his hands are. The more he leans back, the nearer they are. */
export const aheadOf = (part: number): number => handsOf(STILL, part).z;

/** How far he is from the shoulder, and the way that leads away from it, 1 long. `front` is 1 right before the board. */
export function awayFrom({ x, z }: Walker) {
  const far = Math.hypot(x - REST.x, z - REST.z) || 1;
  const awayX = (x - REST.x) / far;
  const awayZ = (z - REST.z) / far;
  return { far, awayX, awayZ, front: seenFromHim({ x: awayX, z: awayZ }).before };
}

/** So far from the shoulder his hands are when the rope is tight and the board leans so far back. */
export function reachAt(lean: number, front: number): number {
  const up = SHOULDER.up * Math.cos(lean) + SHOULDER.before * Math.sin(lean);
  const out = -SHOULDER.up * Math.sin(lean) + SHOULDER.before * (Math.cos(lean) - 1);
  const flat = LONG ** 2 - (PEDESTAL_HIGH + up - HANDS_HIGH) ** 2;
  const along = Math.max(0.5, front);
  return out * along + Math.sqrt(flat - out ** 2 * (1 - along ** 2));
}

/** Does the straight way to the end lead through the pedestal? If it only meets one of its round ends, one slides around it. */
export function isHidden(from: Spot, end: Spot): boolean {
  const here = seenFromHim(from);
  const there = seenFromHim(end);
  const part = here.before / (here.before - there.before);
  return here.before < 0 && Math.abs(here.across + (there.across - here.across) * part) < STRAIGHT;
}

/** One step of the end that nobody holds: it falls down, and the board pulls it back a little. */
export function drop({ x, y, z }: Point): Point {
  const far = Math.hypot(x - REST.x, z - REST.z) || 1;
  const part = 1 + (Math.min(LIES_FAR / far, 1) - 1) * 0.07;
  return {
    x: REST.x + (x - REST.x) * part,
    y: Math.max(LIES.y, y - 0.05),
    z: REST.z + (z - REST.z) * part,
  };
}
