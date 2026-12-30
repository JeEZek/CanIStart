import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import { readModels } from '../../../tests/models.ts';
import { STILL } from '../../core/walk.ts';
import { createWhale } from './whale.ts';

/** Boards draw their words on a canvas. Here nobody reads them. */
beforeEach(() => {
  vi.stubGlobal('document', { createElement: () => ({ getContext: () => null }) });
});
afterEach(() => {
  vi.unstubAllGlobals();
});

const models = await readModels();

/** In how many of 600 steps he says something to somebody who is so far away. */
function talksTo(away: number): number {
  const { view, step, draw } = createWhale(models);
  const [, bubble] = view.children;
  return Array.from({ length: 600 }).filter(() => {
    step?.({ ...STILL, x: away });
    draw?.(0);
    return bubble?.visible;
  }).length;
}

test('the whale talks to somebody on the beach, but not to somebody who is too far away to read it', () => {
  expect(talksTo(24)).toBeGreaterThan(60);
  expect(talksTo(45)).toBe(0);
});
