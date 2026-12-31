import { expect, test } from 'vitest';
import { momentOf, namesOf } from '../../../tests/moment.ts';
import { STILL } from '../../core/walk.ts';
import { createHands } from './hands.ts';
import type { Moment } from './moment.ts';

const holds = (stretch: number) => momentOf({ grasp: { isHolding: true, stretch } });
const leans = (part: number) => ({
  ...momentOf(),
  act: { deed: 'tugs', walker: STILL, part } as const,
});
/** He stretches it more and more, for so many steps. */
const pulls = (steps: number, how: (part: number) => Moment = holds) =>
  Array.from({ length: steps }, (_, i) => how((i + 1) / steps));

function hear(...moments: readonly Moment[]) {
  const hands = createHands();
  return moments.slice(1).flatMap((now, i) => hands(now, moments[i] ?? now));
}

test('he takes it, it creaks a few times, and with one soft pop it comes off', () => {
  const heard = hear(momentOf(), ...pulls(180), momentOf({ grasp: { fallen: 1 } }));
  expect(namesOf(heard)).toEqual(['take', 'stretch', 'stretch', 'stretch', 'comes-off']);
});

test('the farther he stretches it, the louder and the higher it creaks', () => {
  const heard = hear(momentOf(), ...pulls(180)).filter(({ name }) => name === 'stretch');
  for (const what of ['loud', 'pitch'] as const) {
    const all = heard.map((noise) => noise[what] ?? 1);
    expect(all).toEqual([...all].sort((one, other) => one - other));
  }
});

test('while he only holds it nothing creaks', () => {
  const still = Array.from({ length: 200 }, () => holds(0.5));
  expect(namesOf(hear(momentOf(), holds(0.5), ...still))).toEqual(['take', 'stretch']);
});

test('however quickly he pulls, two creaks never come right after each other', () => {
  const wild = Array.from({ length: 60 }, (_, i) => holds(i % 2));
  expect(namesOf(hear(momentOf(), ...wild))).toEqual(['take', 'stretch', 'stretch']);
});

test('he lets go of something that is stretched, and it slips back', () => {
  expect(namesOf(hear(holds(0.6), momentOf()))).toEqual(['let-go']);
  expect(namesOf(hear(holds(0.05), momentOf()))).toEqual([]);
});

test('the rope of the professor creaks too when he leans back', () => {
  const heard = namesOf(hear(leans(0), ...pulls(180, leans)));
  expect(heard).toEqual(['stretch', 'stretch', 'stretch']);
});
