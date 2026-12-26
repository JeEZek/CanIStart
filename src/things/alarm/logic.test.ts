import { expect, test } from 'vitest';
import { STEP_SECONDS } from '../../core/steps.ts';
import { type Land, STILL, standAt, type Walker, walk } from '../../core/walk.ts';
import { dogAtHome, heightOf, moveDog } from './dog.ts';
import { type Alarm, finish, isRepaired, ROPE, start, step } from './logic.ts';
import { OBSTACLES } from './places.ts';

const meadow: Land = { heightAt: () => 0, obstacles: OBSTACLES };
const seconds = (time: number) => Math.round(time / STEP_SECONDS);

interface Keys {
  readonly right?: number;
  readonly ahead?: number;
  readonly jump?: boolean;
}

/** Plays with the real rules of walking, and stops when the bell is repaired. */
function play(from: Walker, time: number, keys: (now: number, visitor: Walker) => Keys) {
  let visitor = from;
  let alarm: Alarm = start;
  let steps = 0;
  while (steps < seconds(time) && !isRepaired(alarm)) {
    const wish = { right: 0, ahead: 0, jump: false, ...keys(steps * STEP_SECONDS, visitor) };
    visitor = walk(visitor, wish, meadow);
    alarm = step(alarm, visitor);
    steps++;
  }
  return { alarm, visitor, time: steps * STEP_SECONDS };
}

/** Runs to and fro, so far to both sides of the middle. If something pushes him aside, he goes back. */
function runner(far: number, lane: number, jumpsEvery = Number.POSITIVE_INFINITY) {
  let side = 1;
  let turnedAt = 0;
  return (now: number, { x, z }: Walker): Keys => {
    if (x * side > far || now - turnedAt > 2) {
      side = -side;
      turnedAt = now;
    }
    const ahead = Math.abs(z - lane) < 0.25 ? 0 : Math.sign(z - lane) * 0.7;
    return { right: side, ahead, jump: now % jumpsEvery > jumpsEvery - STEP_SECONDS * 1.5 };
  };
}

function wait(alarm: Alarm, time: number, visitor: Walker): Alarm {
  let next = alarm;
  for (let i = 0; i < seconds(time); i++) next = step(next, visitor);
  return next;
}

const far = { ...STILL, x: 8, z: 8 };
const isSwinging = ({ angle, speed }: Alarm) => Math.abs(angle) + Math.abs(speed) > 0.2;

test('broken: the sock stays in the bell while nobody comes', () => {
  const later = wait(start, 60, far);
  expect(later.slipped).toBe(0);
  expect(later.angle).toBe(0);
  expect(isRepaired(later)).toBe(false);
});

test('being repaired: the first pull moves the bell and the sock, but one is not enough', () => {
  const { alarm } = play(standAt(-2.4, ROPE.z, meadow), 1.3, () => ({ right: 1 }));
  expect(isSwinging(alarm)).toBe(true);
  const later = wait(alarm, 20, far);
  expect(later.slipped).toBeGreaterThan(0.1);
  expect(later.slipped).toBeLessThan(0.6);
});

test('whoever runs straight through the rope makes it swing too', () => {
  const { alarm } = play(standAt(ROPE.x, 4, meadow), 1.6, () => ({ ahead: 1 }));
  expect(isSwinging(alarm)).toBe(true);
});

test('repaired: running to and fro with the rope takes 4 to 15 seconds', () => {
  for (const wide of [1.5, 2, 3]) {
    const { alarm, time } = play(standAt(-2.4, ROPE.z, meadow), 30, runner(wide, ROPE.z));
    expect(isRepaired(alarm)).toBe(true);
    expect(time).toBeGreaterThan(4);
    expect(time).toBeLessThan(15);
  }
});

test('repaired: only jumping next to the rope is enough as well', () => {
  const { alarm } = play(standAt(ROPE.x, ROPE.z, meadow), 30, (now) => ({
    jump: now % 1 < STEP_SECONDS,
  }));
  expect(isRepaired(alarm)).toBe(true);
});

test('by chance: who runs across it and jumps from time to time repairs it within 40 seconds', () => {
  for (const z of [-0.6, 0, 0.8, 1.6]) {
    for (const wide of [2, 3, 5]) {
      const { alarm } = play(standAt(-2.4, z, meadow), 40, runner(wide, z, 1.7));
      expect(isRepaired(alarm)).toBe(true);
    }
  }
});

test('he is never held: he stands still, and the rope slips out of his hands', () => {
  const { alarm, visitor } = play(standAt(-2.4, ROPE.z, meadow), 0.6, () => ({ right: 1 }));
  expect(alarm.isHeld).toBe(true);
  expect(wait(alarm, 1, { ...visitor, speedX: 0 }).isHeld).toBe(false);
  expect(step(alarm, far).isHeld).toBe(false);
});

test('repaired stays repaired, and the free bell swings for a while', () => {
  const { alarm } = play(standAt(-2.4, ROPE.z, meadow), 30, runner(2, ROPE.z));
  const rung = wait(alarm, 5, far);
  expect(isSwinging(rung)).toBe(true);
  expect(isRepaired(wait(rung, 60, far))).toBe(true);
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
  const { alarm: held } = play(standAt(-2.4, ROPE.z, meadow), 0.6, () => ({ right: 1 }));
  for (const alarm of [start, held, wait(held, 3, far)]) {
    const done = finish(alarm);
    expect(finish(done)).toBe(done);
    const later = wait(done, 0.5, far);
    expect(isRepaired(later)).toBe(true);
    expect(later.isHeld).toBe(false);
    expect(isSwinging(wait(later, 5, far))).toBe(true);
    expect(finish(later)).toBe(later);
  }
});
