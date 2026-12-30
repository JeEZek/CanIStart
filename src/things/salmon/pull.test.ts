import { expect, test } from 'vitest';
import { EMPTY_HANDS, handle } from '../../core/grab.ts';
import { NO_WISH } from '../../core/input.ts';
import { STILL, type Walker, walk } from '../../core/walk.ts';
import { solidSign } from '../../shared/sign.ts';
import { LEAP_STEPS } from './leap.ts';
import {
  ENOUGH,
  FISH,
  finish,
  gripOf,
  isRepaired,
  PARTY,
  type Shoal,
  start,
  step,
} from './pull.ts';

const BOTTOM = -0.26;
const at = (x: number, z: number, y = BOTTOM): Walker => ({ ...STILL, x, y, z });
const nobody = at(20, 20);

function wait(shoal: Shoal, steps: number, visitor = nobody): Shoal {
  let next = shoal;
  for (let i = 0; i < steps; i++) next = step(next, visitor, false);
  return next;
}
/** He holds the chosen slice and stays so far away from it, because he runs or because it drags him along. */
function hold(shoal: Shoal, far: number, steps: number): Shoal {
  let next = shoal;
  for (let i = 0; i < steps && gripOf(next); i++) {
    const { root } = gripOf(next) ?? { root: STILL };
    next = step(next, at(root.x, root.z + far), true);
  }
  return next;
}
const HARD = 1.8;
const SOFTLY = 1;
const alive = ({ fish }: Shoal) => fish.filter(({ isAlive }) => isAlive).length;
const inTheAir = ({ fish }: Shoal) => fish.filter(({ leap }) => leap).length;
/** He takes the next one, pulls until it comes out, and waits until it is back in the water. */
const catchOne = (shoal: Shoal) => wait(hold(wait(shoal, 1), HARD, 300), LEAP_STEPS + 1);

test('broken: six slices swim, and nothing changes while nobody is there', () => {
  const later = wait(start, 1000);
  expect(later.fish).toHaveLength(FISH);
  expect(alive(later)).toBe(0);
  expect(isRepaired(later)).toBe(false);
});

test('whoever runs through a slice or jumps on it only frightens it', () => {
  let shoal = start;
  let splashes = 0;
  for (let i = 0; i < 1200; i++) {
    const { x, z } = shoal.fish[i % FISH] ?? STILL;
    shoal = step(shoal, at(x + 0.1, z, i % 40 < 20 ? BOTTOM : 0.6), false);
    splashes += shoal.splashes.filter(({ age }) => age === 0).length;
  }
  expect(splashes).toBeGreaterThan(5);
  expect(alive(shoal) + inTheAir(shoal)).toBe(0);
});

test('the nearest slice comes to look at him and waves with its tail, but he has to take it', () => {
  const near = wait(start, 300, at(0, 8));
  const { root } = gripOf(near) ?? { root: STILL };
  expect(Math.hypot(root.x, 8 - root.z)).toBeLessThan(3.5);
  expect(near.fish[near.chosen]?.tail.y).toBeGreaterThan(0.35);
  expect(gripOf(wait(near, 600, at(0, 8)))?.root.x).toBeCloseTo(root.x, 0);
});

test('he does not change his mind because another slice is a little nearer', () => {
  const [first, second] = start.fish;
  if (!first || !second) throw new Error('nobody swims');
  const between = (part: number) =>
    at(first.x + (second.x - first.x) * part, first.z + (second.z - first.z) * part);
  expect(step(start, between(0.55), false).chosen).toBe(0);
  expect(step(start, between(0.9), false).chosen).toBe(1);
});

test('somebody who only holds a slice does not get it out of the water', () => {
  const held = hold(wait(start, 1), SOFTLY, 1200);
  expect(alive(held) + inTheAir(held)).toBe(0);
  expect(held.fish[held.chosen]?.tired).toBe(0);
});

test('nobody swims through anybody else, not even when he chases them around', () => {
  let shoal = catchOne(start);
  let least = Number.POSITIVE_INFINITY;
  for (let i = 0; i < 3000; i++) {
    shoal = step(shoal, at(Math.sin(i / 90) * 4, Math.cos(i / 90) * 4), false);
    for (const one of shoal.fish)
      for (const other of shoal.fish)
        if (one !== other) least = Math.min(least, Math.hypot(one.x - other.x, one.z - other.z));
  }
  expect(least).toBeGreaterThan(0.7);
});

