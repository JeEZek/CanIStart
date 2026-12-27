import { expect, test } from 'vitest';
import { EMPTY_HANDS, type Grasp, handle } from '../../core/grab.ts';
import type { Wish } from '../../core/input.ts';
import { STEP_SECONDS } from '../../core/steps.ts';
import { type Land, STILL, standAt, type Walker, walk } from '../../core/walk.ts';
import { dogAtHome, heightOf, moveDog } from './dog.ts';
import { type Alarm, finish, gripOf, isRepaired, PULLS, start, step } from './logic.ts';
import { OBSTACLES } from './places.ts';

const meadow: Land = { heightAt: () => 0, obstacles: OBSTACLES };
const seconds = (time: number) => Math.round(time / STEP_SECONDS);

interface Game {
  readonly alarm: Alarm;
  readonly walker: Walker;
  readonly grasp: Grasp;
  /** How long he has been playing. */
  readonly time: number;
}

const enter = (x: number, z: number, alarm = start): Game => ({
  alarm,
  walker: standAt(x, z, meadow),
  grasp: EMPTY_HANDS,
  time: 0,
});

const NOTHING: Wish = { right: 0, ahead: 0, jump: false };
const HOLDS: Wish = { ...NOTHING, grabs: 'near' };
/** Holds space and runs away, seen from above: 0 is to the camera, a quarter turn is to the right. */
const pullTo = (angle: number): Wish => ({
  ...HOLDS,
  right: Math.sin(angle),
  ahead: -Math.cos(angle),
});
const PULLS_TO_US = pullTo(0);

/** Plays with the real rules of grabbing and walking, and stops when the bell is repaired. */
function play(game: Game, time: number, wishAt: Wish | ((now: number, walker: Walker) => Wish)) {
  let { alarm, walker, grasp } = game;
  let steps = 0;
  while (steps < seconds(time) && !isRepaired(alarm)) {
    const wish = typeof wishAt === 'function' ? wishAt(steps * STEP_SECONDS, walker) : wishAt;
    const handled = handle(grasp, walker, wish, gripOf(alarm));
    grasp = handled.grasp;
    walker = walk(handled.walker, handled.wish, meadow);
    alarm = step(alarm, walker, grasp.isHolding);
    steps++;
  }
  return { alarm, walker, grasp, time: steps * STEP_SECONDS };
}

const far = { ...STILL, x: 8, z: 8 };
function wait(alarm: Alarm, time: number): Alarm {
  let next = alarm;
  for (let i = 0; i < seconds(time); i++) next = step(next, far, false);
  return next;
}

/** Pulls until the sock has moved so many times. */
function pullOften(times: number): Game {
  let game = enter(0.3, 3);
  while (game.alarm.pulls < times) game = play(game, STEP_SECONDS, PULLS_TO_US);
  return game;
}

test('broken: the sock stays in the bell while nobody comes', () => {
  const later = wait(start, 60);
  expect(later.slip.at).toBe(0);
  expect(isRepaired(later)).toBe(false);
});

test('running against everything and jumping changes nothing', () => {
  for (const lane of [-1.55, -0.5, 0.1, 0.8]) {
    const { alarm } = play(enter(-3, lane), 40, (now, { z }) => {
      const right = now % 4 < 2 ? 1 : -1;
      return { right, ahead: Math.sign(z - lane) * 0.4, jump: now % 0.9 < STEP_SECONDS };
    });
    expect(alarm.pulls).toBe(0);
    expect(alarm.slip.at).toBe(0);
  }
});

test('the sock only dangles when he runs against a post, or below it when it hangs low', () => {
  const dangles = ({ alarm }: Game) => Math.hypot(alarm.sock.x.at, alarm.sock.z.at);
  const RIGHT = { ...NOTHING, right: 1 };
  expect(dangles(play(enter(-3, 1.5), 0.45, RIGHT))).toBe(0);
  expect(dangles(play(enter(-3, -1.55), 0.45, RIGHT))).toBeGreaterThan(0.05);
  const low = wait(pullOften(2).alarm, 20);
  expect(dangles(play(enter(-1.6, -0.5, low), 0.45, RIGHT))).toBeGreaterThan(0.05);
});

