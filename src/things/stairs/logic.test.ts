import { describe, expect, test } from 'vitest';
import { EMPTY_HANDS, type Grasp, handle } from '../../core/grab.ts';
import { shorten } from '../../core/input.ts';
import { standAt, type Walker, walk } from '../../core/walk.ts';
import { floorAt } from './floor.ts';
import { actOf, gripOf, isRepaired, type Stairs, start, step } from './logic.ts';
import { OBSTACLES } from './obstacles.ts';
import { standsAt } from './roll.ts';
import { PUSH_HERE } from './texts.ts';
import { DOOR, FIRST } from './track.ts';

type Keys = readonly [right: number, ahead: number, space?: boolean];

interface Moment {
  readonly stairs: Stairs;
  readonly visitor: Walker;
  readonly grasp: Grasp;
}
type Film = readonly [Moment, ...Moment[]];

const SECOND = 60;
/** Nothing moves him farther than this in one step, neither the stairs nor whatever he runs into. */
const LEAP = 0.15;

const landOf = ({ roll }: Stairs) => ({
  heightAt: (x: number, z: number) => Math.max(0, floorAt(standsAt(roll), { x, z })),
  obstacles: OBSTACLES,
});

const arrive = (x: number, z: number, stairs = start): Moment => ({
  stairs,
  visitor: standAt(x, z, landOf(stairs)),
  grasp: EMPTY_HANDS,
});

/** Somebody with the real rules of running, grabbing and being taken along. Returns every moment of it. */
function play(first: Moment, keysAt: (now: Moment, i: number) => Keys, seconds = 8): Film {
  const all: [Moment, ...Moment[]] = [first];
  let isDown = false;
  for (let i = 0, now = first; i < seconds * SECOND; i++) {
    const [right, ahead, space = false] = keysAt(now, i);
    const wish = { ...shorten(right, ahead), jump: space && !isDown };
    const asked = space ? { ...wish, grabs: 'near' as const } : wish;
    isDown = space;
    const act = actOf(now.stairs);
    const handled = handle(now.grasp, now.visitor, asked, gripOf(now.stairs));
    const visitor = act ? act.walker : walk(handled.walker, handled.wish, landOf(now.stairs));
    const grasp = act ? EMPTY_HANDS : handled.grasp;
    now = { stairs: step(now.stairs, visitor, asked), visitor, grasp };
    all.push(now);
  }
  return all;
}

/** In the first moment he only stands there. */
const holdsSpace = (_: Moment, i: number): Keys => [0, 0, i > 0];
const last = (all: Film): Moment => all.at(-1) ?? all[0];
const wayOf = ({ stairs }: Moment) => stairs.roll.way;
const stageOf = ({ stairs }: Moment) => stairs.ride?.stage;
const stagesOf = (all: Film) =>
  all.map(stageOf).filter((stage, i, list) => stage && stage !== list[i - 1]);
/** After so many steps it is repaired, -1 never. */
const repairedAfter = (all: Film) => all.findIndex(({ stairs }) => isRepaired(stairs));

/** Nothing puts him from one place to another in one step, and nobody runs through the stairs. */
function expectSmooth(all: Film): void {
  all.slice(1).forEach(({ visitor, stairs, stairs: { ride } }, i) => {
    const { visitor: before } = all[i] ?? all[0];
    expect(Math.hypot(visitor.x - before.x, visitor.z - before.z)).toBeLessThan(LEAP);
    if (ride && ride.stage !== 'comes') return;
    expect(floorAt(standsAt(stairs.roll), visitor) - visitor.y).toBeLessThan(0.45);
  });
}

