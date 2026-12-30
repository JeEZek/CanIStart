import { expect, test } from 'vitest';
import { NO_WISH, shorten, type Wish } from '../../core/input.ts';
import { STILL } from '../../core/walk.ts';
import { ask, begin, isPushing, type Ride, rideOn } from './ride.ts';
import { STANDS } from './roll.ts';
import { FIRST, placeAt } from './track.ts';

const SECOND = 60;
const HOLDS: Wish = { ...NO_WISH, grabs: 'near' };
const AWAY: Wish = { ...NO_WISH, right: -1 };
/** Here he stands when somebody wants him to push. */
const STARTS = { ...STILL, ...placeAt(0, { aside: -1, out: 4 }) };

/** The stairs stand still all the time. Returns what he does after so many steps. null: he runs by himself again. */
function play(ride: Ride | null, wish: Wish, steps: number): Ride | null {
  for (let i = 0; i < steps && ride; i++) {
    const next = ask(ride, ride.him, wish);
    ride = next && rideOn(next, STANDS, false);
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

test('the story may take him away', () => {
  expect(ask(begin(STARTS, -1), { ...STILL, x: 9 }, HOLDS)).toBeNull();
});
