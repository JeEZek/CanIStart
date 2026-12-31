import { expect, test } from 'vitest';
import { createChoice } from './choice.ts';

/** Goes through these numbers again and again. */
const rolls = (...numbers: readonly number[]) => {
  let i = 0;
  return () => numbers[i++ % numbers.length] ?? 0;
};

test('never takes the same one twice in a row, whatever the dice say', () => {
  const choose = createChoice(rolls(0, 0.3, 0.3, 0.99, 0.99, 0.5));
  const takes = Array.from({ length: 60 }, (_, i) => choose('step-grass', 6, i));
  for (let i = 1; i < takes.length; i++) expect(takes[i]).not.toBe(takes[i - 1]);
  for (const take of takes) expect(take).toBeLessThan(6);
});

test('every take has its turn', () => {
  const choose = createChoice(rolls(0, 0.2, 0.4, 0.6, 0.8, 0.99));
  const takes = Array.from({ length: 60 }, (_, i) => choose('step-grass', 4, i));
  expect([...new Set(takes)].sort()).toEqual([0, 1, 2, 3]);
});

test('a noise with only one take is heard again and again', () => {
  const choose = createChoice(rolls(0.7));
  expect([1, 2, 3].map((now) => choose('car-horn', 1, now))).toEqual([0, 0, 0]);
});

test('the same noise rests for a moment, another one does not wait for it', () => {
  const choose = createChoice(rolls(0.5));
  expect(choose('bump', 4, 1)).not.toBeNull();
  expect(choose('bump', 4, 1.05)).toBeNull();
  expect(choose('land', 4, 1.05)).not.toBeNull();
  expect(choose('bump', 4, 1.11)).not.toBeNull();
});

test('what is planned for later does not hold back the same noise until then', () => {
  const choose = createChoice(rolls(0.5));
  expect(choose('note', 4, 12)).not.toBeNull();
  expect(choose('note', 4, 10)).not.toBeNull();
});
