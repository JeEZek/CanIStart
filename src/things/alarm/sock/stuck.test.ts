import { Matrix4, Vector3 } from 'three/webgpu';
import { expect, test } from 'vitest';
import { NO_WISH } from '../../../core/input.ts';
import { STILL } from '../../../core/walk.ts';
import { actOf } from '../act.ts';
import { start, step } from '../logic.ts';
import { createLine } from './escape.ts';
import { toeOf } from './knots.ts';
import { layStuck } from './stuck.ts';

/** The bell hangs still. */
const BELL = new Matrix4().makeTranslation(0, 4.15, -0.5);
const HANDS = new Vector3(0.8, 1.4, 0);

test('the sock reaches from deep in the bell to the toe that dangles, and later to his hands', () => {
  const line = createLine();
  layStuck(line, start, 1, BELL, HANDS);
  expect(line[0]?.y).toBeGreaterThan(3.4);
  const { x, y, z } = toeOf(start.sock);
  expect(line.at(-1)?.distanceTo(new Vector3(x, y, z))).toBeCloseTo(0);

  let alarm = step(start, { ...STILL, z: 1 }, true, NO_WISH, () => 0);
  for (let i = 0; i < 40; i++)
    alarm = step(alarm, actOf(alarm)?.walker ?? STILL, false, NO_WISH, () => 0);
  layStuck(line, alarm, 1, BELL, HANDS);
  expect(line[0]?.y).toBeGreaterThan(3.4);
  expect(line.at(-1)?.distanceTo(HANDS)).toBeLessThan(0.45);
});
