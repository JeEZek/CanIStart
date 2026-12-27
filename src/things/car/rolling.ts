import { STEP_SECONDS } from '../../core/steps.ts';
import { isInItsRoom, LIMIT, type Spot, seenFrom, standAt } from './road.ts';

/** Half of a wheel from one flat side to the other. */
export const WHEEL = 0.42;
const CIRCLE = { corner: 0, quarter: 0.66 };
/**
 * The wheels from square to round, one for every tyre in the file: half of the angle that a flat side takes, in degrees,
 * and how far the car gets with a quarter turn.
 */
const WHEELS = [
  { corner: 45, quarter: 0.84 },
  { corner: 37, quarter: 0.78 },
  { corner: 30.3, quarter: 0.74 },
  { corner: 22.5, quarter: 0.7 },
  { corner: 15, quarter: 0.68 },
  { corner: 11.25, quarter: 0.67 },
  CIRCLE,
];
export const ROUND = WHEELS.length - 1;
/** With all his strength he is just strong enough for a square wheel, which is 1. And so slowly the heavy car gives way. */
const STRENGTH = 1.045;
const HASTE = 12;
/** What the road takes from the speed all the time, and what a flat side takes when it hits the road. */
const RUBS = 2;
const HITS = 0.92;

/** How the wheels stand and turn. */
export interface Rolling {
  /** How far the car has come along the road. */
  readonly way: number;
  /** Quarter turns that the wheels have made, to the right. With whole ones they lie on a flat side. */
  readonly rolled: number;
  /** Quarter turns per second. */
  readonly speed: number;
  /** How often their corners were ground off. */
  readonly grinds: number;
  /** How hard the car has just hit the road. */
  readonly hit: number;
}

const wheelOf = (grinds: number) => WHEELS[grinds] ?? CIRCLE;
/** So far the car gets when its wheels turn so many quarters. */
export const wayOf = (quarters: number, grinds: number): number =>
  quarters * wheelOf(grinds).quarter;

/** How hard it is to get over a corner, from 1 for square wheels to 0 for round ones. */
const heaviness = (grinds: number): number => 1 - (grinds / ROUND) ** 3;

/** So much higher the axles are while the wheels stand on their corners. */
export function highOf({ rolled, grinds }: Rolling): number {
  const corner = (wheelOf(grinds).corner * Math.PI) / 180;
  const turned = Math.abs(rolled - Math.round(rolled)) * (Math.PI / 2);
  return Math.max(0, WHEEL * (Math.cos(turned - corner) / Math.cos(corner) - 1));
}

/**
 * One step of the wheels. `pull` from -1 to 1 says how hard somebody pulls, to the left or to the right.
 * Up to the corners it is hard, behind them the car falls by itself. The corners break once when it stands on them,
 * and once more when it crashes down.
 */
export function roll(before: Rolling, pull: number, visitor: Spot): Rolling {
  const { grinds } = before;
  const heavy = heaviness(grinds);
  const climbs = heavy * Math.sin(before.rolled * Math.PI * 2);
  const gains = (pull * STRENGTH - climbs) * HASTE - before.speed * RUBS;
  const speed = before.speed + gains * STEP_SECONDS;
  const rolled = before.rolled + speed * STEP_SECONDS;
  const way = Math.min(LIMIT, Math.max(-LIMIT, before.way + wayOf(speed * STEP_SECONDS, grinds)));
  // It never rolls over somebody who stands before it.
  if (isInItsRoom(seenFrom(standAt(way), visitor))) return { ...before, speed: 0, hit: 0 };
  const isOnCorner = Math.round(rolled) !== Math.round(before.rolled);
  const isDown = Math.floor(rolled) !== Math.floor(before.rolled);
  const hit = isDown ? speed * heavy : 0;
  const isGround = grinds % 2 ? isDown : isOnCorner;
  return { way, rolled, speed: speed - hit * HITS, grinds: grinds + Number(isGround), hit };
}
