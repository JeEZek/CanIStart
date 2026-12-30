import { describe, expect, test } from 'vitest';
import type { Wish } from './input.ts';
import { STEP_SECONDS } from './steps.ts';
import { JUMP_SPEED, type Land, RUN_SPEED, standAt, type Walker, walk } from './walk.ts';

const still: Wish = { right: 0, ahead: 0, jump: false };
const right: Wish = { ...still, right: 1 };
const flat: Land = { heightAt: () => 0, obstacles: [] };

function steps(count: number, wish: Wish, land: Land, from = standAt(0, 0, land)): Walker {
  let walker = from;
  for (let i = 0; i < count; i++)
    walker = walk(walker, i === 0 ? wish : { ...wish, jump: false }, land);
  return walker;
}

test('he runs and comes to full speed', () => {
  const walker = steps(60, right, flat);
  expect(walker.x).toBeGreaterThan(0.8 * RUN_SPEED);
  expect(walker.speedX).toBeCloseTo(RUN_SPEED, 1);
  expect(walker.z).toBeCloseTo(0);
});

test('he looks where he runs', () => {
  expect(steps(60, right, flat).turn).toBeCloseTo(Math.PI / 2, 1);
});

test('his legs know how far he has run', () => {
  const walker = steps(60, right, flat);
  expect(walker.way).toBeCloseTo(walker.x);
});

test('he stops when nobody asks him to run', () => {
  const running = steps(60, right, flat);
  expect(steps(60, still, flat, running).speedX).toBeCloseTo(0, 2);
});

describe('jumping', () => {
  const jump: Wish = { ...still, jump: true };

  test('he comes down again', () => {
    expect(steps(15, jump, flat).y).toBeGreaterThan(0.5);
    expect(steps(90, jump, flat)).toMatchObject({ y: 0, rise: 0 });
  });

  test('he does not jump in the air', () => {
    const inTheAir = steps(10, jump, flat);
    expect(walk(inTheAir, jump, flat).rise).toBeLessThan(inTheAir.rise);
  });
});

test('he goes around what stands in the way', () => {
  const land: Land = { ...flat, obstacles: [{ x: 3, z: 0.2, radius: 1 }] };
  const walker = steps(240, right, land);
  expect(walker.x).toBeGreaterThan(5);
});

test('he follows a hill up and down without falling', () => {
  const land: Land = { ...flat, heightAt: (x) => Math.sin(x / 2) };
  const walker = steps(120, right, land);
  expect(walker.y).toBeCloseTo(land.heightAt(walker.x, 0));
});

test('over steps his feet go softly up and down again', () => {
  const steps: Land = {
    heightAt: (x) => 0.28 * Math.max(0, 4 - Math.floor(Math.abs(x - 5))),
    obstacles: [],
  };
  let walker = standAt(0, 0, steps);
  while (walker.x < 10) {
    const next = walk(walker, right, steps);
    expect(Math.abs(next.y - walker.y)).toBeLessThanOrEqual(JUMP_SPEED * STEP_SECONDS + 1e-9);
    expect(next.rise).toBe(0);
    walker = next;
  }
  expect(walker.y).toBe(0);
});

test('he climbs stairs step by step, but he does not run up a wall', () => {
  const stairs: Land = { heightAt: (x) => Math.min(2, Math.max(0, x)), obstacles: [] };
  const wall: Land = { heightAt: (x) => (x > 0.5 ? 2 : 0), obstacles: [] };
  const run = (land: Land) => {
    let walker = standAt(-1, 0, land);
    for (let i = 0; i < 90; i++) walker = walk(walker, { right: 1, ahead: 0, jump: false }, land);
    return walker;
  };
  expect(run(stairs).y).toBeCloseTo(2);
  expect(run(wall).y).toBe(0);
  expect(run(wall).x).toBeLessThan(0.5);
});

describe('on a steep roof', () => {
  /** It falls to the right by 45 degrees, and its lower end is half a meter above the ground. */
  const roof: Land = {
    heightAt: (x) => (x < 2 ? 2.5 - x : 0),
    slopeAt: (x) => (x < 2 ? { x: 1, z: 0 } : null),
    obstacles: [],
  };

  test('whoever stands still slides down feet first until he is on the ground', () => {
    const slides = steps(30, still, roof);
    expect(slides).toMatchObject({ slides: true, rise: 0 });
    expect(slides.turn).toBeCloseTo(Math.PI / 2, 1);
    expect(slides.x).toBeGreaterThan(0.5);
    expect(steps(120, still, roof)).toMatchObject({ y: 0, rise: 0 });
    expect(steps(120, still, roof).slides).toBeUndefined();
  });

  test('whoever runs up gets on slowly, but he does not sit down', () => {
    const up = steps(60, { ...still, right: -1 }, roof);
    expect(up.slides).toBeUndefined();
    expect(up.x).toBeLessThan(-1);
    expect(-up.x).toBeLessThan(0.6 * RUN_SPEED);
  });
});

describe('at a wall', () => {
  /** He runs against it and stands there for a moment. Then he jumps with these keys. Returns every step from there. */
  function jumpAt(high: number, keys: Wish): readonly Walker[] {
    const wall: Land = { heightAt: (x) => (x > 0 ? high : 0), obstacles: [] };
    let walker = steps(30, still, wall, steps(60, right, wall, standAt(-1, 0, wall)));
    return Array.from({ length: 60 }, (_, i) => {
      walker = walk(walker, { ...keys, jump: i === 0 }, wall);
      return walker;
    });
  }

  test.each([0.6, 0.9, 1.3])('he jumps and runs on, and so he gets over %d m', (high) => {
    const jump = jumpAt(high, right);
    expect(jump.at(-1)?.y).toBe(high);
    // No step lifts him more than his own jump does, and he is never above the wall with his feet below its edge.
    const lifts = jump.slice(1).map(({ y }, i) => y - (jump[i]?.y ?? 0));
    expect(Math.max(...lifts)).toBeLessThanOrEqual(JUMP_SPEED * STEP_SECONDS);
    expect(jump.filter(({ x, y }) => x > 0 && y < high)).toEqual([]);
  });

  test.each([0.6, 0.9, 1.3])('the jump alone does not bring him up %d m', (high) => {
    const jump = jumpAt(high, still);
    expect(Math.max(...jump.map(({ y }) => y))).toBeGreaterThan(0.9);
    expect(jump.at(-1)).toMatchObject({ y: 0, rise: 0 });
  });

  test('a wall that is too high stays too high', () => {
    expect(jumpAt(1.5, right).at(-1)?.y).toBe(0);
  });
});
