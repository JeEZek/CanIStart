import { Vector3 } from 'three/webgpu';
import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import { readModels } from '../../../tests/models.ts';
import { handsOf } from '../../core/grab.ts';
import { NO_WISH } from '../../core/input.ts';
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
    alarm.step(far, false, NO_WISH);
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

test('while he pulls, the handle is in his hands and the rope reaches from the bell to it', async () => {
  const alarm = createAlarm(await readModels());
  const visitor = { ...STILL, x: 1, z: 1.4, turn: Math.PI };
  for (let i = 0; i < 60; i++) alarm.step(visitor, true, NO_WISH);
  alarm.draw(1);
  const { x, y, z } = handsOf(visitor, 0);
  const [handle, tied, end] = ['handle', 'rope0', 'rope5'].map((part) => placeOf(alarm, part));
  // Its zero point is a little above the knob that he holds.
  expect(handle?.distanceTo(new Vector3(x, y, z))).toBeLessThan(0.5);
  expect(end?.distanceTo(handle ?? new Vector3())).toBeLessThan(0.2);
  expect(tied?.distanceTo(placeOf(alarm, 'bell'))).toBeLessThan(1.7);
  expect(placeOf(alarm, 'bell').y - (tied?.y ?? 0)).toBeGreaterThan(0.8);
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
