import { expect, test } from 'vitest';
import type { Noise } from '../../shared/noise.ts';
import type { Thing } from '../../things/contract.ts';
import { noisesOfThings } from './things.ts';

const thingWith = (noises?: readonly Noise[]) => ({ noises }) as unknown as Thing;
const spot = { x: 10, z: 20, turn: Math.PI / 2 };

test('quiet things say nothing', () => {
  const all = [thingWith(), thingWith([])].map((thing) => ({ thing, spot, height: 0 }));
  expect(noisesOfThings(all)).toEqual([]);
});

test('what a thing tells from its own small world is somewhere in the large one', () => {
  const noises: readonly Noise[] = [
    { name: 'land', at: { x: 0, z: 2 }, loud: 0.5 },
    { name: 'take' },
  ];
  const [horn, take] = noisesOfThings([{ thing: thingWith(noises), spot, height: 0 }]);
  expect(horn).toMatchObject({ name: 'land', loud: 0.5 });
  expect(horn?.at?.x).toBeCloseTo(12);
  expect(horn?.at?.z).toBeCloseTo(20);
  expect(take).toEqual({ name: 'take' });
});