test('broken: they stand at the blank wall and stay there, whatever somebody does far away', () => {
  const now = last(play(arrive(0, 9), holdsSpace));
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

describe('being repaired: he pushes, hops on, rides to the door and flies to the picnic', () => {
  const taps = (_: Moment, i: number): Keys => [0, 0, i % 15 < 5];
  const starts = [
    [0, 3, holdsSpace],
    [-2, 3.5, taps],
    [-4.5, 2, holdsSpace],
    [-4, -1, taps],
    // From up there he sees that they lead nowhere.
    [-1.5, -0.2, holdsSpace],
  ] as const;
  test.each(starts)('from %d, %d', (x, z, keys) => {
    const all = play(arrive(x, z), keys);
    const done = repairedAfter(all);
    expect(done).toBeGreaterThan(3 * SECOND);
    expect(done).toBeLessThan(6 * SECOND);
    expect(wayOf(last(all))).toBeCloseTo(DOOR);
    const stages = ['comes', 'pushes', 'hops on', 'rides', 'flies', 'sits', 'lets go'];
    expect(stagesOf(all)).toEqual(stages);
    expectSmooth(all);
  });
});

test('whoever lets go stops pushing, the stairs roll out, and later he goes on', () => {
  const middle = last(play(arrive(-2, 3.5), holdsSpace, 2.2));
  expect(stageOf(middle)).toBe('pushes');
  // They are heavy, so it takes some seconds until they stand.
  const all = play(middle, () => [0, 0], 5);
  const gone = last(all);
  expect(stageOf(gone)).toBeUndefined();
  expect(gone.stairs.roll.speed).toBe(0);
  expect(wayOf(gone)).toBeGreaterThan(wayOf(middle) + 0.3);
  expect(repairedAfter(all)).toBe(-1);
  // Until then they are far away from him, so he runs after them.
  expect(repairedAfter(play(arrive(0, 3, gone.stairs), holdsSpace))).toBeGreaterThan(0);
});

test('after a strong push they roll to the door without him', () => {
  const pushed = last(play(arrive(-2, 3.5), holdsSpace, 2.4));
  const all = play(pushed, () => [0, 0], 4);
  expect(repairedAfter(all)).toBeGreaterThan(0);
  expect(stagesOf(all)).toEqual(['pushes', 'lets go']);
});

test('one short push does not move them, their wheels are stuck', () => {
  const first = last(play(arrive(-3.1, -0.3), holdsSpace, 0.4));
  expect(stageOf(first)).toBe('pushes');
  expect(wayOf(last(play(first, () => [0, 0], 2)))).toBe(0);
});

test('from the wrong side he pushes them back until they bump, and the hint shows the right side', () => {
  const all = play(arrive(-1, 0.6), holdsSpace, 2);
  const bump = all.find((now) => wayOf(now) === FIRST) ?? all[0];
  expect(wayOf(bump)).toBe(FIRST);
  const free = last(play(bump, () => [0, 0], 1));
  expect(stageOf(free)).toBeUndefined();
  const grip = gripOf(free.stairs);
  expect(grip?.hint).toBe(PUSH_HERE);
  expect(grip?.at.x).toBeLessThan(grip?.root.x ?? 0);
  // Whoever goes on holding space runs around them.
  const through = play(free, holdsSpace);
  expect(repairedAfter(through)).toBeGreaterThan(0);
  expectSmooth(through);
});

test.each([
  ['hops on', -1, 0, 0.4],
  ['rides', 0, -1, 0.4],
  ['flies', 1, 0, 1.6],
  ['sits', 1, 0, 0.8],
])('whoever runs away is free again, also while he %s', (stage, right, ahead, seconds) => {
  const whole = play(arrive(-2, 3.5), holdsSpace);
  const now = whole[whole.findIndex((one) => stageOf(one) === stage) + 8] ?? whole[0];
  expect(stageOf(now)).toBe(stage);
  const all = play(now, () => [right, ahead], 2.5);
  expect(all.findIndex((one) => !stageOf(one))).toBeLessThan(seconds * SECOND);
  const { visitor } = last(all);
  const { x, z } = now.visitor;
  expect(Math.hypot(visitor.x - x, visitor.z - z)).toBeGreaterThan(2);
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
    const all = play(arrive(0, 3), chaos, 30);
    expectSmooth(all);
    const now = last(all);
    const { x, z } = now.visitor;
    const ways: readonly Keys[] = [
      [1, 0],
      [0, 1],
      [-1, 0],
      [0, -1],
    ];
    const runs = ways.map((way) => last(play(now, () => way, 2)).visitor);
    expect(Math.max(...runs.map((to) => Math.hypot(to.x - x, to.z - z)))).toBeGreaterThan(2);
    expect(repairedAfter(play(arrive(0, 3, now.stairs), holdsSpace))).toBeGreaterThan(-1);
  },
);