test('the others keep away from his fight', () => {
  let shoal = wait(start, 1);
  for (let i = 0; i < 1200; i++) {
    shoal = hold(shoal, SOFTLY, 1);
    const { tail, nose } = shoal.fish[shoal.chosen] ?? { tail: STILL, nose: STILL };
    const [x, z] = [(tail.x + nose.x) / 2, (tail.z + nose.z) / 2];
    const others = shoal.fish.filter((_, k) => k !== shoal.chosen);
    if (i > 60)
      for (const one of others) expect(Math.hypot(one.x - x, one.z - z)).toBeGreaterThan(1);
  }
});

test('it splashes when he falls into the water, but not when he walks into it', () => {
  const walked = step({ ...start, high: 0.02 }, at(0, 7, -0.01), false);
  expect(walked.splashes).toHaveLength(0);
  const fallen = step({ ...start, high: 0 }, at(0, 5), false);
  expect(fallen.splashes).toMatchObject([{ x: 0, z: 5 }]);
});

test('being repaired: pulled hard, one slice comes out and falls back alive, the others do not', () => {
  const pulled = hold(wait(start, 1), HARD, 300);
  expect(inTheAir(pulled)).toBe(1);
  expect(gripOf(pulled)).toBeNull();
  const back = wait(pulled, LEAP_STEPS);
  expect(alive(back)).toBe(1);
  expect(inTheAir(back)).toBe(0);
  expect(isRepaired(back)).toBe(false);
});

test('he lets go in the middle, and what he has won stays', () => {
  const begun = hold(wait(start, 1), HARD, 40);
  const { tired, x, z } = begun.fish[begun.chosen] ?? { tired: 0, x: 0, z: 0 };
  expect(tired).toBeGreaterThan(0.5);
  const free = wait(begun, 200, at(x * 2, z * 2));
  expect(alive(free) + inTheAir(free)).toBe(0);
  expect(free.fish[begun.chosen]?.tired).toBe(tired);
  expect(inTheAir(hold(free, HARD, 40))).toBe(1);
});

test('the fourth one throws him over, and nobody has to run after the last two', () => {
  let shoal = start;
  for (let i = 1; i <= ENOUGH; i++) {
    expect(gripOf(wait(shoal, 1))?.isSoft).toBe(i < ENOUGH);
    shoal = catchOne(shoal);
  }
  expect(alive(wait(shoal, LEAP_STEPS))).toBe(FISH);
  const done = wait(shoal, LEAP_STEPS + PARTY);
  expect(isRepaired(done)).toBe(true);
  expect(gripOf(done)).toBeNull();
  expect(alive(wait(done, 1000))).toBe(FISH);
  expect(isRepaired(wait(done, 1000))).toBe(true);
});

/** Plays with the hands and legs of the game: he goes to the next slice, takes it, and always pulls into the same direction. */
function play(right: number, ahead: number): number {
  const land = { heightAt: () => BOTTOM, obstacles: solidSign({ x: 1.25, z: -4.7 }) };
  let [shoal, visitor, grasp] = [start, at(0, 7), EMPTY_HANDS];
  let steps = 0;
  for (let first = 0; !isRepaired(shoal) && steps < 3600; first ||= Number(grasp.isHolding)) {
    const runs = grasp.isHolding ? { right, ahead, jump: false } : NO_WISH;
    const handled = handle(grasp, visitor, { ...runs, grabs: 'far' }, gripOf(shoal));
    grasp = handled.grasp;
    visitor = { ...walk(handled.walker, handled.wish, land), turn: handled.walker.turn };
    shoal = step(shoal, visitor, grasp.isHolding);
    steps += first;
  }
  return steps / 60;
}

const SLANTED = Math.SQRT1_2;
test.each([
  ['to the camera', 0, -1],
  ['away from it', 0, 1],
  ['to the left', -1, 0],
  ['to the right', 1, 0],
  ['to the camera and to the left', -SLANTED, -SLANTED],
  ['to the camera and to the right', SLANTED, -SLANTED],
  ['away from it and to the left', -SLANTED, SLANTED],
  ['away from it and to the right', SLANTED, SLANTED],
])('repaired: whoever pulls %s has it in 8 to 20 seconds', (_, right, ahead) => {
  const seconds = play(right, ahead);
  expect(seconds).toBeGreaterThan(8);
  expect(seconds).toBeLessThan(20);
});

test('finished: from every state all slices jump and come back alive, twice is like once', () => {
  const begun = hold(wait(start, 1), HARD, 30);
  for (const shoal of [start, begun, hold(begun, HARD, 300), catchOne(start)]) {
    const done = finish(shoal);
    expect(isRepaired(done)).toBe(true);
    expect(done.fish.every(({ isAlive, leap }) => isAlive || leap)).toBe(true);
    expect(finish(done)).toBe(done);
    expect(alive(wait(done, LEAP_STEPS))).toBe(FISH);
    expect(isRepaired(wait(done, 1000))).toBe(true);
  }
});