test('whoever only holds it and stands there changes nothing either', () => {
  const { alarm, grasp } = play(enter(0.3, 3), 20, HOLDS);
  expect(grasp.isHolding).toBe(true);
  expect(alarm.pulls).toBe(0);
});

test('being repaired: the bell leans over to him, and the sock is out by a clear step and stays there', () => {
  const pulling = play(enter(0.3, 3), 1.4, PULLS_TO_US);
  expect(pulling.alarm.isHeld).toBe(true);
  expect(pulling.alarm.bell.z.at).toBeGreaterThan(0.15);
  for (let times = 1; times < PULLS; times++) {
    const { alarm, grasp } = pullOften(times);
    expect(alarm.slip.at).toBeLessThan(wait(alarm, 1).slip.at - 0.1);
    expect(wait(alarm, 1).slip.at).toBeCloseTo(wait(alarm, 9).slip.at, 2);
    // The rope slides out of his hands, but he stays on his feet and can take it again soon.
    expect(gripOf(alarm)).toBeNull();
    expect(grasp.isSoft).toBe(true);
    expect(gripOf(wait(alarm, 0.5))).not.toBeNull();
  }
});

test('repaired: whoever holds it and runs away needs 6 to 10 seconds, in all directions of the keys', () => {
  for (const [x, z] of [
    [0.3, 3],
    [-3, 1.5],
    [2.5, 1],
    [-0.6, -3],
  ] as const) {
    for (let i = 0; i < 8; i++) {
      const { alarm, grasp, time } = play(enter(x, z), 30, pullTo((i / 4) * Math.PI));
      expect(isRepaired(alarm), `from ${x}, ${z} to ${i}`).toBe(true);
      // With the last pull he falls over.
      expect(grasp.isHolding && !grasp.isSoft).toBe(true);
      expect(gripOf(alarm)).toBeNull();
      expect(time).toBeGreaterThan(6);
      expect(time).toBeLessThan(10);
    }
  }
});

test('he lets go in the middle, walks away, comes back and goes on where he was', () => {
  const once = pullOften(1);
  const half = play(once, 2, PULLS_TO_US);
  expect(half.alarm.isHeld).toBe(true);
  const gone = play(half, 3, { ...NOTHING, right: 1 });
  expect(gone.alarm.pulls).toBe(1);
  expect(gone.alarm.slip.at).toBeCloseTo(wait(once.alarm, 3).slip.at, 2);
  const back = play(enter(1.5, 3, gone.alarm), 20, PULLS_TO_US);
  expect(isRepaired(back.alarm)).toBe(true);
});

test('repaired: the free bell rings for a while, and the rope does not come to him any more', () => {
  const { alarm } = pullOften(PULLS);
  const rung = wait(alarm, 6);
  expect(rung.strokes).toBeGreaterThan(alarm.strokes + 3);
  expect(gripOf(rung)).toBeNull();
  expect(isRepaired(wait(rung, 60))).toBe(true);
});

test('the dog runs to and fro all the time, and in the end it jumps for joy at one place', () => {
  let dog = dogAtHome;
  let left = 0;
  let right = 0;
  for (let i = 0; i < seconds(10); i++) {
    dog = moveDog(dog, false);
    left = Math.min(left, dog.x);
    right = Math.max(right, dog.x);
  }
  expect(right - left).toBeGreaterThan(3);
  for (let i = 0; i < seconds(3); i++) dog = moveDog(dog, true);
  expect(moveDog(dog, true).x).toBe(dog.x);
  expect(heightOf(moveDog(dog, true))).toBeGreaterThan(0);
});

test('finished: from every state the sock shoots out and the bell rings, twice is like once', () => {
  const half = play(enter(0.3, 3), 1.6, PULLS_TO_US).alarm;
  expect(half.isHeld).toBe(true);
  for (const alarm of [start, half, pullOften(1).alarm, pullOften(2).alarm]) {
    const done = finish(alarm);
    expect(isRepaired(done)).toBe(true);
    expect(done.isHeld).toBe(false);
    expect(finish(done)).toBe(done);
    expect(wait(done, 5).strokes).toBeGreaterThan(alarm.strokes + 2);
  }
});
