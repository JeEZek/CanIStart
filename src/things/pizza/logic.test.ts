import { expect, test } from 'vitest';
import { EMPTY_HANDS, type Grasp, handle } from '../../core/grab.ts';
import type { Wish } from '../../core/input.ts';
import { type Land, standAt, type Walker, walk } from '../../core/walk.ts';
import { CRUST, OBSTACLES } from './layout.ts';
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

/** The visitor with his hands and his legs, and the pizza. */
interface Game {
  readonly pizza: Pizza;
  readonly grasp: Grasp;
  readonly walker: Walker;
  readonly steps: number;
}
const comeTo = (x: number, z: number): Game => ({
  pizza: start,
  grasp: EMPTY_HANDS,
  walker: standAt(x, z, LAND),
  steps: 0,
});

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

test('when he lets go, what has torn stays torn', () => {
  const game = play(middle, NOTHING, 180);
  expect(game.pizza.isHeld).toBe(false);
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

test('repaired: the bottle rolls and can be kicked but not lost', () => {
  const stand = (game: Game, x: number, z: number, steps: number) =>
    play({ ...game, walker: standAt(x, z, LAND) }, NOTHING, steps);
  const later = stand(torn, 0, 9, 300);
  const { z } = later.pizza.bottle;
  expect(z).toBeGreaterThan(start.bottle.z);
  expect(stand(later, 2.5, z + 0.3, 5).pizza.bottle.z).toBeLessThan(z);
  expect(stand(later, 2.5, 2, 600).pizza.bottle.z).toBeLessThan(5);
});

test('finished: from every state all threads tear, twice is like once', () => {
  for (const { pizza } of [comeTo(0, 9), holding, middle]) {
    const done = finish(pizza);
    expect(isRepaired(done)).toBe(true);
    expect(threadsLeft(done)).toBe(0);
    expect(done.isHeld).toBe(pizza.isHeld);
    expect(finish(done)).toBe(done);
  }
});
