import { describe, expect, test } from 'vitest';
import { EMPTY_HANDS, type Grasp, handle } from '../../core/grab.ts';
import { shorten } from '../../core/input.ts';
import { STILL, standAt, type Walker, walk } from '../../core/walk.ts';
import { floorAt } from './floor.ts';
import { DOWN_AFTER, moveFriend } from './friend.ts';
import { gripOf, isRepaired, type Stairs, start, step } from './logic.ts';
import { OBSTACLES } from './obstacles.ts';
import { standsAt } from './roll.ts';
import { DOOR, FIRST, RAIL } from './track.ts';

type Keys = readonly [right: number, ahead: number, space?: boolean];

interface Moment {
  readonly stairs: Stairs;
  readonly visitor: Walker;
  readonly grasp: Grasp;
}

const landOf = ({ roll }: Stairs) => ({
  heightAt: (x: number, z: number) => Math.max(0, floorAt(standsAt(roll), { x, z })),
  obstacles: OBSTACLES,
});

const arrive = (x: number, z: number, stairs = start): Moment => ({
  stairs,
  visitor: standAt(x, z, landOf(stairs)),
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
    const visitor = walk(handled.walker, handled.wish, landOf(now.stairs));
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
const wayOf = ({ stairs }: Moment) => stairs.roll.way;
/** After so many steps it is repaired, -1 never. */
const repairedAfter = (all: readonly Moment[]) => all.findIndex(({ stairs }) => isRepaired(stairs));

test('broken: they stand at the blank wall and stay there while nobody touches them', () => {
  const now = last(play(arrive(0, 9), () => [0, 0]));
  expect(isRepaired(now.stairs)).toBe(false);
  expect(wayOf(now)).toBe(0);
});

test('running into them, climbing up and jumping around change nothing, they only wobble', () => {
  const all = play(arrive(-2, 3), ({ visitor: { x, z } }, i) => {
    const [toX, toZ] = [Math.sin(i / 50) * 2 - 2, Math.cos(i / 31) * 2];
    return [Math.sign(toX - x), Math.sign(z - toZ)];
  });
  expect(all.every((now) => wayOf(now) === 0)).toBe(true);
  expect(Math.max(...all.map(({ stairs }) => Math.abs(stairs.lean.at.x)))).toBeGreaterThan(0.02);
});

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
    [-4, -0.5],
    // From up there he sees that they lead nowhere.
    [-1.5, -0.2],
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

test('they come with one jerk after the other and never roll back', () => {
  const all = play(arrive(0, 3), pull(1, 0));
  const moves = all.slice(0, repairedAfter(all)).map(({ stairs }) => stairs.roll.moved);
  expect(Math.min(...moves)).toBe(0);
  const jerks = moves.filter((moved, i) => moved > 0 && moves[i - 1] === 0);
  expect(jerks.length).toBeGreaterThan(3);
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

test('pulled to the left they roll to the end of the wall, and there the rail slips out of his hands', () => {
  const all = play(arrive(-2, 3.5), pull(-1, 0));
  expect(wayOf(last(all))).toBeCloseTo(FIRST);
  expect(all.some(({ stairs }) => stairs.hasSlipped)).toBe(true);
  expect(all.every(({ grasp }) => grasp.fallen === 0)).toBe(true);
  expect(repairedAfter(play(last(all), pull(1, 0)))).toBeGreaterThan(0);
});

test.each([1, 2, 3, 4, 5, 6, 7, 8])(
  'whatever somebody has done before, he can walk away and repair it: %d',
  (seed) => {
    let dice = seed;
    let keys: Keys = [0, 0];
    const chaos = (_: Moment, i: number): Keys => {
      if (i % 40 > 0) return keys;
      dice = (dice * 48271) % 2147483647;
      keys = [(dice % 3) - 1, ((dice >> 4) % 3) - 1, dice % 7 > 1];
      return keys;
    };
    const now = last(play(arrive(0, 3), chaos, 30));
    const { x, z } = now.visitor;
    const ways: readonly Keys[] = [
      [1, 0],
      [0, 1],
      [-1, 0],
      [0, -1],
    ];
    const runs = ways.map((way) => last(play(now, () => way, 2)).visitor);
    expect(Math.max(...runs.map((to) => Math.hypot(to.x - x, to.z - z)))).toBeGreaterThan(2);
    expect(repairedAfter(play(arrive(0, 3, now.stairs), pull(1, 0)))).toBeGreaterThan(-1);
  },
);

test('the man leaves the visitor his place', () => {
  const visitor = { ...STILL, x: 3.2, z: 0.4 };
  let man = moveFriend(null, DOWN_AFTER, visitor);
  expect(man).not.toBeNull();
  for (let i = 0; i < 600; i++) man = moveFriend(man, 9, visitor);
  expect(man && Math.hypot(man.x - visitor.x, man.z - visitor.z)).toBeGreaterThan(0.7);
});
