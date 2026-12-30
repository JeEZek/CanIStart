import { describe, expect, test } from 'vitest';
import { NO_WISH, shorten } from '../../core/input.ts';
import { type Land, STILL, standAt, type Walker, walk } from '../../core/walk.ts';
import { floorAt, isOnRoof, ROOF } from './floor.ts';
import { moveFriend, TOP } from './friend.ts';
import { finish, isRepaired, type Stairs, start, step } from './logic.ts';
import { AFTER_IT, OBSTACLES } from './obstacles.ts';
import { begin } from './ride.ts';
import { heightOf } from './roll.ts';
import { DOOR, FIRST, HOUSE, LONG, pointFrom, spotAt } from './track.ts';

const landAt = (way: number): Land => ({
  heightAt: (x, z) => Math.max(0, floorAt(way, { x, z })),
  obstacles: way === DOOR ? AFTER_IT : OBSTACLES,
});
const LAND = landAt(DOOR);
const DOOR_SPOT = spotAt(DOOR);

/** In front of the lowest step, `aside` from its middle. */
function atFoot(aside: number, way = DOOR): Walker {
  const spot = spotAt(way);
  const { x, z } = pointFrom(spot, spot.turn, aside, 3.2);
  return standAt(x, z, LAND);
}

function run(
  visitor: Walker,
  right: number,
  ahead: number,
  steps: number,
  jump = false,
  land = LAND,
): Walker {
  for (let i = 0; i < steps; i++) visitor = walk(visitor, { ...shorten(right, ahead), jump }, land);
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
    // A railing goes around the roof. He comes down again through the gate, over the stairs.
    const down = run(roof, 1, -1, 90);
    expect(down.y).toBe(0);
  });

  test('he can jump down over the railing, and before that nobody gets over it', () => {
    const jumpsOver = (obstacles: typeof OBSTACLES) => {
      const land = { ...LAND, obstacles };
      const roof = { ...standAt(HOUSE.x, HOUSE.z, land), y: ROOF };
      return run(run(roof, -1, -1, 60, true, land), -1, -1, 60, false, land);
    };
    expect(isOnRoof(jumpsOver(OBSTACLES))).toBe(true);
    expect(jumpsOver(AFTER_IT).y).toBe(0);
  });

  test('the lowest step is low enough, also where the ground falls away', () => {
    const { x, z } = pointFrom(DOOR_SPOT, DOOR_SPOT.turn, 0, LONG - 0.01);
    expect(floorAt(DOOR, { x, z })).toBeLessThan(0.36);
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

test('the man runs around the house to see him on the roof, and back again', () => {
  const roof = { ...STILL, x: HOUSE.x, y: ROOF, z: HOUSE.z };
  let man = moveFriend(null, 9, STILL);
  let nearest = Number.POSITIVE_INFINITY;
  for (let i = 0; i < 300; i++) {
    man = moveFriend(man, 9, roof, true);
    if (i > 60 && man) nearest = Math.min(nearest, Math.hypot(man.x - HOUSE.x, man.z - HOUSE.z));
  }
  expect(man?.isHome).toBe(true);
  expect(man?.z).toBeLessThan(HOUSE.z);
  expect(nearest).toBeGreaterThan(2);
  for (let i = 0; i < 600; i++) man = moveFriend(man, 9, { ...STILL, z: 9 });
  expect(man?.isHome).toBe(true);
  expect(man?.x).toBeGreaterThan(3);
});

test('at the blank wall one can climb them too, but from there nobody gets on the roof', () => {
  const land = landAt(0);
  const up = run(atFoot(0, 0), 1, 1, 90, false, land);
  expect(up.y).toBeCloseTo(TOP);
  expect(run(up, 1, 1, 90, true, land).y).toBeLessThan(ROOF);
});

test('below the door there are only flowers until the stairs stand there, and nobody stands on them in the air', () => {
  const foot = pointFrom(DOOR_SPOT, DOOR_SPOT.turn, 0, 1);
  for (const way of [0, null]) expect(floorAt(way, foot)).toBeLessThan(0.2);
  expect(floorAt(DOOR, foot)).toBeGreaterThan(1);
  expect(floorAt(0, HOUSE)).toBe(ROOF);
});

describe('Kirill does it himself', () => {
  const at = (way: number): Stairs => ({ ...start, roll: { ...start.roll, way } });
  const states: readonly Stairs[] = [
    start,
    at(FIRST),
    at(DOOR / 2),
    { ...start, strain: 1, roll: { ...start.roll, speed: 2 }, ride: begin(STILL, -1) },
  ];
  test.each(states)('they hop to the door at once and stay there', (stairs) => {
    let done = finish(stairs);
    // Whoever has pushed them is free again.
    expect(done.ride).toBeNull();
    expect(finish(done)).toBe(done);
    for (let i = 0; i < 25; i++) done = step(done, STILL, NO_WISH);
    expect(isRepaired(done)).toBe(true);
    const { x, z } = spotAt(done.roll.way);
    expect(x).toBeCloseTo(DOOR_SPOT.x);
    expect(z).toBeCloseTo(DOOR_SPOT.z);
    // From now on nothing moves any more, also not between two steps.
    expect(heightOf(done.roll, -1)).toBeCloseTo(0);
    expect(finish(done)).toBe(done);
  });
});
