import { describe, expect, test } from 'vitest';
import { shorten } from '../../core/input.ts';
import { type Land, STILL, standAt, type Walker, walk } from '../../core/walk.ts';
import { floorAt, isOnRoof, ROOF } from './floor.ts';
import { TOP } from './friend.ts';
import { OBSTACLES } from './index.ts';
import { finish, heightOf, isRepaired, type Stairs, start, step } from './logic.ts';
import { LONG } from './touch.ts';
import { DOOR, HOUSE, pointFrom, ROUND, spotAt } from './track.ts';

const LAND: Land = {
  heightAt: (x, z) => Math.max(0, floorAt(true, { x, z })),
  obstacles: OBSTACLES,
};
const DOOR_SPOT = spotAt(DOOR);

/** In front of the lowest step, `aside` from its middle. */
function atFoot(aside: number): Walker {
  const { x, z } = pointFrom(DOOR_SPOT, DOOR_SPOT.turn, aside, 3.2);
  return standAt(x, z, LAND);
}

function run(visitor: Walker, right: number, ahead: number, steps: number, jump = false): Walker {
  for (let i = 0; i < steps; i++) visitor = walk(visitor, { ...shorten(right, ahead), jump }, LAND);
  return visitor;
}

describe('once the stairs stand at the door', () => {
  test.each([-0.6, -0.4, 0, 0.4, 0.6])(
    'he runs up to the platform, %d from the middle',
    (aside) => {
      const up = run(atFoot(aside), -1, 1, 90);
      expect(up.y).toBeCloseTo(TOP);
      expect(isOnRoof(up)).toBe(false);
    },
  );

  test.each([-0.4, 0, 0.4])('from there one jump brings him onto the roof, %d aside', (aside) => {
    const roof = run(run(run(atFoot(aside), -1, 1, 90), -1, 1, 1, true), -1, 1, 45);
    expect(roof.y).toBeCloseTo(ROOF);
    expect(isOnRoof(roof)).toBe(true);
    const down = run(roof, 0, 1, 90);
    expect(down.y).toBe(0);
  });

  test('the lowest step is low enough, also where the ground falls away', () => {
    const { x, z } = pointFrom(DOOR_SPOT, DOOR_SPOT.turn, 0, LONG - 0.01);
    expect(floorAt(true, { x, z })).toBeLessThan(0.36);
  });

  test('without a jump he does not get in from any side', () => {
    for (const [x, z, right, ahead] of [
      [-4, -1.8, 1, 0],
      [0, 3, 0, 1],
      [0, -6, 0, -1],
      [4, -3.5, -1, 0],
    ] as const)
      expect(run(standAt(x, z, LAND), right, ahead, 120).y).toBeLessThan(TOP);
  });
});

test('before that there is no way up, only flowers', () => {
  const foot = pointFrom(DOOR_SPOT, DOOR_SPOT.turn, 0, 1);
  expect(floorAt(false, foot)).toBeLessThan(0.2);
  expect(floorAt(true, foot)).toBeGreaterThan(1);
  expect(floorAt(false, HOUSE)).toBe(ROOF);
});

describe('Kirill does it himself', () => {
  const hopping: Stairs = {
    ...start,
    way: 1,
    hop: { from: 1, to: 3, high: 1, steps: 5, isLast: false },
  };
  const states: readonly Stairs[] = [
    start,
    { ...start, way: -3, speed: -4 },
    { ...start, way: DOOR - ROUND / 2 },
    hopping,
  ];
  test.each(states)('they hop to the door at once and stay there', (stairs) => {
    let done = finish(stairs);
    expect(finish(done)).toBe(done);
    for (let i = 0; i < 25; i++) done = step(done, STILL);
    expect(isRepaired(done)).toBe(true);
    const { x, z } = spotAt(done.way);
    expect(x).toBeCloseTo(DOOR_SPOT.x);
    expect(z).toBeCloseTo(DOOR_SPOT.z);
    expect(heightOf(done)).toBeCloseTo(0);
    expect(finish(done)).toBe(done);
  });
});
