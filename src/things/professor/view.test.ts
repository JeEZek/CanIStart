import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import { readModels } from '../../../tests/models.ts';
import { NO_WISH } from '../../core/input.ts';
import { STILL, type Walker } from '../../core/walk.ts';
import { findParts } from '../../shared/model.ts';
import type { Thing } from '../contract.ts';
import { createProfessor } from './index.ts';
import { BOOKS, PEDESTAL_HIGH, PILE_HIGH } from './spots.ts';

/** Boards draw their words on a canvas. Here nobody reads them. */
beforeEach(() => {
  vi.stubGlobal('document', { createElement: () => ({ getContext: () => null }) });
});
afterEach(() => {
  vi.unstubAllGlobals();
});

const far: Walker = { ...STILL, z: 9 };

function wait(thing: Thing, steps: number): void {
  for (let i = 0; i < steps; i++) {
    thing.step(far, false, NO_WISH);
    thing.draw(0);
  }
}

/** Pulls one strip off at once and waits until nothing swings any more. */
function pullOff(thing: Thing): void {
  thing.step({ ...STILL, z: 2 }, false, NO_WISH);
  while (thing.grip) {
    const { root, most } = thing.grip;
    thing.step({ ...STILL, x: root.x, z: root.z + most }, true, NO_WISH);
    thing.draw(0);
  }
  wait(thing, 240);
}

test('the raised hand gives up first, then the head, then he lies on his back', async () => {
  const thing = createProfessor(await readModels());
  const { card, arm, head } = findParts(thing.view, ['card', 'arm', 'head']);
  wait(thing, 60);
  expect(card.position.y).toBe(PEDESTAL_HIGH);
  expect([arm.rotation.x, head.rotation.x]).toEqual([0, 0]);
  pullOff(thing);
  expect(arm.rotation.x).toBeGreaterThan(Math.PI / 2);
  expect(head.rotation.x).toBeCloseTo(0, 1);
  pullOff(thing);
  expect(head.rotation.x).toBeGreaterThan(0.5);
  expect(Math.abs(card.rotation.x)).toBeLessThan(0.1);
  pullOff(thing);
  expect(card.rotation.x).toBeCloseTo(-Math.PI / 2);
  expect(card.position.y).toBeLessThan(PEDESTAL_HIGH);
  expect(thing.isRepaired).toBe(true);
});

test('the real one leaps from his books to the middle, and all flowers follow him', async () => {
  const thing = createProfessor(await readModels());
  const flowers = Array.from({ length: 6 }, (_, i) => `flower${i}`);
  const bunches = Object.values(findParts(thing.view, flowers));
  const { prof } = findParts(thing.view, ['prof']);
  wait(thing, 60);
  expect(prof.position.x).toBeCloseTo(BOOKS.x, 0);
  expect(prof.position.y).toBeGreaterThanOrEqual(PILE_HIGH);
  for (const { position } of bunches) expect(position.y).toBeLessThan(PILE_HIGH);
  thing.finish();
  wait(thing, 300);
  expect(thing.isRepaired).toBe(true);
  expect(Math.hypot(prof.position.x, prof.position.z)).toBeCloseTo(0);
  expect(prof.position.y).toBeCloseTo(PEDESTAL_HIGH, 0);
  for (const { position } of bunches) {
    expect(position.y).toBeGreaterThan(PEDESTAL_HIGH);
    expect(Math.hypot(position.x, position.z)).toBeLessThan(1.6);
  }
});
