import { expect, test } from 'vitest';
import { FULL_BEAUTY, Pace } from './pace.ts';

/** Draws so many pictures on a card that needs `atFull` milliseconds for one in full beauty. Returns the longest one at the end. */
function draw(pace: Pace, pictures: number, atFull: number): number {
  let took = 0;
  for (let i = 0; i < pictures; i++) {
    took = atFull * pace.look.work;
    pace.take(took);
  }
  return took;
}

test('a fast card keeps all the beauty', () => {
  const pace = new Pace(5);
  draw(pace, 3000, 6);
  expect(pace.look).toBe(FULL_BEAUTY);
});

test.each([15, 20, 30, 45])(
  'a card that needs %i ms begins with a look that is quick enough',
  (atFull) => {
    const pace = new Pace(atFull);
    expect(pace.look).not.toBe(FULL_BEAUTY);
    expect(atFull * pace.look.work).toBeLessThan(14);
  },
);

test('a very slow one gets the simplest picture and keeps it', () => {
  const pace = new Pace(200);
  const { look } = pace;
  draw(pace, 3000, 200);
  expect(pace.look).toBe(look);
});

test('if the world needs more than in the rehearsal, a quicker look comes after some pictures', () => {
  const pace = new Pace(8);
  draw(pace, 11, 32);
  expect(32 * pace.look.work).toBeLessThan(14);
});

test('single slow pictures say nothing', () => {
  const pace = new Pace(5);
  for (let i = 0; i < 400; i++) pace.take(i % 4 ? 6 : 60);
  expect(pace.look).toBe(FULL_BEAUTY);
});
