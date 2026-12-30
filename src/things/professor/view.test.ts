import { Mesh } from 'three/webgpu';
import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import { readModels } from '../../../tests/models.ts';
import { NO_WISH } from '../../core/input.ts';
import { STILL, type Walker } from '../../core/walk.ts';
import { findParts } from '../../shared/model.ts';
import type { Thing } from '../contract.ts';
import { createProfessor } from './index.ts';
import { BOOKS, PEDESTAL_HIGH, PILE_HIGH } from './places.ts';
import { DONE } from './wayDown.ts';

/** Boards draw their words on a canvas. Here nobody reads them. */
beforeEach(() => {
  vi.stubGlobal('document', { createElement: () => ({ getContext: () => null }) });
});
afterEach(() => {
  vi.unstubAllGlobals();
});

const far: Walker = { ...STILL, z: 9 };

function wait(thing: Thing, steps: number, visitor = far): void {
  for (let i = 0; i < steps; i++) {
    thing.step(visitor, false, NO_WISH);
    thing.draw(0);
  }
}

test('the board stands on its lower edge, and then it lies on its face', async () => {
  const thing = createProfessor(await readModels());
  const { card, crease0, crease1 } = findParts(thing.view, ['card', 'crease0', 'crease1']);
  wait(thing, 60);
  expect(card.position.y).toBe(PEDESTAL_HIGH);
  expect(card.rotation.x).toBeCloseTo(0);
  // It is stiff, so nothing of it is folded.
  expect([crease0.scale.x, crease1.scale.x]).toEqual([0, 0]);
  thing.finish();
  wait(thing, DONE);
  expect(card.position.y).toBe(PEDESTAL_HIGH);
  expect(card.rotation.x).toBeGreaterThan(Math.PI / 2);
  expect(thing.isRepaired).toBe(true);
});

test('from far away he costs no more than what one sees from there', async () => {
  const thing = createProfessor(await readModels());
  const count = () => {
    let draws = 0;
    thing.view.traverseVisible((part) => {
      if (part instanceof Mesh) draws += part.castShadow ? 2 : 1;
    });
    return draws;
  };
  wait(thing, 1);
  const near = count();
  wait(thing, 1, { ...STILL, z: 30 });
  expect(count()).toBe(near - 1);
  expect(count()).toBeLessThanOrEqual(7);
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
