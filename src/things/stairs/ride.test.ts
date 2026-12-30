import { expect, test } from 'vitest';
import { NO_WISH, shorten, type Wish } from '../../core/input.ts';
import { JUMP_SPEED, STILL } from '../../core/walk.ts';
import { floorAt } from './floor.ts';
import { ask, begin, isPushing, type Ride, rideOn } from './ride.ts';
import { type Roll, STANDS } from './roll.ts';
import { DOOR, FIRST, HALF, placeAt } from './track.ts';

const SECOND = 60;
const HOLDS: Wish = { ...NO_WISH, grabs: 'near' };
const AWAY: Wish = { ...NO_WISH, right: -1 };
/** Here he stands when somebody wants him to push. */
const STARTS = { ...STILL, ...placeAt(0, { aside: -1, out: 4 }) };

/** The stairs stay where they are all the time. Returns what he does after so many steps. null: he runs by himself again. */
function play(ride: Ride | null, wish: Wish, steps: number, roll = STANDS): Ride | null {
  for (let i = 0; i < steps && ride; i++) {
    const next = ask(ride, ride.him, wish);
    ride = next && rideOn(next, roll, false);
  }
  return ride;
}

test('he pushes as long as somebody wants it and a moment longer, then his hands let go', () => {
  const ride = play(begin(STARTS, -1), HOLDS, 3 * SECOND);
  expect(ride && isPushing(ride)).toBe(true);
  // So whoever taps pushes too.
  const [soon, later] = [play(ride, NO_WISH, 8), play(ride, NO_WISH, 20)];
  expect(soon && isPushing(soon)).toBe(true);
  expect(later?.stage).toBe('pushes');
  expect(later && isPushing(later)).toBe(false);
  expect(play(ride, NO_WISH, SECOND)).toBeNull();
});

test.each([
  ['comes', 5],
  ['pushes', 2 * SECOND],
])('while he %s, whoever runs away is free at once', (stage, steps) => {
  const ride = play(begin(STARTS, -1), HOLDS, steps);
  expect(ride?.stage).toBe(stage);
  const leaves = play(ride, AWAY, 10);
  expect(leaves?.stage).toBe('lets go');
  expect(leaves?.him.speedX).toBeLessThan(-4);
  expect(play(leaves, AWAY, 1)).toBeNull();
});

test('whoever runs against them pushes too, and a finger that has only moved a little changes nothing', () => {
  const ride = play(begin(STARTS, -1), HOLDS, 2 * SECOND);
  // Along the blank wall to the door.
  const against = play(ride, { ...NO_WISH, ...shorten(1, -1) }, SECOND);
  expect(against && isPushing(against)).toBe(true);
  expect(play(ride, { ...NO_WISH, right: -0.2 }, 20)?.stage).toBe('pushes');
});

test('the end of the wall throws him back', () => {
  const ride = play(begin(STARTS, 1), HOLDS, 2 * SECOND);
  const thrown = ride && rideOn(ride, { ...STANDS, way: FIRST }, true);
  expect(thrown?.stage).toBe('lets go');
  expect(thrown?.him.rise).toBeGreaterThan(1);
  expect(thrown?.him.speedX).toBeGreaterThan(1);
});

test.each([
  ['at the corner', -1, HALF + 0.5, 3, 'hops on'],
  ['on the wrong side', 1, HALF + 0.5, 3, 'pushes'],
  ['while they are still slow', -1, HALF + 0.5, 1, 'pushes'],
  ['before the corner', -1, 0.5, 3, 'pushes'],
  ['shortly before the door', -1, DOOR - 1, 3, 'pushes'],
])('%s: side %d, way %d, speed %d, he %s', (_, side, way, speed, stage) => {
  const ride = play(begin(STARTS, side), HOLDS, 2 * SECOND);
  expect(ride && rideOn(ride, { ...STANDS, way, speed }, false).stage).toBe(stage);
});

test('he rides on the lowest step, and whoever runs away from there hops off', () => {
  const roll = { ...STANDS, way: HALF + 0.5, speed: 3 };
  const ride = play(play(begin(STARTS, -1), HOLDS, 2 * SECOND), HOLDS, SECOND, roll);
  expect(ride?.stage).toBe('rides');
  expect(ride && ride.him.y - floorAt(roll.way, ride.him)).toBeCloseTo(0, 1);
  expect(play(ride, AWAY, 10, roll)?.him.rise).toBeGreaterThan(2);
});

/** They have just come to the door. */
const AT_DOOR: Roll = { ...STANDS, arrival: { from: DOOR, high: 0, tips: 0, steps: 0 } };

test('on the blanket he sits for a moment, and then he may run or jump away', () => {
  const runs = { ...NO_WISH, right: 1 };
  const jumps = { ...NO_WISH, jump: true };
  const lands = play(play(begin(STARTS, -1), HOLDS, 2 * SECOND), runs, 50, AT_DOOR);
  expect(lands?.stage).toBe('sits');
  for (const wish of [runs, jumps]) expect(play(lands, wish, 25, AT_DOOR)?.stage).toBe('sits');
  expect(play(lands, runs, 40, AT_DOOR)).toBeNull();
  const later = play(lands, NO_WISH, 70, AT_DOOR);
  expect(play(later, jumps, 1, AT_DOOR)?.him.rise).toBe(JUMP_SPEED);
});

test('if they get to the door before he has reached them, he does not fly', () => {
  expect(play(begin(STARTS, -1), HOLDS, 1, AT_DOOR)?.stage).toBe('lets go');
});

test('the story may take him away', () => {
  expect(ask(begin(STARTS, -1), { ...STILL, x: 9 }, HOLDS)).toBeNull();
});
