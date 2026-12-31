import { expect, test } from 'vitest';
import { momentOf, namesOf } from '../../../tests/moment.ts';
import { RUN_SPEED, STILL } from '../../core/walk.ts';
import { STEP_LENGTH } from '../../world/visitor/moves.ts';
import { createFeet } from './feet.ts';
import type { Moment } from './moment.ts';

/** What one hears while he goes from one moment to the next one. */
function walk(moments: readonly Moment[]) {
  const feet = createFeet();
  return moments.slice(1).flatMap((now, i) => feet(now, moments[i] ?? now));
}
const runs = (steps: number, speedX: number, others: Partial<Moment> = {}) =>
  Array.from({ length: steps }, (_, i) => ({
    ...momentOf({ him: { way: (i * speedX) / 60, speedX } }),
    ...others,
  }));

test('nothing while he stands still', () => {
  expect(walk(runs(120, 0))).toEqual([]);
});

test('one noise for every step on the grass, and one foot is a little lower than the other', () => {
  const heard = walk(runs(61, RUN_SPEED));
  expect(heard).toHaveLength(RUN_SPEED / STEP_LENGTH);
  expect(new Set(namesOf(heard))).toEqual(new Set(['step-grass']));
  expect(new Set(heard.map(({ pitch }) => pitch)).size).toBe(2);
});

test('whoever walks slowly steps more softly', () => {
  const [slow] = walk(runs(120, 1));
  const [fast] = walk(runs(60, RUN_SPEED));
  expect(slow?.loud ?? 1).toBeLessThan(fast?.loud ?? 0);
});

test('while he pulls his feet run on the spot', () => {
  const moments = [0, 0.9, 1.3].map((steps) =>
    momentOf({ grasp: { isHolding: true, slipped: steps * STEP_LENGTH } }),
  );
  expect(namesOf(walk(moments))).toEqual(['step-grass']);
});

test('no steps when something else moves him', () => {
  const act = { deed: 'rides', walker: STILL, part: 1 } as const;
  expect(walk(runs(60, RUN_SPEED, { act }))).toEqual([]);
});

test('he jumps and comes down again, and with bent knees he makes no step', () => {
  const at = (rise: number, way = 0) => momentOf({ him: { rise, way } });
  const heard = walk([at(0), at(5.8), at(1), at(-4.8), at(0), at(0, STEP_LENGTH)]);
  expect(namesOf(heard)).toEqual(['jump', 'land', 'step-grass']);
});

test('the harder he comes down, the louder it is. A stair is not a fall', () => {
  const fall = (speed: number) =>
    walk([momentOf({ him: { rise: -speed } }), momentOf()]).map(({ loud }) => loud ?? 1);
  expect(fall(1)).toEqual([]);
  expect(fall(3)[0]).toBeLessThan(fall(4.8)[0] ?? 0);
  expect(fall(20)).toEqual(fall(9));
});
