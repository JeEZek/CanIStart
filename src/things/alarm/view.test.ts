import { Mesh, Vector3 } from 'three/webgpu';
import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import { readModels } from '../../../tests/models.ts';
import { handsOf } from '../../core/grab.ts';
import { NO_WISH } from '../../core/input.ts';
import { STEP_SECONDS } from '../../core/steps.ts';
import { STILL } from '../../core/walk.ts';
import type { Thing } from '../contract.ts';
import { LEG } from './crew/pose.ts';
import { HOSE } from './crew/stations.ts';
import { createAlarm } from './index.ts';
import { BEDS } from './places.ts';

/** Boards draw their words on a canvas. Here nobody reads them. */
beforeEach(() => {
  vi.stubGlobal('document', { createElement: () => ({ getContext: () => null }) });
});
afterEach(() => {
  vi.unstubAllGlobals();
});

const far = { ...STILL, x: 8, z: 8 };
/** Here the ground is a little higher than in the middle. */
const HIGHER = 0.1;

/** Ten pictures in a second are enough to see everything. */
const DRAWS_EVERY = 6;

function pass(alarm: Thing, seconds: number): void {
  for (let i = 1; i <= seconds / STEP_SECONDS; i++) {
    alarm.step(far, false, NO_WISH);
    if (i % DRAWS_EVERY === 0) alarm.draw(0.5);
  }
}

/** The bell rings by itself, and then so many seconds pass. */
async function ring(seconds: number): Promise<Thing> {
  const alarm = createAlarm(await readModels(), () => HIGHER);
  pass(alarm, 0.5);
  alarm.finish();
  pass(alarm, seconds);
  return alarm;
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
    const [head, helmet] = [`man${i + 1}Head`, `man${i + 1}Helmet`].map((n) => placeOf(alarm, n));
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

test('after the alarm they stand on their feet at the house and spray, and the sock lies in the grass', async () => {
  const alarm = await ring(11);
  for (const man of ['man1', 'man2']) {
    for (const foot of [`${man}FootL`, `${man}FootR`])
      expect(placeOf(alarm, foot).y, foot).toBeCloseTo(HIGHER + LEG.ankle, 1);
    const feet = placeOf(alarm, man);
    expect(Math.hypot(feet.x - HOSE.to.x, feet.z - HOSE.to.z)).toBeLessThan(1.4);
    const head = placeOf(alarm, `${man}Head`);
    expect(head.y).toBeGreaterThan(0.7);
    expect(placeOf(alarm, `${man}Helmet`).distanceTo(head)).toBeLessThan(0.35);
  }
  // The water comes out of the pipe in the hand of the first one.
  expect(placeOf(alarm, 'pipe').distanceTo(placeOf(alarm, 'man1ArmL'))).toBeLessThan(0.5);
  expect(placeOf(alarm, 'sock').y).toBeLessThan(0.7);
});

test('in the end the second one lies in his bed again and has hung up his helmet', async () => {
  const alarm = await ring(27);
  const [, { x, z }] = BEDS;
  const head = placeOf(alarm, 'man2Head');
  expect(Math.hypot(head.x - x, head.z - z)).toBeLessThan(1.2);
  expect(head.y).toBeLessThan(1);
  expect(placeOf(alarm, 'man2Helmet').distanceTo(head)).toBeGreaterThan(0.3);
});

test('nobody who is far away draws the hose, the water and its steam', async () => {
  const alarm = await ring(10);
  const count = () => {
    let meshes = 0;
    alarm.view.traverseVisible((part) => {
      if (part instanceof Mesh) meshes++;
    });
    return meshes;
  };
  const near = count();
  alarm.step({ ...STILL, z: 60 }, false, NO_WISH);
  alarm.draw(0.5);
  expect(count()).toBeLessThanOrEqual(near - 4);
});
