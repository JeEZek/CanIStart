import { expect, test } from 'vitest';
import { STILL } from '../../core/walk.ts';
import { type Drive, isAtDoor, type Roll, rollOn, STANDS, standsAt, tipOf } from './roll.ts';
import { DOOR, FIRST, placeAt } from './track.ts';

const SECOND = 60;
/** More than this in one step would be a jerk. */
const JERK = 0.05;
const NOBODY = { ...STILL, z: 9 };

/** Somebody moves them like this for some seconds. Returns every step of it. */
function play(from: Roll, drive: Drive, seconds: number, visitor = NOBODY): readonly Roll[] {
  const all = [from];
  for (let i = 0; i < seconds * SECOND; i++) all.push(rollOn(all.at(-1) ?? from, drive, visitor));
  return all;
}
const last = (all: readonly Roll[]): Roll => all.at(-1) ?? STANDS;

test('they are heavy: they get faster softly, and roll on for a while when nobody pushes any more', () => {
  const pushed = play(STANDS, 'pushed', 0.7);
  const out = play(last(pushed), 'nobody', 4);
  expect(last(out).speed).toBe(0);
  expect(last(out).way).toBeGreaterThan(last(pushed).way + 1);
  const speeds = [...pushed, ...out].map(({ speed }) => speed);
  const changes = speeds.map((speed, i) => Math.abs(speed - (speeds[i - 1] ?? 0)));
  expect(Math.max(...changes)).toBeLessThan(JERK);
});

test('whoever rides on them gets faster than somebody who pushes', () => {
  expect(last(play(STANDS, 'ridden', 3)).way).toBeGreaterThan(5);
  expect(play(STANDS, 'ridden', 3).some(({ speed }) => speed > 4)).toBe(true);
  expect(play(STANDS, 'pushed', 3).every(({ speed }) => speed < 4)).toBe(true);
});

test('near the door they do not stop any more, tip over and fall back on their wheels', () => {
  const all = play({ ...STANDS, way: DOOR - 0.5, speed: 0.3 }, 'nobody', 2);
  expect(all.some((roll) => tipOf(roll) > 0.05)).toBe(true);
  // Whoever stands on them does not fall through.
  expect(all.every((roll) => standsAt(roll) === roll.way)).toBe(true);
  expect(isAtDoor(last(all))).toBe(true);
  expect(last(all).way).toBe(DOOR);
  // Then nothing moves any more, also not between two steps.
  expect(tipOf(last(all), -1)).toBeCloseTo(0);
});

test('they stop in front of whoever stands in their way', () => {
  const visitor = { ...STILL, ...placeAt(1.5, { aside: 0, out: 1 }) };
  const { way, speed } = last(play(STANDS, 'pushed', 3, visitor));
  expect(way).toBeGreaterThan(0.3);
  expect(way).toBeLessThan(1.2);
  expect(speed).toBe(0);
});

test('pushed back they stop at the end of the wall', () => {
  expect(last(play(STANDS, 'pushed back', 3))).toEqual({ ...STANDS, way: FIRST });
});
