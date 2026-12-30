import { expect, test } from 'vitest';
import { SLAP_SECONDS } from '../ui/slap.ts';
import { THINGS_AT } from '../world/building/arrow.ts';
import { LONG, RUNS_AT } from '../world/building/clock.ts';
import { isListOpen } from './checks.ts';
import { ROOM } from './places.ts';
import { beginning, type Story, sayYes, sinceYes, tell } from './story.ts';

/** Every step from the first question until he has run for two seconds. */
const steps: Story[] = [beginning, sayYes(beginning)];
for (let last = steps[1]; last && sinceYes(last) < RUNS_AT + 2; steps.push(last))
  last = tell(last, { done: 0, all: 8 });

test('the list opens when the note of Kirill lies in its corner, before anybody may run', () => {
  const opens = steps.find(isListOpen);
  expect(opens?.chapter).toBe('shows');
  expect(opens && sinceYes(opens)).toBeGreaterThan(LONG.builds + SLAP_SECONDS);
  const later = steps.slice(steps.findIndex(isListOpen));
  expect(later.every(isListOpen)).toBe(true);
});

test('the arrow stops at every broken thing', () => {
  // Whoever moves a thing also has to tell the arrow.
  for (const { x, z } of ROOM)
    expect(
      THINGS_AT.some((at) => at.x === x && at.z === z),
      `${x}, ${z}`,
    ).toBe(true);
});
