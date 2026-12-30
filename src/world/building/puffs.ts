import { dice } from '../dice.ts';
import { heightAt, type Point, START } from '../map.ts';
import { LANDS_AT } from './arrival.ts';
import { HOUSES_AT, reaches } from './arrow.ts';
import { RUNS_AT } from './clock.ts';

/** One small cloud of dust. */
export interface Puff {
  /** When it comes, and how long one sees it. */
  readonly at: number;
  readonly long: number;
  readonly x: number;
  readonly y: number;
  readonly z: number;
  /** So far it flies. */
  readonly outX: number;
  readonly outZ: number;
  readonly up: number;
  readonly size: number;
  /** How much of it one sees at most. */
  readonly thick: number;
}

/** From the first number up to the sum of both. */
type Range = readonly [least: number, more: number];
interface Burst {
  readonly at: number;
  readonly place: Point;
  /** So high above the ground it begins, and so far around the middle. */
  readonly high: number;
  readonly around: number;
  readonly count: number;
  readonly long: Range;
  readonly quick: Range;
  readonly up: Range;
  readonly size: Range;
  readonly thick: number;
}

const roll = dice(5150);
const between = ([least, more]: Range) => least + roll() * more;
const times = ([least, more]: Range, factor: number): Range => [least * factor, more * factor];

/** Something hits the ground, and dust flies to all sides. */
function burst({ at, place, high, around, count, thick, ...one }: Burst): Puff[] {
  const y = heightAt(place.x, place.z) + high;
  return Array.from({ length: count }, (_, i) => {
    const angle = (i / count) * Math.PI * 2 + roll();
    const [right, near] = [Math.sin(angle), Math.cos(angle)];
    const long = between(one.long);
    const out = between(one.quick) * long;
    return {
      at,
      long,
      x: place.x + right * around,
      y,
      z: place.z + near * around,
      outX: right * out,
      outZ: near * out,
      up: between(one.up),
      size: between(one.size),
      thick,
    };
  });
}

/** `heavy` is 1 for a house. */
const thud = (at: number, place: Point, heavy: number): Puff[] =>
  burst({
    at,
    place,
    high: 0.4,
    around: 1.2,
    count: Math.round(7 + 9 * heavy),
    long: [0.4, 0.45],
    quick: times([5, 5], 0.6 + 0.9 * heavy),
    up: [0.6, 1.6],
    size: times([1.2, 1.2], 0.5 + 0.8 * heavy),
    thick: 0.75,
  });

/** All the dust of the building: under every house, under all `things`, and around the visitor when he falls on the road. */
export const planDust = (things: readonly Point[]): Puff[] => [
  ...HOUSES_AT.flatMap((place) => thud(reaches('houses', place), place, 1)),
  ...things.flatMap((place) => thud(reaches('things', place), place, 0.5)),
  ...burst({
    at: RUNS_AT + LANDS_AT,
    place: START,
    high: 0.16,
    around: 0.2,
    count: 26,
    long: [0.4, 0.4],
    quick: [1.6, 2.2],
    up: [0.1, 0.35],
    size: [0.2, 0.26],
    thick: 0.8,
  }),
];
