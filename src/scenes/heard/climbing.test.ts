import { expect, test } from 'vitest';
import { momentOf, namesOf } from '../../../tests/moment.ts';
import { createClimbing } from './climbing.ts';
import type { Moment } from './moment.ts';

const PLACE = { x: 0, y: 0, z: 0 };
const climbs = (part: number) =>
  momentOf({ him: { climb: { part, edge: PLACE, goal: PLACE, from: { ...PLACE, part: 0 } } } });
const slides = momentOf({ him: { slides: true } });

function hear(...moments: readonly Moment[]) {
  const climbing = createClimbing();
  return moments.slice(1).flatMap((now, i) => climbing(now, moments[i] ?? now));
}

test('he takes the edge, pulls himself up and sets his foot on it', () => {
  const heard = hear(momentOf(), climbs(0), climbs(0.2), climbs(0.4), climbs(0.95), momentOf());
  expect(namesOf(heard)).toEqual(['climb', 'heave', 'step-grass']);
});

test('whoever lets go before he is up only took the edge', () => {
  expect(namesOf(hear(momentOf(), climbs(0), climbs(0.2), momentOf()))).toEqual(['climb']);
});

test('down a roof one hears his trousers again and again, a little louder every time', () => {
  const heard = hear(momentOf(), ...Array.from({ length: 40 }, () => slides), momentOf());
  expect(namesOf(heard)).toEqual(['slide', 'slide', 'slide']);
  const loud = heard.map((noise) => noise.loud ?? 1);
  expect(loud).toEqual([...loud].sort((one, other) => one - other));
});
