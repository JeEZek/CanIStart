import { describe, expect, test } from 'vitest';
import type { Wish } from './input.ts';
import { RUN_SPEED, STILL, type Walker, walk } from './walk.ts';

const still: Wish = { right: 0, ahead: 0, jump: false };
const right: Wish = { ...still, right: 1 };

function steps(count: number, wish: Wish, from = STILL): Walker {
  let walker = from;
  for (let i = 0; i < count; i++) walker = walk(walker, i === 0 ? wish : { ...wish, jump: false });
  return walker;
}

test('he runs and comes to full speed', () => {
  const walker = steps(60, right);
  expect(walker.x).toBeGreaterThan(4);
  expect(walker.speedX).toBeCloseTo(RUN_SPEED, 1);
  expect(walker.z).toBeCloseTo(0);
});

test('he looks where he runs', () => {
  expect(steps(60, right).turn).toBeCloseTo(Math.PI / 2, 1);
});

test('his legs know how far he has run', () => {
  const walker = steps(60, right);
  expect(walker.way).toBeCloseTo(walker.x);
});

test('he stops when nobody asks him to run', () => {
  const running = steps(60, right);
  expect(steps(60, still, running).speedX).toBeCloseTo(0, 2);
});

describe('jumping', () => {
  const jump: Wish = { ...still, jump: true };

  test('he comes down again', () => {
    expect(steps(15, jump).y).toBeGreaterThan(0.5);
    expect(steps(90, jump)).toMatchObject({ y: 0, rise: 0 });
  });

  test('he does not jump in the air', () => {
    const inTheAir = steps(10, jump);
    expect(walk(inTheAir, jump).rise).toBeLessThan(inTheAir.rise);
  });
});
