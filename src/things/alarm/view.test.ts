import { Vector3 } from 'three/webgpu';
import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import { readModels } from '../../../tests/models.ts';
import { STEP_SECONDS } from '../../core/steps.ts';
import { STILL } from '../../core/walk.ts';
import type { Thing } from '../contract.ts';
import { createAlarm } from './index.ts';
import { BEDS, HOUSE } from './places.ts';

/** Boards draw their words on a canvas. Here nobody reads them. */
beforeEach(() => {
  vi.stubGlobal('document', { createElement: () => ({ getContext: () => null }) });
});
afterEach(() => {
  vi.unstubAllGlobals();
});

const far = { ...STILL, x: 8, z: 8 };

function pass(alarm: Thing, seconds: number): void {
  for (let i = 0; i < seconds / STEP_SECONDS; i++) {
    alarm.step(far, false);
    alarm.draw(0);
  }
}

/** Where a part of the model is. */
function placeOf({ view }: Thing, name: string): Vector3 {
  view.updateMatrixWorld();
  const part = view.getObjectByName(name);
  if (!part) throw new Error(`There is no ${name}.`);
  return part.getWorldPosition(new Vector3());
}

test('while nobody rings, both firemen lie in their beds and their helmets hang beside them', async () => {
  const alarm = createAlarm(await readModels());
  pass(alarm, 1);
  BEDS.forEach(({ x, z }, i) => {
    const [head, helmet] = ['Head', 'Helmet'].map((part) => placeOf(alarm, `man${i + 1}${part}`));
    expect(head?.y).toBeLessThan(1);
    expect(Math.abs((head?.x ?? 0) - x)).toBeLessThan(1);
    expect(helmet?.distanceTo(new Vector3(x, 1, z))).toBeLessThan(1.3);
    expect(helmet?.distanceTo(head ?? new Vector3())).toBeGreaterThan(0.4);
  });
});

test('after the alarm they stand at the house with their helmets on, and the sock lies in the grass', async () => {
  const alarm = createAlarm(await readModels());
  pass(alarm, 0.5);
  alarm.finish();
  pass(alarm, 9);
  for (const man of ['man1', 'man2']) {
    const feet = placeOf(alarm, man);
    expect(feet.y).toBeCloseTo(0);
    expect(feet.distanceTo(new Vector3(HOUSE.x, 0, HOUSE.z))).toBeLessThan(3);
    const [head, helmet] = [placeOf(alarm, `${man}Head`), placeOf(alarm, `${man}Helmet`)];
    expect(helmet.distanceTo(head)).toBeLessThan(0.3);
  }
  expect(placeOf(alarm, 'sock').y).toBeLessThan(0.6);
});
