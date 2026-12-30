import { expect, test } from 'vitest';
import { readModels } from '../../../tests/models.ts';
import { NO_WISH } from '../../core/input.ts';
import { STILL } from '../../core/walk.ts';
import type { Thing } from '../contract.ts';
import { createSalmon } from './index.ts';

// The signs are written on a canvas. Nobody reads them here.
Object.assign(globalThis, { document: { createElement: () => ({ getContext: () => null }) } });

const create = async () => createSalmon(await readModels(), () => -0.26);
/** So many meshes are drawn now. The sign is always there. */
const drawn = ({ view }: Thing) => view.children.filter(({ visible }) => visible).length;

function pass(salmon: Thing, steps: number, visitor = STILL, jump = false): void {
  for (let i = 0; i < steps; i++)
    salmon.step(salmon.act?.walker ?? visitor, false, { ...NO_WISH, jump });
  salmon.draw(0);
}

test('the water is only drawn while somebody throws a slice into it', async () => {
  const salmon = await create();
  pass(salmon, 300);
  expect(drawn(salmon)).toBe(2);
  pass(salmon, 1, STILL, true);
  const seen = Array.from({ length: 150 }, () => {
    pass(salmon, 1);
    return drawn(salmon);
  });
  // The slices, the fish with its tail, drops, foam and the column.
  expect(Math.max(...seen)).toBe(7);
});

test('from far away nobody draws the fish', async () => {
  const salmon = await create();
  salmon.finish();
  pass(salmon, 200);
  // The fish, their tails and the note.
  expect(drawn(salmon)).toBe(4);
  pass(salmon, 200, { ...STILL, x: 50 });
  expect(drawn(salmon)).toBe(2);
});
