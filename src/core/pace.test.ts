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

test('while almost nothing is there, it does not become more beautiful than the finished world allows', () => {
  const pace = new Pace(30);
  const { look } = pace;
  draw(pace, 6000, 2);
  expect(pace.look).toBe(look);
});

test('after another program was in the way, the beauty comes back step by step', () => {
  const pace = new Pace(8);
  draw(pace, 200, 40);
  expect(pace.look).not.toBe(FULL_BEAUTY);
  draw(pace, 4000, 8);
  expect(pace.look).toBe(FULL_BEAUTY);
});

test.each([9, 11, 13, 16, 21, 25, 33])(
  'the look does not go back and forth when it needs about %i ms',
  (atFull) => {
    const pace = new Pace(atFull);
    let changes = 0;
    let { look } = pace;
    for (let i = 0; i < 6000; i++) {
      // Never quite the same, as in a real forest.
      pace.take(atFull * (1 + 0.12 * Math.sin(i / 90)) * pace.look.work);
      if (pace.look !== look) changes++;
      look = pace.look;
    }
    expect(changes).toBeLessThan(3);
  },
);

test('single slow pictures say nothing', () => {
  const pace = new Pace(5);
  for (let i = 0; i < 400; i++) pace.take(i % 4 ? 6 : 60);
  expect(pace.look).toBe(FULL_BEAUTY);
});
