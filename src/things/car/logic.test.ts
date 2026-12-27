import { expect, test } from 'vitest';
import { EMPTY_HANDS, type Grasp, handle } from '../../core/grab.ts';
import type { Wish } from '../../core/input.ts';
import { type Land, STILL, type Walker, walk } from '../../core/walk.ts';
import { type Car, finish, floorAt, gripOf, isRepaired, isRound, start, step } from './logic.ts';
import { isInItsRoom, pointFrom, RADIUS, type Spot, standAt, unroll } from './road.ts';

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

const at = ({ x, z }: Spot, car = start): Game => ({
  car,
  walker: { ...STILL, x, z },
  grasp: EMPTY_HANDS,
});
/** A place near the car, as somebody sees it who sits in it: X leads to its tail, Z out of the ring. */
const near = (x: number, z: number, car = start): Game =>
  at(pointFrom(standAt(car.way), { x, y: 0, z }), car);
const isInIt = ({ car, walker }: Game): boolean => isInItsRoom(unroll(car.way, walker));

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
    now = { car: step(car, next, handled.grasp.isHolding), walker: next, grasp: handled.grasp };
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

/** Before the loop, on the side of the camera. */
const BEFORE_IT = near(-3, 1.2);
const taken = play(BEFORE_IT, holding(STANDS), 40);
const pulled = play(taken, holding(LEFT), 100);
const crashed = until(taken, holding(LEFT), ({ grinds }) => grinds === 2);
const crashedAgain = until(crashed, holding(LEFT), ({ grinds }) => grinds === 4);
const round = until(taken, holding(LEFT), isRound);

test('broken: it stands on square wheels at the front, and its loop lies on the road', () => {
  const { car } = play(at({ x: -9, z: 9 }), STANDS, 300);
  expect(isRepaired(car)).toBe(false);
  expect(car).toMatchObject({ way: start.way, grinds: 0 });
  const loop = gripOf(car)?.at ?? { x: 0, y: 9, z: 0 };
  expect(loop.y).toBeLessThan(0.2);
  expect(Math.abs(Math.hypot(loop.x, loop.z) - RADIUS)).toBeLessThan(1);
});

test('its loop beckons to somebody who comes near', () => {
  expect(gripOf(play(BEFORE_IT, STANDS, 60).car)?.at.y).toBeGreaterThan(0.5);
});

test.each([
  ['from the front', -4, 0.2],
  ['from behind', 4, 0.2],
  ['from outside', 0, 3],
  ['from the island', 0, -3],
])('running into it %s and jumping only makes it rock', (_, x, z) => {
  for (const { car: old } of [taken, crashed, crashedAgain]) {
    let car = old;
    // Again and again, because after a while he slips past it.
    for (let run = 0; run < 6; run++) {
      const from = near(x, z, car);
      const middle = standAt(car.way);
      const right = (middle.x - from.walker.x) / Math.hypot(x, z);
      const ahead = (from.walker.z - middle.z) / Math.hypot(x, z);
      let farthest = 0;
      const after = play(from, { right, ahead, jump: true }, 100, (now) => {
        expect(isInIt(now)).toBe(false);
        const { leans } = now.car.cabin;
        farthest = Math.max(farthest, Math.abs(leans.x) + Math.abs(leans.z));
      });
      expect(farthest).toBeGreaterThan(0.03);
      expect(after.car.cabin.awake).toBeGreaterThan(0.9);
      car = after.car;
    }
    const rested = play(at({ x: 9, z: 9 }, car), STANDS, 200).car;
    expect(rested.grinds).toBe(old.grinds);
    expect(rested.way).toBeCloseTo(old.way, 1);
  }
});

test('only holding the loop changes nothing, also when he is pressed against the car', () => {
  expect(taken.grasp.isHolding).toBe(true);
  expect(play(taken, holding(STANDS), 300).car.grinds).toBe(0);
  const pressed = play(taken, holding(slanted(0.7, 0.7)), 60);
  expect(play(pressed, holding(STANDS), 300).car.grinds).toBe(0);
});

