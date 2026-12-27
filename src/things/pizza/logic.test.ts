import { expect, test } from 'vitest';
import { EMPTY_HANDS, type Grasp, handle, isNear } from '../../core/grab.ts';
import type { Wish } from '../../core/input.ts';
import { STEP_SECONDS } from '../../core/steps.ts';
import { type Land, standAt, type Walker, walk } from '../../core/walk.ts';
import { CRUST, OBSTACLES, OUT } from './layout.ts';
import {
  finish,
  gripOf,
  isRepaired,
  type Pizza,
  start,
  step,
  THREADS,
  threadsLeft,
} from './logic.ts';

const LAND: Land = { heightAt: () => 0, obstacles: OBSTACLES };
const NOTHING: Wish = { right: 0, ahead: 0, jump: false };
const HOLD: Wish = { ...NOTHING, grabs: 'near' };
const pullTo = (right: number, ahead: number): Wish => ({ ...HOLD, right, ahead });
const DOWN = pullTo(0, -1);
const AWAY = [DOWN, pullTo(-1, 0), pullTo(1, 0), pullTo(-0.7, -0.7), pullTo(0.7, -0.7)];

/** The visitor with his hands and his legs, and the pizza. */
interface Game {
  readonly pizza: Pizza;
  readonly grasp: Grasp;
  readonly walker: Walker;
  readonly steps: number;
}
const comeTo = (x: number, z: number): Game => {
  const walker = standAt(x, z, LAND);
  return { pizza: { ...start, him: walker }, grasp: EMPTY_HANDS, walker, steps: 0 };
};

/** The same order as in the game: his hands, his legs, the pizza. */
function play(game: Game, wish: Wish, steps: number, isOver = (_: Game) => false): Game {
  let now = game;
  for (let i = 0; i < steps && !isOver(now); i++) {
    const { grasp, walker, wish: left } = handle(now.grasp, now.walker, wish, gripOf(now.pizza));
    const moved = walk(walker, left, LAND);
    now = {
      pizza: step(now.pizza, moved, grasp.isHolding),
      grasp,
      walker: grasp.isHolding ? { ...moved, turn: walker.turn } : moved,
      steps: now.steps + 1,
    };
  }
  return now;
}
const isDone = ({ pizza }: Game) => isRepaired(pizza);
const holding = play(comeTo(0, 4), HOLD, 90);
const middle = play(holding, DOWN, 600, ({ pizza }) => threadsLeft(pizza) === 2);
const torn = play(holding, DOWN, 1200, isDone);

test('broken: all threads hold, and the orange crust waits at the edge of the table', () => {
  expect(isRepaired(start)).toBe(false);
  expect(threadsLeft(start)).toBe(THREADS);
  expect(gripOf(start)?.at).toEqual(CRUST);
});

test('running into the table and jumping at it only makes the bottle wobble', () => {
  for (const [x, z] of [
    [0, 5],
    [3, 3],
    [-2.6, 1.6],
    [0, -4],
  ] as const) {
    const far = Math.hypot(x, z);
    let game = comeTo(x, z);
    let wobbles = 0;
    let moves = 0;
    for (let i = 0; i < 600; i++) {
      const wish = { right: -x / far, ahead: z / far, jump: i % 40 === 0 };
      game = play(game, wish, 1);
      const { table, bottle } = game.pizza;
      wobbles = Math.max(wobbles, Math.hypot(bottle.at.x, bottle.at.z));
      moves = Math.max(moves, Math.hypot(table.at.x, table.at.z));
    }
    expect(wobbles, `${x}, ${z}`).toBeGreaterThan(0.06);
    expect(moves, `${x}, ${z}`).toBeLessThan(0.04);
    expect(game.pizza.worn).toBe(0);
    expect(game.pizza.crust.at.z).toBeCloseTo(CRUST.z);
  }
});

