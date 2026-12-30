import { expect, test } from 'vitest';
import { STILL } from '../../core/walk.ts';
import { leanOn, UPRIGHT } from './lean.ts';
import { begin } from './ride.ts';
import { type Roll, STANDS } from './roll.ts';
import { DOOR } from './track.ts';

type Moment = Parameters<typeof leanOn>[1];

const SECOND = 60;
/** They stand at the blank wall. From there the door is on the right. */
const CALM: Moment = { before: STANDS, roll: STANDS, ride: null, strain: 0, hasBumped: false };
const NOBODY = { ...STILL, z: 9 };

/** `always` happens to them for two seconds, `once` only in the first step. Returns how far they lean in every step. */
function play(always: Moment, once: Partial<Moment> = {}) {
  let lean = UPRIGHT;
  return Array.from({ length: 2 * SECOND }, (_, i) => {
    lean = leanOn(lean, i > 0 ? always : { ...always, ...once }, NOBODY);
    return lean.at;
  });
}

test('they lean away from whoever pushes them, to the door', () => {
  const ride = { ...begin(STILL, -1), stage: 'pushes' as const };
  expect(play({ ...CALM, ride, strain: 1 }).at(-1)?.x).toBeGreaterThan(0.02);
});

test('in the bend they lean outwards, there that is towards the camera', () => {
  const roll = { ...STANDS, way: DOOR / 2, speed: 4 };
  expect(play({ ...CALM, before: roll, roll }).at(-1)?.z).toBeGreaterThan(0.1);
});

/** So many steps ago they have come to the door. */
const arrive = (steps: number): Roll => ({
  ...STANDS,
  arrival: { from: DOOR, high: 0, tips: 0, steps },
});

test.each<[string, number, Partial<Moment>]>([
  ['somebody stands in their way', 1, { before: { ...STANDS, speed: 2 } }],
  ['they bump against the end of the wall', -1, { hasBumped: true }],
  ['they fall back on their wheels', -1, { before: arrive(0), roll: arrive(99) }],
])('when %s, they swing once and stand', (_, side, hit) => {
  const leans = play(CALM, hit).map(({ x }) => x * side);
  const first = Math.max(...leans);
  expect(first).toBeGreaterThan(0.04);
  // On their way back they only go a little too far, and afterwards nothing trembles.
  expect(Math.min(...leans)).toBeGreaterThan(-first / 5);
  expect(leans.slice(SECOND).every((lean) => Math.abs(lean) < 0.001)).toBe(true);
});