test('being repaired: a hard pull brings it over one corner, and the corners are ground off', () => {
  expect(crashed.car.rolled).toBeCloseTo(-1, 1);
  expect(crashed.car.cabin.cheers).toBeGreaterThan(0);
  expect(isRepaired(crashed.car)).toBe(false);
  expect(start.way - play(crashed, STANDS, 200).car.way).toBeCloseTo(0.8, 1);
});

test('let go too early, it falls back on its flat side', () => {
  expect(pulled.car.y).toBeGreaterThan(0.05);
  const { car, grasp } = play(pulled, STANDS, 240);
  expect(grasp.isHolding).toBe(false);
  expect(car.grinds).toBe(0);
  expect(car.y).toBeCloseTo(0, 2);
});

test('he can let go in the middle, walk away, come back and go on', () => {
  const away = play(crashed, slanted(-0.6, -0.8), 200);
  expect(away.car).toMatchObject({ grinds: 2 });
  const back = play(play(away, slanted(0.6, 0.8), 190), holding(STANDS), 90);
  expect(back.grasp.isHolding).toBe(true);
  expect(isRound(until(back, holding(LEFT), isRound).car)).toBe(true);
});

/** Where the first pull leads: ahead, that is to the left, or back. */
test.each([
  ['left', LEFT, -1],
  ['left and down', slanted(-0.7, -0.7), -1],
  ['to the camera', DOWN, -1],
  ['into the ring', UP, -1],
  ['right', RIGHT, 1],
  ['right and down', slanted(0.7, -0.7), 1],
  ['against the car', slanted(0.7, 0.7), 1],
])('pulled %s it gets round, and the rope is never too long', (_, wish, side) => {
  let now = taken;
  for (let i = 0; i < 600 && !isRound(now.car); i++) {
    now = play(now, holding(wish), 1);
    const [tied, end] = [now.car.rope.at[0], now.car.rope.at.at(-1)];
    const long = Math.hypot((tied?.x ?? 0) - (end?.x ?? 9), (tied?.z ?? 0) - (end?.z ?? 9));
    expect(long).toBeLessThan(3);
  }
  expect(isRound(now.car)).toBe(true);
  expect(Math.sign(now.car.way - start.way)).toBe(side);
});

test('with the last pull the rope comes off, he falls over, and it drives happily by itself', () => {
  expect(gripOf(round.car)).toBeNull();
  expect(isRepaired(round.car)).toBe(false);
  expect(play(round, holding(LEFT), 1).grasp.fallen).toBe(1);
  expect(isRepaired(play(round, STANDS, 240).car)).toBe(true);
});

test('on its happy drives it jumps over him and never comes down on him', () => {
  for (let x = -5; x <= 5; x += 0.5) {
    const from = at(pointFrom(standAt(x), { x: 0, y: 0, z: 0.4 }), round.car);
    if (isInIt(from)) continue;
    const later = play(from, STANDS, 600, (now) => {
      const { x: along, z: across } = unroll(now.car.way, now.walker);
      if (Math.abs(along) < 1.2 && Math.abs(across) < 0.9) expect(now.car.y).toBeGreaterThan(1);
    });
    expect(later.car).toMatchObject({ ride: null, rides: 0, y: 0, tilt: 0 });
    expect(isInIt(later)).toBe(false);
  }
});

test('it stands on the road in the end, wherever he runs while it lands', () => {
  for (const wish of [LEFT, RIGHT, slanted(0.4, 0), slanted(-0.4, 0)])
    for (let wait = 0; wait < 180; wait += 10) {
      const later = play(play(play(round, STANDS, wait), wish, 70), STANDS, 500);
      expect(later.car).toMatchObject({ ride: null, rides: 0, y: 0, tilt: 0 });
      expect(isInIt(later)).toBe(false);
    }
});

test('finished: from every state it is round at once and drives happily, twice is like once', () => {
  const riding = play(round, STANDS, 30);
  for (const { car } of [taken, pulled, crashed, round, riding]) {
    const done = finish(car);
    expect(isRepaired(done)).toBe(true);
    expect(done.way).toBe(car.way);
    expect(gripOf(done)).toBeNull();
    expect(finish(done)).toBe(done);
    const later = play({ ...taken, car: done }, STANDS, 400);
    expect(later.car).toMatchObject({ ride: null, rides: 0, y: 0, tilt: 0 });
    expect(finish(later.car)).toBe(later.car);
  }
});
