import { expect, test } from 'vitest';
import { EMPTY_HANDS, type Grasp, handle } from '../../core/grab.ts';
import { shorten, type Wish } from '../../core/input.ts';
import { type Land, STILL, standAt, type Walker, walk } from '../../core/walk.ts';
import { FAMILY, FOLDED, FOLDS, FULL, fromHouse, TABLE, toHouse } from './frame.ts';
import { dryOf, type Facade, finish, gripOf, isRepaired, start, step } from './logic.ts';
import { floorAt, isClosed, WHOLE } from './solid.ts';
import { UNTIL_WHOLE } from './walls.ts';

const landOf = (facade: Facade): Land => ({
  heightAt: (x, z) => Math.max(0, floorAt(facade, { x, z })),
  obstacles: isClosed(facade) ? WHOLE : UNTIL_WHOLE,
});
const NOTHING: Wish = { right: 0, ahead: 0, jump: false };
const HOLD: Wish = { ...NOTHING, grabs: 'near' };
const pullTo = (right: number, ahead: number): Wish => ({ ...HOLD, ...shorten(right, ahead) });
const RIGHT = pullTo(1, 0);

/** Somebody who plays: where he is, what he has in his hands, and the house. */
interface Scene {
  readonly walker: Walker;
  readonly grasp: Grasp;
  readonly facade: Facade;
}
const enter = (x: number, z: number, facade = start): Scene => ({
  walker: standAt(x, z, landOf(start)),
  grasp: EMPTY_HANDS,
  facade,
});

/** One step of the game, in the order of the game. He only pulls when he holds something. */
function play({ walker, grasp, facade }: Scene, wish: Wish): Scene {
  const wanted = grasp.isHolding || !wish.grabs ? wish : HOLD;
  const handled = handle(grasp, walker, wanted, gripOf(facade));
  const moved = walk(handled.walker, handled.wish, landOf(facade));
  const { isHolding } = handled.grasp;
  return {
    walker: isHolding ? { ...moved, turn: handled.walker.turn } : moved,
    grasp: handled.grasp,
    facade: step(facade, moved, isHolding),
  };
}
/** Goes on like this until it is so far, or for so many seconds. */
function playUntil(scene: Scene, wish: Wish, isSoFar: (now: Scene) => boolean, seconds = 30) {
  let now = scene;
  let steps = 0;
  while (!isSoFar(now) && steps < seconds * 60) {
    now = play(now, wish);
    steps++;
  }
  return { ...now, seconds: steps / 60 };
}
const isDone = ({ facade }: Scene) => isRepaired(facade);
const never = () => false;
const openFolds = (folds: number) =>
  playUntil(enter(0.5, 4), RIGHT, ({ facade }) => facade.folds === folds);

test('broken: the house stays folded and the family sits in the rain', () => {
  const { facade } = playUntil(enter(9, 9), NOTHING, never, 5);
  expect(facade.edge.at).toBeCloseTo(FOLDED);
  expect(dryOf(facade)).toBe(0);
  expect(isRepaired(facade)).toBe(false);
});

test('running into the front only makes this thin board swing', () => {
  const him = { ...STILL, ...fromHouse({ x: 0.5, deep: -0.6 }) };
  let facade = step(start, { ...him, speedX: 4 }, false);
  let most = 0;
  for (let i = 0; i < 300; i++) {
    facade = step(facade, { ...him, speedX: 4 }, false);
    most = Math.max(most, facade.lean.at);
  }
  expect(most).toBeGreaterThan(0.05);
  expect(facade.lean.at).toBeCloseTo(0, 3);
  expect(facade.folds).toBe(0);
});

test('whoever only runs across it and jumps changes nothing', () => {
  for (const { x, z } of [{ x: 0.5, z: 2.4 }, fromHouse(TABLE), fromHouse({ x: 1.8, deep: 0.5 })])
    for (let way = 0; way < 8; way++) {
      const wish = { ...shorten(Math.cos(way), Math.sin(way)), jump: true };
      const { facade } = playUntil(
        enter(x - Math.cos(way) * 3, z + Math.sin(way) * 3),
        wish,
        never,
        3,
      );
      expect(facade.folds).toBe(0);
      expect(facade.edge.at).toBeCloseTo(FOLDED);
    }
});

