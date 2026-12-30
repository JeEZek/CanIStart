import type { Point } from '../../core/grab.ts';
import type { Wish } from '../../core/input.ts';
import type { Walker } from '../../core/walk.ts';
import { type HeightAt, onRound, type Spot } from './pool.ts';
import type { Swimmer } from './swimmer.ts';
import type { Burst } from './water.ts';

const SLICES = 4;

export type Moment =
  /** One leap to the slice. */
  | 'dashes'
  /** Both hands below it, and up it goes. */
  | 'scoops'
  /** He looks after it. */
  | 'looks'
  /** The water of the splash has reached him. */
  | 'ducks'
  | 'cheers';

/** What the lake does with him while he throws a slice. */
export interface Throw {
  readonly moment: Moment;
  /** Steps since the moment began. */
  readonly age: number;
  readonly walker: Walker;
  /** First he leaps from here to there, then he looks there. */
  readonly from: Point;
  readonly to: Spot;
}

export interface Lake {
  /** Null: he runs around himself. */
  readonly him: Throw | null;
  readonly fish: readonly Swimmer[];
  /** The slice that he would take now, or that he has in his hands. */
  readonly target: number;
  /** The youngest ones first. */
  readonly bursts: readonly Burst[];
  /** Steps since the last fish has come out of the water. 0: not yet. */
  readonly joy: number;
  /** Here they leap together, and they come from this side. */
  readonly middle: Spot;
  readonly side: number;
  readonly isDone: boolean;
  /** For so many steps drops still fall from him. */
  readonly wet: number;
  /** He is so far away that nobody sees the fish. */
  readonly isSmall: boolean;
  /** How fast he went up or fell one step ago. */
  readonly rise: number;
  readonly steps: number;
}

/** What comes from outside in every step. */
export interface Input {
  readonly visitor: Walker;
  readonly isHeld: boolean;
  readonly wish: Wish;
  readonly heightAt: HeightAt;
}

function createSlice(_: unknown, i: number): Swimmer {
  const angle = (i / SLICES) * Math.PI * 2 + 0.5;
  return {
    ...onRound(angle, false),
    y: 0,
    way: angle + Math.PI / 2,
    tilt: 0,
    roll: 0,
    isAlive: false,
    angle,
    swum: angle * 5,
    flight: null,
    dive: null,
    landed: Number.POSITIVE_INFINITY,
  };
}

export const start: Lake = {
  him: null,
  fish: Array.from({ length: SLICES }, createSlice),
  target: -1,
  bursts: [],
  joy: 0,
  middle: { x: 2, z: -1 },
  side: 1,
  isDone: false,
  wet: 0,
  isSmall: false,
  rise: 0,
  steps: 0,
};

/** The number of the slice that he leaps to or has in his hands, or -1. */
export const heldBy = ({ him, target }: Lake): number =>
  him?.moment === 'dashes' || him?.moment === 'scoops' ? target : -1;
