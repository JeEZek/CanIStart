import { expect, test } from 'vitest';
import { STEP_SECONDS } from '../../core/steps.ts';
import { type Land, STILL, standAt, type Walker, walk } from '../../core/walk.ts';
import { type Alarm, finish, isRepaired, start, step } from './logic.ts';
import { OBSTACLES, PIVOT } from './places.ts';

const meadow: Land = { heightAt: () => 0, obstacles: OBSTACLES };
const seconds = (time: number) => Math.round(time / STEP_SECONDS);

/** Jumps below the bell with the real rules of walking, once a second. */
function jump(alarm: Alarm, times: number): Alarm {
  let visitor = standAt(0, PIVOT.z, meadow);
  let next = alarm;
  for (let i = 0; i < seconds(times); i++) {
    visitor = walk(visitor, { right: 0, ahead: 0, jump: i % seconds(1) === 0 }, meadow);
    next = step(next, visitor);
  }
  return next;
}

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
  const pulled = jump(start, 1);
  expect(isSwinging(pulled)).toBe(true);
  const later = wait(pulled, 20, far);
  expect(later.slipped).toBeGreaterThan(0.1);
  expect(later.slipped).toBeLessThan(0.6);
});

test('repaired: a few jumps are enough, and it stays repaired', () => {
  const repaired = wait(jump(start, 4), 2, far);
  expect(isRepaired(repaired)).toBe(true);
  expect(isRepaired(wait(jump(repaired, 2), 60, far))).toBe(true);
});

test('finished: from every state the sock shoots out and the bell rings, twice is like once', () => {
  for (const alarm of [start, jump(start, 1), jump(start, 3)]) {
    const done = finish(alarm);
    expect(finish(done)).toBe(done);
    const later = wait(done, 0.5, far);
    expect(isRepaired(later)).toBe(true);
    expect(isSwinging(wait(later, 5, far))).toBe(true);
    expect(finish(later)).toBe(later);
  }
});
