import { expect, test } from 'vitest';
import { finish, type Pizza, start } from './logic.ts';
import { noisesOf } from './noises.ts';

const heard = (before: Pizza, now: Pizza) => noisesOf(before, now).map(({ name }) => name);
const worn = (part: number): Pizza => ({ ...start, worn: part });

test('broken: at the table one hears nothing until somebody runs into it', () => {
  expect(heard(start, { ...start, steps: 1 })).toEqual([]);
  const table = { ...start.table, speed: { x: 0.5, y: 0, z: 0 } };
  expect(heard(start, { ...start, table })).toEqual(['pizza-rattle']);
});

test('being repaired: every thread snaps once, and the last one is the loudest', () => {
  const loud = [0.2, 0.45, 0.7, 0.95].flatMap((part) =>
    noisesOf(worn(part), worn(part + 0.1)).map((noise) => noise.loud ?? 1),
  );
  expect(loud).toHaveLength(4);
  expect(loud).toEqual([...loud].sort((one, other) => one - other));
  expect(heard(worn(0.3), worn(0.4))).toEqual([]);
});

test('repaired: a little later the bottle dives into the bin', () => {
  const done = finish(start);
  const after = (stepsTorn: number) => ({ ...done, stepsTorn });
  const all = Array.from({ length: 120 }, (_, i) => heard(after(i), after(i + 1)));
  expect(all.flat()).toEqual(['pizza-bin']);
});
