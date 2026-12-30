import { expect, test } from 'vitest';
import { HOUSES_AT, reaches, THINGS_AT } from './arrow.ts';
import { RUNS_AT, SPANS } from './clock.ts';
import { planDust } from './puffs.ts';

const puffs = planDust(THINGS_AT);

test('there is dust exactly when something hits the ground', () => {
  const hits = [
    ...HOUSES_AT.map((place) => reaches('houses', place)),
    ...THINGS_AT.map((place) => reaches('things', place)),
  ];
  const times = new Set(puffs.map(({ at }) => at));
  for (const at of hits) expect(times).toContain(at);
  // One more is the visitor, who falls on the road.
  const last = [...times].filter((at) => !hits.includes(at));
  expect(last).toHaveLength(1);
  expect(last[0]).toBeGreaterThan(RUNS_AT);
});

test('nothing hides the picture while the colour comes', () => {
  const [from, to] = SPANS.colour;
  const seen = puffs.filter(({ at, long }) => at < to && at + long > from);
  expect(seen).toEqual([]);
});

test('a house makes more dust than a sign', () => {
  const countAt = (at: number) => puffs.filter((puff) => puff.at === at).length;
  const [house, thing] = [HOUSES_AT[0], THINGS_AT[0]];
  if (!house || !thing) throw new Error('There is nothing to build.');
  expect(countAt(reaches('houses', house))).toBeGreaterThan(countAt(reaches('things', thing)));
});
