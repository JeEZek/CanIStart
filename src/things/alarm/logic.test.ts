import { expect, test } from 'vitest';
import { STEP_SECONDS } from '../../core/steps.ts';
import { type Land, STILL, standAt, type Walker, walk } from '../../core/walk.ts';
import { type Alarm, finish, isRepaired, ROPE, start, step } from './logic.ts';
import { OBSTACLES, PIVOT } from './places.ts';

const meadow: Land = { heightAt: () => 0, obstacles: OBSTACLES };
const seconds = (time: number) => Math.round(time / STEP_SECONDS);

interface Keys {
  readonly right?: number;
  readonly ahead?: number;
  readonly jump?: boolean;
}

/** Plays with the real rules of walking, and stops when the bell is repaired. */
function play(from: Walker, time: number, keys: (now: number) => Keys) {
  let visitor = from;
  let alarm: Alarm = start;
  let steps = 0;
  while (steps < seconds(time) && !isRepaired(alarm)) {
    const wish = { right: 0, ahead: 0, jump: false, ...keys(steps * STEP_SECONDS) };
    visitor = walk(visitor, wish, meadow);
    alarm = step(alarm, visitor);
    steps++;
  }
  return { alarm, visitor };
}

/** Jumps below the bell, once a second. */
const jump = (time: number) =>
  play(standAt(0, PIVOT.z, meadow), time, (now) => ({ jump: now % 1 < STEP_SECONDS }));

function wait(alarm: Alarm, time: number, visitor: Walker): Alarm {
  let next = alarm;
  for (let i = 0; i < seconds(time); i++) next = step(next, visitor);
  return next;
}

const far = { ...STILL, x: 8, z: 8 };
const isSwinging = ({ angle, speed }: Alarm) => Math.abs(angle) + Math.abs(speed) > 0.2;

test('broken: the sock stays in the bell while nobody comes, and while he only stands below it', () => {
  for (const visitor of [far, standAt(0, PIVOT.z, meadow)]) {
    const later = wait(start, 60, visitor);
    expect(later.slipped).toBe(0);
    expect(later.angle).toBe(0);
    expect(isRepaired(later)).toBe(false);
  }
});

test('being repaired: the first jump moves the bell and the sock, but one is not enough', () => {
  const { alarm } = jump(1);
  expect(isSwinging(alarm)).toBe(true);
  const later = wait(alarm, 20, far);
  expect(later.slipped).toBeGreaterThan(0.1);
  expect(later.slipped).toBeLessThan(0.6);
});

test('whoever runs straight through the rope makes it swing too', () => {
  const { alarm } = play(standAt(ROPE.x, 4, meadow), 1.6, () => ({ ahead: 1 }));
  expect(isSwinging(alarm)).toBe(true);
});

test('repaired: a few jumps are enough, and it stays repaired', () => {
  const { alarm } = jump(10);
  expect(isRepaired(alarm)).toBe(true);
  expect(isRepaired(wait(alarm, 60, far))).toBe(true);
});

test('he is never held: he stands still, and the rope slips out of his hands', () => {
  const { alarm, visitor } = play(standAt(-2.4, ROPE.z, meadow), 0.6, () => ({ right: 1 }));
  expect(alarm.isHeld).toBe(true);
  expect(wait(alarm, 1, { ...visitor, speedX: 0 }).isHeld).toBe(false);
  expect(step(alarm, far).isHeld).toBe(false);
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