test('whoever comes from behind the sign gets through between its end and the chair', () => {
  for (const x of [-5.4, -4.8, -4.2]) {
    let walker = standAt(x, -1.6, LAND);
    const wish = { ...NOTHING, right: 0.7, ahead: -0.7 };
    for (let i = 0; i < 150; i++) walker = walk(walker, wish, LAND);
    expect(walker.z, `from ${x}`).toBeGreaterThan(5);
  }
});

test('wherever he sees it, holding space is enough: he goes there and has it in his hands', () => {
  let farthest = 0;
  for (let x = -6; x <= 6; x += 0.5)
    for (let z = -4; z <= 8; z += 0.5) {
      if (OBSTACLES.some((c) => Math.hypot(x - c.x, z - c.z) < c.radius + 0.3)) continue;
      const game = comeTo(x, z);
      const grip = gripOf(game.pizza);
      if (!grip || !isNear(grip, game.walker)) continue;
      expect(play(game, HOLD, 400).grasp.isHolding, `${x}, ${z}`).toBe(true);
      farthest = Math.max(farthest, x);
    }
  expect(farthest).toBeGreaterThan(4.5);
  expect(gripOf(comeTo(0, -3).pizza)).toBeNull();
});

test('who only holds it and does not pull tears nothing', () => {
  const later = play(holding, HOLD, 900);
  expect(later.grasp.isHolding).toBe(true);
  expect(later.pizza.worn).toBeLessThan(0.01);
});

test('being repaired: the threads tear one after the other, and each time he gets a little farther', () => {
  let game = holding;
  let far = 0;
  for (let left = THREADS - 1; left >= 0; left--) {
    game = play(game, DOWN, 600, ({ pizza }) => threadsLeft(pizza) <= left);
    expect(threadsLeft(game.pizza)).toBe(left);
    expect(game.walker.z).toBeGreaterThan(far + 0.5);
    far = game.walker.z;
  }
  expect(isRepaired(game.pizza)).toBe(true);
});

test('repaired: in every direction that leads away it takes some seconds, and then he falls over', () => {
  for (const wish of AWAY) {
    const done = play(holding, wish, 1200, isDone);
    const seconds = (done.steps - holding.steps) * STEP_SECONDS;
    expect(isRepaired(done.pizza)).toBe(true);
    expect(seconds).toBeGreaterThan(4.5);
    expect(seconds).toBeLessThan(8);
    expect(play(done, wish, 1).grasp.fallen).toBeGreaterThan(0);
  }
});

test('when he lets go it snaps back and does not hit the bottle, but what has torn stays torn', () => {
  let game = middle;
  let deepest = CRUST.z;
  for (let i = 0; i < 180; i++) {
    game = play(game, NOTHING, 1);
    deepest = Math.min(deepest, game.pizza.crust.at.z);
  }
  expect(deepest).toBeGreaterThan(CRUST.z - 0.3);
  expect(game.pizza.crust.at.z).toBeCloseTo(CRUST.z, 1);
  expect(game.pizza.worn).toBe(middle.pizza.worn);
  const again = play(play(game, HOLD, 200), DOWN, 1200, isDone);
  expect(isRepaired(again.pizza)).toBe(true);
  expect(again.steps - game.steps - 200).toBeLessThan(torn.steps - holding.steps);
});

test('repaired: there is nothing left to take, and it stays so', () => {
  const later = play(torn, DOWN, 300);
  expect(gripOf(torn.pizza)).toBeNull();
  expect(isRepaired(later.pizza)).toBe(true);
  expect(later.pizza.isHeld).toBe(true);
});

test('finished: from every state all threads tear, twice is like once', () => {
  for (const { pizza } of [comeTo(0, 9), holding, middle]) {
    const done = finish(pizza);
    expect(isRepaired(done)).toBe(true);
    expect(threadsLeft(done)).toBe(0);
    expect(finish(done)).toBe(done);
  }
});

test('finished: a slice that nobody holds slips back into the pizza', () => {
  const { pizza } = play({ ...comeTo(0, 9), pizza: finish(start) }, NOTHING, 200);
  expect(pizza.isHeld).toBe(false);
  expect(pizza.crust.at.z).toBeCloseTo(CRUST.z - OUT, 2);
});
