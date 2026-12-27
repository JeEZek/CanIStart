import { describe, expect, test } from 'vitest';
import { EMPTY_HANDS, type Grasp, handle } from '../../core/grab.ts';
import { shorten } from '../../core/input.ts';
import { type Land, STILL, standAt, type Walker, walk } from '../../core/walk.ts';
import { floorAt } from './floor.ts';
import { DOWN_AFTER, moveFriend } from './friend.ts';
import { OBSTACLES } from './index.ts';
import { gripOf, isRepaired, type Stairs, start, step } from './logic.ts';
import { LONG, touch, WIDE } from './touch.ts';
import { DOOR, pointFrom, RAIL, ROUND, seenFrom, spotAt, wayToDoor } from './track.ts';

type Keys = readonly [right: number, ahead: number, space?: boolean];

interface Moment {
  readonly stairs: Stairs;
  readonly visitor: Walker;
  readonly grasp: Grasp;
}

const landOf = (isRepaired: boolean): Land => ({
  heightAt: (x, z) => Math.max(0, floorAt(isRepaired, { x, z })),
  obstacles: OBSTACLES,
});
const LAND = landOf(false);
const AWAY: Walker = { ...STILL, x: 0, z: 9 };
const A_MINUTE = 3600;

function wait(stairs: Stairs, visitor = AWAY, steps = 300): Stairs {
  for (let i = 0; i < steps; i++) stairs = step(stairs, visitor, false);
  return stairs;
}

type Aim = (visitor: Walker, stairs: Stairs, moment: number) => readonly [x: number, z: number];

/** Runs with the real rules to where he wants to be. Says after how many seconds it is repaired. */
function push(from: readonly [number, number], aim: Aim, jumps = false): number {
  let visitor = standAt(from[0], from[1], LAND);
  let stairs = start;
  for (let i = 0; i < A_MINUTE; i++) {
    const [x, z] = aim(visitor, stairs, i);
    // Like with the keys: only eight directions.
    const right = Math.abs(x - visitor.x) < 0.25 ? 0 : Math.sign(x - visitor.x);
    const ahead = Math.abs(z - visitor.z) < 0.25 ? 0 : Math.sign(visitor.z - z);
    visitor = walk(visitor, { ...shorten(right, ahead), jump: jumps && i % 90 === 0 }, LAND);
    stairs = step(stairs, visitor, false);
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

test('being repaired: a push from the left rolls them to the door, from the right away from it', () => {
  const [left, right] = [-0.7, 0.7].map((aside) => {
    const [x, z] = pointOf(spotAt(0), aside, 1);
    return step(start, { ...STILL, x, z }, false);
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

test('the short way takes seconds, the wrong way around the house works too', () => {
  expect(push([-4, 0], pushFrom(-1))).toBeLessThan(6);
  expect(push([0, 6], pushFrom(1))).toBeLessThan(20);
});

test('he never runs through them, whatever he does', () => {
  let deepest = 0;
  push([0, 6], (visitor, { way, hop }, i) => {
    const { aside, out } = seenFrom(spotAt(way), visitor);
    if (!hop && out > 0 && out < LONG) deepest = Math.max(deepest, WIDE / 2 - Math.abs(aside));
    return [Math.sin(i / 70) * 4, Math.cos(i / 47) * 4 - 1.8];
  });
  expect(deepest).toBeLessThan(0.2);
});

const arrive = (x: number, z: number, stairs = start): Moment => ({
  stairs,
  visitor: standAt(x, z, LAND),
  grasp: EMPTY_HANDS,
});

/** Somebody with the real rules of running and grabbing. Returns every moment of it. */
function play(first: Moment, keysAt: (now: Moment, i: number) => Keys, seconds = 15) {
  const all: [Moment, ...Moment[]] = [first];
  for (let i = 0, now = first; i < seconds * 60; i++) {
    const [right, ahead, space] = keysAt(now, i);
    const wish = { ...shorten(right, ahead), jump: i % 60 === 0 };
    const asked = space ? { ...wish, grabs: 'near' as const } : wish;
    const handled = handle(now.grasp, now.visitor, asked, gripOf(now.stairs));
    const visitor = walk(handled.walker, handled.wish, LAND);
    const { grasp } = handled;
    now = { stairs: step(now.stairs, visitor, grasp.isHolding), visitor, grasp };
    all.push(now);
  }
  return all;
}

/** Holds space all the time, and as soon as he has a rail he runs. */
const pull =
  (right: number, ahead: number) =>
  ({ grasp }: Moment): Keys =>
    grasp.isHolding ? [right, ahead, true] : [0, 0, true];
const last = (all: readonly [Moment, ...Moment[]]): Moment => all.at(-1) ?? all[0];
const wayOf = ({ stairs }: Moment) => stairs.way;
/** After so many steps it is repaired, -1 never. */
const repairedAfter = (all: readonly Moment[]) => all.findIndex(({ stairs }) => isRepaired(stairs));

test('whoever only holds a rail does not move them', () => {
  const now = last(play(arrive(0, 3), pull(0, 0)));
  expect(now.grasp.isHolding).toBe(true);
  expect(wayOf(now)).toBe(0);
});

describe('being repaired: he takes a rail and runs to the right or towards the camera', () => {
  const ways = [
    [1, 0],
    [1, -1],
    [0, -1],
  ] as const;
  const starts = [
    [0, 3],
    [1.2, 1.5],
    [-2, 3.5],
    [-5, 2],
  ] as const;
  test.each(starts.flatMap((from) => ways.map((way) => [...from, ...way] as const)))(
    'from %d, %d with the keys %d, %d',
    (x, z, right, ahead) => {
      const all = play(arrive(x, z), pull(right, ahead));
      const done = repairedAfter(all);
      expect(done).toBeGreaterThan(180);
      expect(done).toBeLessThan(600);
      expect(wayOf(last(all))).toBeCloseTo(DOOR);
      // Only the last jump throws him over.
      expect(all.findIndex(({ grasp }) => grasp.fallen > 0)).toBeGreaterThan(done - 30);
    },
  );
});

test('let go in the middle they stay there, the rail swings back, and later he goes on', () => {
  const middle = last(play(arrive(0, 3), pull(1, 0), 2.5));
  const gone = last(play(middle, () => [1, -1], 3));
  expect(wayOf(gone)).toBeGreaterThan(1);
  expect(wayOf(gone)).toBeLessThan(wayOf(middle) + 1);
  const grip = gripOf(gone.stairs);
  expect(grip?.at.x).toBeCloseTo(grip?.root.x ?? 0, 1);
  expect(grip?.at.y).toBeCloseTo(RAIL.high, 1);
  expect(repairedAfter(play(arrive(1, 4, gone.stairs), pull(1, 0)))).toBeGreaterThan(0);
});

test('the man leaves the visitor his place', () => {
  const visitor = { ...STILL, x: 0.7, z: 2.7 };
  let man = moveFriend(null, DOWN_AFTER, visitor);
  expect(man).not.toBeNull();
  for (let i = 0; i < 600; i++) man = moveFriend(man, 9, visitor);
  expect(man && Math.hypot(man.x - visitor.x, man.z - visitor.z)).toBeGreaterThan(0.7);
});
