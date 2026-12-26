import { describe, expect, test } from 'vitest';
import { shorten } from '../../core/input.ts';
import { type Land, STILL, standAt, type Walker, walk } from '../../core/walk.ts';
import { DOWN_AFTER, moveFriend } from './friend.ts';
import { OBSTACLES } from './index.ts';
import { finish, heightOf, isRepaired, type Stairs, start, step } from './logic.ts';
import { LONG, touch, WIDE } from './touch.ts';
import { DOOR, pointFrom, ROUND, seenFrom, spotAt, wayToDoor } from './track.ts';

const LAND: Land = { heightAt: () => 0, obstacles: OBSTACLES };
const AWAY: Walker = { ...STILL, x: 0, z: 9 };
const A_MINUTE = 3600;

function wait(stairs: Stairs, visitor = AWAY, steps = 300): Stairs {
  for (let i = 0; i < steps; i++) stairs = step(stairs, visitor);
  return stairs;
}

type Aim = (visitor: Walker, stairs: Stairs, moment: number) => readonly [x: number, z: number];

/** Runs with the real rules to where he wants to be. Says after how many seconds it is repaired. */
function play(from: readonly [number, number], aim: Aim, jumps = false): number {
  let visitor = standAt(from[0], from[1], LAND);
  let stairs = start;
  for (let i = 0; i < A_MINUTE; i++) {
    const [x, z] = aim(visitor, stairs, i);
    // Like with the keys: only eight directions.
    const right = Math.abs(x - visitor.x) < 0.25 ? 0 : Math.sign(x - visitor.x);
    const ahead = Math.abs(z - visitor.z) < 0.25 ? 0 : Math.sign(visitor.z - z);
    visitor = walk(visitor, { ...shorten(right, ahead), jump: jumps && i % 90 === 0 }, LAND);
    stairs = step(stairs, visitor);
    if (isRepaired(stairs)) return i / 60;
  }
  return Number.POSITIVE_INFINITY;
}

/** Wants to be where the stairs are and pushes them from behind. `side` -1 is the short way to the door. */
const pushFrom =
  (side: number): Aim =>
  (_visitor, { way }) => {
    const spot = spotAt(way);
    return pointOf(spot, side * 0.5, LONG / 2);
  };
const pointOf = (spot: ReturnType<typeof spotAt>, aside: number, out: number) => {
  const { x, z } = pointFrom(spot, spot.turn, aside, out);
  return [x, z] as const;
};

test('broken: they stand at the blank wall and stay there while nobody touches them', () => {
  expect(isRepaired(start)).toBe(false);
  expect(wait(start).way).toBe(0);
  expect(Math.abs(wayToDoor(start.way))).toBeCloseTo(DOOR);
});

test('being repaired: whoever is wedged between them and the wall gets them to the door', () => {
  // He has come from behind the house, runs along the wall and never lets go of the key.
  const seconds = play([-3.6, -1.2], (visitor) => [visitor.x + 1, visitor.z]);
  expect(seconds).toBeLessThan(6);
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
  expect(touch(0, { ...STILL, x, z }).push).toBeGreaterThan(0);
});

test('near the door they click into place, and repaired they stay there', () => {
  const done = wait({ ...start, way: DOOR - 1.2 });
  expect(isRepaired(done)).toBe(true);
  expect(done.way).toBeCloseTo(DOOR);
  const [x, z] = pointOf(spotAt(DOOR), 0.6, 1);
  expect(wait(done, { ...STILL, x, z }).way).toBeCloseTo(DOOR);
  expect(wait({ ...start, way: DOOR - ROUND + 1.2 }).way).toBeCloseTo(DOOR - ROUND);
});

test('the short way takes seconds, the wrong way around the house works too', () => {
  expect(play([-4, 0], pushFrom(-1))).toBeLessThan(6);
  expect(play([0, 6], pushFrom(1))).toBeLessThan(20);
});

test('on the way back they hop over him, and he does not touch them in the air', () => {
  const [x, z] = pointOf(spotAt(-1), 0.9, 1);
  const inTheWay = { ...STILL, x, z };
  let stairs: Stairs = { ...start, way: -1.3, calm: 100, speed: 1 };
  while (!stairs.hop) stairs = step(stairs, inTheWay);
  expect(stairs.hop.isLast).toBe(false);
  expect(wait(stairs, inTheWay, 11).way).toBeGreaterThan(-1);
  expect(heightOf(wait(stairs, inTheWay, 11))).toBeGreaterThan(1);
  expect(wait(stairs, inTheWay, 40).way).toBeGreaterThan(0.4);
});

test('a jump beside them shakes them a little towards the door, far away it does not', () => {
  const jumpAt = (z: number) =>
    wait(step(step(start, { ...STILL, y: 0.5, z }), { ...STILL, z }), { ...STILL, z }, 60).way;
  expect(jumpAt(2.5)).toBeGreaterThan(0.2);
  expect(jumpAt(9)).toBe(0);
});

test('he never runs through them, whatever he does', () => {
  let deepest = 0;
  play([0, 6], (visitor, { way, hop }, i) => {
    const { aside, out } = seenFrom(spotAt(way), visitor);
    if (!hop && out > 0 && out < LONG) deepest = Math.max(deepest, WIDE / 2 - Math.abs(aside));
    return [Math.sin(i / 70) * 4, Math.cos(i / 47) * 4 - 1.8];
  });
  expect(deepest).toBeLessThan(0.2);
});

describe('by chance', () => {
  const lines = [-1.5, -1, -0.5, 0, 0.5, 1];
  const starts = [-5, -2, 0, 2, 5];
  test.each(lines.flatMap((z) => starts.map((x) => [x, z] as const)))(
    'who comes from %d and runs back and forth at %d repairs it',
    (x, z) => {
      const aim: Aim = (_visitor, _stairs, i) => [Math.floor(i / 114) % 2 ? 3 : -3, z];
      const seconds = play([x, 6], aim, true);
      expect(seconds).toBeLessThan(40);
    },
  );
});

test('Kirill does it himself: from everywhere they get to the door, twice is like once', () => {
  for (const way of [0, -3, DOOR - ROUND / 2]) {
    const done = wait(finish({ ...start, way }));
    expect(isRepaired(done)).toBe(true);
    expect(finish(done)).toBe(done);
  }
});

test('the man leaves the visitor his place', () => {
  const visitor = { ...STILL, x: 0.7, z: 2.7 };
  let man = moveFriend(null, DOWN_AFTER, visitor);
  expect(man).not.toBeNull();
  for (let i = 0; i < 600; i++) man = moveFriend(man, 9, visitor);
  expect(man && Math.hypot(man.x - visitor.x, man.z - visitor.z)).toBeGreaterThan(0.7);
});
