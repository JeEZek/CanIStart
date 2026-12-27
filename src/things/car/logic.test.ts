import { expect, test } from 'vitest';
import { EMPTY_HANDS, type Grasp, handle } from '../../core/grab.ts';
import type { Wish } from '../../core/input.ts';
import { type Land, STILL, type Walker, walk } from '../../core/walk.ts';
import {
  type Car,
  finish,
  floorAt,
  gripOf,
  isDriving,
  isRepaired,
  isRound,
  start,
  step,
} from './logic.ts';
import { isInside, LIMIT, ROOM } from './road.ts';

interface Game {
  readonly car: Car;
  readonly walker: Walker;
  readonly grasp: Grasp;
}

const STANDS: Wish = { right: 0, ahead: 0, jump: false };
const LEFT: Wish = { ...STANDS, right: -1 };
const RIGHT: Wish = { ...STANDS, right: 1 };
const UP: Wish = { ...STANDS, ahead: 1 };
const DOWN: Wish = { ...STANDS, ahead: -1 };
const holding = (wish: Wish): Wish => ({ ...wish, grabs: 'near' });
const slanted = (right: number, ahead: number): Wish => ({ ...STANDS, right, ahead });

const at = (x: number, z: number, car = start): Game => ({
  car,
  walker: { ...STILL, x, z },
  grasp: EMPTY_HANDS,
});
const BEFORE_IT = at(-3, 0.2);

/** He plays with his real hands and legs. `check` looks at every step. */
function play(game: Game, wish: Wish, steps: number, check = (_: Game) => {}): Game {
  let now = game;
  for (let i = 0; i < steps; i++) {
    const { car, walker, grasp } = now;
    const land: Land = {
      heightAt: (x, z) => Math.max(0, floorAt(car, walker, { x, z })),
      obstacles: [],
    };
    const handled = handle(grasp, walker, wish, gripOf(car));
    const next = walk(handled.walker, handled.wish, land);
    now = {
      car: step(car, next, handled.grasp.isHolding),
      walker: next,
      grasp: handled.grasp,
    };
    check(now);
  }
  return now;
}

function until(game: Game, wish: Wish, isEnough: (car: Car) => boolean): Game {
  let now = game;
  for (let i = 0; i < 900 && !isEnough(now.car); i++) now = play(now, wish, 1);
  expect(isEnough(now.car)).toBe(true);
  return now;
}

const crashed = until(BEFORE_IT, RIGHT, ({ grinds }) => grinds === 2);
const round = until(crashed, RIGHT, isRound);

test('broken: it stands on square wheels, and nothing changes while nobody touches it', () => {
  const alone = play(at(-9, 9), STANDS, 300);
  expect(isRepaired(alone.car)).toBe(false);
  expect(alone.car).toMatchObject({ x: start.x, grinds: 0 });
  expect(gripOf(alone.car)?.at.y).toBeLessThan(0.2);
});

test('he can take the loop of its rope, but it only lets him run to its end', () => {
  const taken = play(at(-3, 2.2), holding(STANDS), 40);
  expect(taken.grasp.isHolding).toBe(true);
  const { walker, car } = play(taken, holding(LEFT), 200);
  const [tied] = car.rope.at;
  expect(Math.hypot(walker.x - (tied?.x ?? 0), walker.z - (tied?.z ?? 0))).toBeLessThan(2.7);
  expect(gripOf(round.car)).toBeNull();
});

test.each([
  ['the side', at(0, 3), UP],
  ['the far side', at(0, -3), DOWN],
])('running into it from %s and jumping changes nothing', (_, game, wish) => {
  const { car } = play(game, { ...wish, jump: true }, 600, ({ car: { x }, walker }) => {
    expect(isInside(ROOM, x, walker)).toBe(false);
  });
  expect(car).toMatchObject({ x: start.x, grinds: 0 });
});

test('being repaired: a hard push brings it over one corner, and the corners are ground off', () => {
  expect(crashed.car.x - start.x).toBeCloseTo(0.8, 1);
  expect(crashed.car.rolled).toBeCloseTo(1, 1);
  expect(isRepaired(crashed.car)).toBe(false);
});

test('pushed not long enough, it falls back on its flat side', () => {
  const pushed = play(BEFORE_IT, RIGHT, 80);
  expect(pushed.car.y).toBeGreaterThan(0.05);
  const { car } = play(pushed, LEFT, 240);
  expect(car.grinds).toBe(0);
  expect(car.y).toBeCloseTo(0, 2);
});

test.each([
  ['the front', BEFORE_IT, RIGHT],
  ['behind', at(3, 0.2), LEFT],
])('pushed from %s it gets round and stays on the road', (_, game, wish) => {
  let now = game;
  for (let i = 0; i < 600 && !isRound(now.car); i++) {
    now = play(now, { ...wish, jump: true }, 1);
    expect(isInside(ROOM, now.car.x, now.walker)).toBe(false);
    expect(Math.abs(now.car.x)).toBeLessThanOrEqual(LIMIT);
  }
  expect(isRound(now.car)).toBe(true);
});

test('repaired: it drives happily by itself and stays round', () => {
  expect(isRepaired(round.car)).toBe(false);
  const { car } = play(round, STANDS, 240);
  expect(isRepaired(car)).toBe(true);
  expect(car).toMatchObject({ y: 0, tilt: 0 });
});

test('on its happy drives it jumps over him and never comes down on him', () => {
  for (let x = -5; x <= 5; x += 0.5) {
    if (isInside(ROOM, round.car.x, { x, z: 0 })) continue;
    const { car, walker } = play(at(x, 0.4, round.car), STANDS, 600, (now) => {
      const isUnderWheels = isInside({ long: 1.2, wide: 0.9 }, now.car.x, now.walker);
      if (isUnderWheels) expect(now.car.y).toBeGreaterThan(1);
    });
    expect(car).toMatchObject({ ride: null, rides: 0, y: 0, tilt: 0 });
    expect(isInside(ROOM, car.x, walker)).toBe(false);
  }
});

test('it stands on the road in the end, wherever he runs while it lands', () => {
  for (const wish of [LEFT, RIGHT, slanted(0.4, 0), slanted(-0.4, 0)])
    for (let wait = 0; wait < 180; wait += 10) {
      const { car, walker } = play(play(play(round, STANDS, wait), wish, 70), STANDS, 500);
      expect(car).toMatchObject({ ride: null, rides: 0, y: 0, tilt: 0 });
      expect(isInside(ROOM, car.x, walker)).toBe(false);
    }
});

test('finished: from every state it is round at once and drives happily, twice is like once', () => {
  const pushed = play(BEFORE_IT, RIGHT, 80);
  const riding = play(round, STANDS, 30);
  for (const { car } of [BEFORE_IT, pushed, crashed, round, riding]) {
    const done = finish(car);
    expect(isRepaired(done)).toBe(true);
    expect(done.x).toBe(car.x);
    expect(finish(done)).toBe(done);
    const later = play({ ...BEFORE_IT, car: done }, STANDS, 400);
    expect(isDriving(later.car)).toBe(false);
    expect(finish(later.car)).toBe(later.car);
  }
});