test('being repaired: the loop gives a little, and after a while a fold springs open', () => {
  const held = playUntil(enter(0.5, 4), RIGHT, ({ facade }) => facade.effort > 0.9);
  expect(held.facade.folds).toBe(0);
  expect(held.facade.edge.at).toBeGreaterThan(FOLDED + 0.2);
  const { facade } = playUntil(held, RIGHT, ({ facade }) => facade.folds > 0);
  expect(facade.folds).toBe(1);
  expect(isRepaired(facade)).toBe(false);
});

test('one after the other gets a roof over his head', () => {
  expect([0, 1, 2, 3, 4].map((folds) => dryOf(openFolds(folds).facade))).toEqual([0, 0, 1, 2, 3]);
});

test('let go in the middle, the open folds stay open, and he can take the loop there again', () => {
  const half = openFolds(2);
  const left = playUntil(half, NOTHING, never, 3);
  expect(left.grasp.isHolding).toBe(false);
  expect(left.facade.folds).toBe(2);
  expect(left.facade.edge.at).toBeCloseTo(FOLDED + ((FULL - FOLDED) / FOLDS) * 2);
  const back = playUntil(enter(3, 4, left.facade), RIGHT, isDone);
  expect(isDone(back)).toBe(true);
});

test('repaired: the last fold throws him over, everybody is dry, and it stays so', () => {
  const whole = playUntil(enter(0.5, 4), RIGHT, isDone);
  expect(gripOf(whole.facade)).toBeNull();
  expect(play(whole, RIGHT).grasp.fallen).toBeGreaterThan(0);
  const { facade } = playUntil(whole, NOTHING, never, 3);
  expect(facade.edge.at).toBeCloseTo(FULL);
  expect(dryOf(facade)).toBe(FAMILY.length);
});

test('whoever takes it and runs away to the right or towards us repairs it in some seconds', () => {
  const ways = [pullTo(1, 1), RIGHT, pullTo(1, -1), pullTo(0, -1), pullTo(-1, -1)];
  for (const x of [-3, 0.5, 4])
    for (const way of ways) {
      const held = playUntil(enter(x, 4), HOLD, ({ grasp }) => grasp.isHolding);
      const { seconds } = playUntil(held, way, isDone);
      expect(seconds, `from ${x} to ${way.right}, ${way.ahead}`).toBeLessThan(12);
      expect(seconds).toBeGreaterThan(5);
    }
});

test('nobody runs through the walls that he has pulled out', () => {
  for (const { facade } of [openFolds(3), playUntil(enter(0.5, 4), RIGHT, isDone)]) {
    const { x, z } = fromHouse({ x: 4, deep: 1.5 });
    const { walker } = playUntil(enter(x, z, facade), pullTo(-0.57, 0.82), never, 3);
    expect(toHouse(walker).x).toBeGreaterThan(2.1);
    expect(walker.y).toBe(0);
  }
});

test('whoever is inside when the house closes gets out again', () => {
  const { x, z } = fromHouse({ x: 1.5, deep: 3.4 });
  const inside = playUntil(enter(x, z, finish(start)), NOTHING, never, 1);
  expect(inside.walker.y).toBe(0);
  const { walker } = playUntil(inside, { ...NOTHING, right: 1 }, never, 1);
  expect(toHouse(walker).x).toBeGreaterThan(2.1);
});

test('finished: from every state it opens from where it is, twice is like once', () => {
  for (const { facade } of [enter(9, 9), openFolds(1), openFolds(4)]) {
    const done = finish(facade);
    expect(isRepaired(done)).toBe(true);
    expect(done.edge).toBe(facade.edge);
    expect(finish(done)).toBe(done);
    const later = playUntil(enter(9, 9, done), NOTHING, never, 2).facade;
    expect(later.edge.at).toBeCloseTo(FULL);
    expect(dryOf(later)).toBe(FAMILY.length);
  }
});
