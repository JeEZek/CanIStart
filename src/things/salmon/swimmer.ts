import type { Point } from '../../core/grab.ts';
import { STEP_SECONDS } from '../../core/steps.ts';
import type { Flight } from './flight.ts';
import { mix, steer } from './numbers.ts';
import { awayFrom, between, type Spot, wayTo } from './pool.ts';

/** A slice falls into the water here, and out of the same water a fish leaps to the other place. */
export interface Dive {
  readonly at: Spot;
  readonly to: Spot;
  /** Steps since it has touched the water. Below 0 it has not come down yet. */
  readonly age: number;
}

/** One of those that swim in the lake: first it is a slice of salmon, then a living fish. */
export interface Swimmer extends Point {
  /** Where its nose points, seen from above. 0 is along Z. */
  readonly way: number;
  /** How far its nose points up, and how far it has rolled over to its side. */
  readonly tilt: number;
  readonly roll: number;
  readonly isAlive: boolean;
  /** Its place on the round that it would like to swim. */
  readonly angle: number;
  /** How far it has swum. Its tail follows this. */
  readonly swum: number;
  readonly flight: Flight | null;
  readonly dive: Dive | null;
  /** Steps since it has fallen back into the water. */
  readonly landed: number;
}

interface Swims {
  /** In meters per second. */
  readonly speed: number;
  /** So much it turns in one step. */
  readonly turns?: number;
  /** It looks there and not where it swims. */
  readonly looks?: number;
  /** How deep it swims, and how it lies there. */
  readonly y?: number;
  readonly tilt?: number;
  readonly roll?: number;
}
const SOFTLY = 0.16;
/** Slower than this it keeps its direction, and its tail always moves a little. In meters per step. */
const FLOATS = { below: 0.002, moves: 0.006 };

/** One step towards a place in the water. */
export function swimTo(one: Swimmer, goal: Spot, how: Swims): Swimmer {
  const { speed, turns = 0.12, looks, y = 0, tilt = 0, roll = 0 } = how;
  const far = awayFrom(goal, one);
  const moves = Math.min(far, speed * STEP_SECONDS);
  const ahead = moves > FLOATS.below ? wayTo(one, goal) : one.way;
  return {
    ...one,
    ...between(one, goal, far > 0 ? moves / far : 0),
    y: mix(one.y, y, SOFTLY),
    way: steer(one.way, looks ?? ahead, turns),
    tilt: mix(one.tilt, tilt, SOFTLY),
    roll: mix(one.roll, roll, SOFTLY),
    swum: one.swum + moves + FLOATS.moves,
    landed: one.landed + 1,
  };
}

/** The upper side of a slice is the nice one. So it leans to the camera by this angle, wherever it looks. */
export const showing = (way: number, angle: number): { tilt: number; roll: number } => ({
  tilt: -angle * Math.cos(way),
  roll: angle * Math.sin(way),
});

/** It leaves the water. Somebody throws it, or it leaps by itself. */
export const takeOff = (one: Swimmer, { x, z }: Spot, peak: number, long: number, y = 0) => ({
  ...one,
  flight: { from: { x: one.x, y: one.y, z: one.z }, to: { x, y, z }, peak, long, age: 0 },
});

/** Everyone needs so much room around itself, and gives way softly. */
const ROOM = { wide: 1.25, softly: 0.06 };

/** Nobody swims through anybody else. Number `held` is not in the water, and neither is who flies or dives. */
export function makeRoom(all: readonly Swimmer[], held: number): readonly Swimmer[] {
  const isSwimming = ({ flight, dive }: Swimmer, i: number) => i !== held && !flight && !dive;
  const others = all.filter(isSwimming);
  return all.map((one, i) => {
    if (!isSwimming(one, i)) return one;
    let { x, z } = one;
    for (const other of others) {
      const far = awayFrom(one, other);
      if (far === 0 || far >= ROOM.wide) continue;
      const push = (ROOM.wide / far - 1) * ROOM.softly;
      x += (one.x - other.x) * push;
      z += (one.z - other.z) * push;
    }
    return { ...one, x, z };
  });
}
