import { expect, test } from 'vitest';
import { STILL, type Walker } from '../../core/walk.ts';
import { finish, isRepaired, type Stairs, start, step } from './logic.ts';
import { LONG, touch } from './touch.ts';
import { DOOR, pointFrom, ROUND, spotAt, wayToDoor } from './track.ts';

const AWAY: Walker = { ...STILL, x: 0, z: 9 };

function wait(stairs: Stairs, visitor = AWAY, steps = 300): Stairs {
  for (let i = 0; i < steps; i++) stairs = step(stairs, visitor);
  return stairs;
}

const pointOf = (spot: ReturnType<typeof spotAt>, aside: number, out: number) => {
  const { x, z } = pointFrom(spot, spot.turn, aside, out);
  return [x, z] as const;
};

test('broken: they stand at the blank wall and stay there while nobody touches them', () => {
  expect(isRepaired(start)).toBe(false);
  expect(wait(start).way).toBe(0);
  expect(Math.abs(wayToDoor(start.way))).toBeCloseTo(DOOR);
});

test('being repaired: a push from the left rolls them to the door, from the right away from it', () => {
  const [left, right] = [-0.7, 0.7].map((aside) => {
    const [x, z] = pointOf(spotAt(0), aside, 1);
    return step(start, { ...STILL, x, z });
  });
  expect(left?.way).toBeGreaterThan(0);
  expect(right?.way).toBeLessThan(0);
  expect(left && isRepaired(wait(left, AWAY, 1))).toBe(false);
});

test('whoever runs into them from the front makes them roll to the door', () => {
  const [x, z] = pointOf(spotAt(0), 0, LONG);
  expect(touch(0, { ...STILL, x, z })).toBeGreaterThan(0);
});

test('near the door they click into place, and repaired they stay there', () => {
  const done = wait({ ...start, way: DOOR - 1.2 });
  expect(isRepaired(done)).toBe(true);
  expect(done.way).toBeCloseTo(DOOR);
  const [x, z] = pointOf(spotAt(DOOR), 0.6, 1);
  expect(wait(done, { ...STILL, x, z }).way).toBeCloseTo(DOOR);
  expect(wait({ ...start, way: DOOR - ROUND + 1.2 }).way).toBeCloseTo(DOOR - ROUND);
});

test('Kirill does it himself: from everywhere they get to the door, twice is like once', () => {
  for (const way of [0, -3, DOOR - ROUND / 2]) {
    const done = wait(finish({ ...start, way }));
    expect(isRepaired(done)).toBe(true);
    expect(finish(done)).toBe(done);
  }
});
