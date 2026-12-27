import { expect, test } from 'vitest';
import { EMPTY_HANDS, handle } from '../../core/grab.ts';
import { NO_WISH } from '../../core/input.ts';
import { type Land, STILL, standAt, type Walker, walk } from '../../core/walk.ts';
import { OBSTACLES } from './index.ts';
import { finish, gripOf, type Hand, isRepaired, start, step } from './logic.ts';
import { EXTRA_FINGERS, HOMES } from './sizes.ts';

const at = (z: number, x = 0): Walker => ({ ...STILL, x, z, turn: Math.PI });
const left = (hand: Hand) => hand.fingers.filter(({ flight }) => !flight).length;

function play(hand: Hand, visitor: Walker, isHeld: boolean, steps: number): Hand {
  let now = hand;
  for (let i = 0; i < steps; i++) now = step(now, visitor, isHeld);
  return now;
}
/** He stands there for a moment, takes it and pulls. */
const pullOff = (hand: Hand) =>
  step(play(step(hand, at(2), false), at(2), true, 20), at(4.5), true);

test('broken: there are three fingers too many', () => {
  expect(left(start)).toBe(EXTRA_FINGERS);
  expect(isRepaired(start)).toBe(false);
});

test('a finger beckons to somebody who is near, but it does not come to him by itself', () => {
  const home = HOMES[1]?.tip ?? { x: 0, y: 0 };
  const waves = (z: number) =>
    Array.from({ length: 90 }, (_, i) => play(start, at(z), false, 60 + i).fingers[1]?.tip.at);
  const near = waves(4);
  expect(Math.max(...near.map((tip) => (tip?.x ?? 0) - home.x))).toBeGreaterThan(0.12);
  expect(Math.min(...near.map((tip) => tip?.y ?? 0))).toBeGreaterThan(home.y - 0.3);
  for (const tip of waves(9)) expect(tip?.x).toBeCloseTo(home.x);
});

test('jumping in front of it changes nothing', () => {
  expect(left(play(start, { ...at(1.5), y: 0.8 }, false, 60))).toBe(EXTRA_FINGERS);
});

test('being repaired: pulled a little it holds, pulled far one finger comes off, not more', () => {
  const pulled = play(start, at(3), true, 60);
  expect(left(pulled)).toBe(EXTRA_FINGERS);
  expect(pulled.lean.at.z).toBeGreaterThan(0.03);
  const off = pullOff(start);
  expect(left(off)).toBe(EXTRA_FINGERS - 1);
  expect(left(step(off, at(4.5), false))).toBe(EXTRA_FINGERS - 1);
});

test('let go, it snaps past its place and calms down there', () => {
  let hand = play(start, at(3.5), true, 60);
  const home = HOMES[1]?.tip ?? { z: 0 };
  let least = Number.POSITIVE_INFINITY;
  for (let i = 0; i < 240; i++) {
    hand = step(hand, at(9), false);
    least = Math.min(least, hand.fingers[1]?.tip.at.z ?? 0);
  }
  expect(least).toBeLessThan(home.z - 0.2);
  expect(hand.fingers[1]?.tip.at.z).toBeCloseTo(home.z, 2);
});

test('repaired: after three fingers there is nothing left to grab', () => {
  const repaired = pullOff(pullOff(pullOff(start)));
  expect(isRepaired(repaired)).toBe(true);
  expect(gripOf(step(repaired, at(2), false))).toBeNull();
});

/** The hand is turned a little in the world, but the arrow keys are not. */
const TURNED = 0.1;
/** Plays with the hands and legs of the game: he goes to the next finger, takes it, and always pulls into the same direction. */
function pullAll(x: number, z: number, way: number): number {
  const land: Land = { heightAt: () => 0, obstacles: OBSTACLES };
  const [right, ahead] = [Math.sin(way + TURNED), Math.cos(way + TURNED)];
  let [hand, visitor, grasp] = [start, standAt(x, z, land), EMPTY_HANDS];
  let steps = 0;
  for (; !isRepaired(hand) && steps < 1800; steps++) {
    const runs = grasp.isHolding ? { right, ahead, jump: false } : NO_WISH;
    const handled = handle(grasp, visitor, { ...runs, grabs: 'far' }, gripOf(hand));
    grasp = handled.grasp;
    visitor = { ...walk(handled.walker, handled.wish, land), turn: handled.walker.turn };
    hand = step(hand, visitor, grasp.isHolding);
  }
  return steps / 60;
}

test.each([
  ['up', 0],
  ['up and right, where the sign stands,', 1],
  ['right', 2],
  ['down and right', 3],
  ['down', 4],
  ['down and left', 5],
  ['left', 6],
  ['up and left', 7],
])('repaired: whoever pulls %s with the keys has all fingers in 8 to 15 seconds', (_, eighth) => {
  for (const [x, z] of [
    [0, 5],
    [3.2, 1],
    // From here they come, along the road.
    [4.7, 4],
    [5.5, -2.5],
    [-4, -2],
  ] as const) {
    const seconds = pullAll(x, z, (eighth * Math.PI) / 4);
    expect(seconds, `from ${x}, ${z}`).toBeGreaterThan(8);
    expect(seconds, `from ${x}, ${z}`).toBeLessThan(15);
  }
});

test('finished: from the start or in the middle all extra fingers are gone, twice is like once', () => {
  for (const hand of [start, play(start, at(3), true, 30), pullOff(start)]) {
    const done = finish(hand);
    expect(isRepaired(done)).toBe(true);
    expect(finish(done)).toBe(done);
  }
});
