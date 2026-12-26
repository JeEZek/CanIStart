import { expect, test } from 'vitest';
import { FULL_BEAUTY, Pace } from './pace.ts';

const SCREEN = 1000 / 60;

/**
 * Draws so many pictures on a card that needs `atFull` milliseconds for one in full beauty. The browser shows a new
 * one after `least` milliseconds or later. Returns how many of them come in a second at the end.
 */
function draw(pace: Pace, pictures: number, atFull: number, least = SCREEN): number {
  let between = least;
  for (let i = 0; i < pictures; i++) {
    const needed = atFull * pace.look.work;
    between = Math.max(least, needed);
    // A card with little to do slows down and needs three quarters of the time that it has.
    pace.take(Math.max(needed, between * 0.75), between);
  }
  return 1000 / between;
}

test('a fast card keeps all the beauty, although it slows down when it has little to do', () => {
  const pace = new Pace(5);
  draw(pace, 3000, 6);
  expect(pace.look).toBe(FULL_BEAUTY);
});

test.each([15, 20, 30, 45])(
  'a card that needs %i ms begins with a look that is quick enough',
  (atFull) => {
    const pace = new Pace(atFull);
    expect(pace.look).not.toBe(FULL_BEAUTY);
    expect(draw(pace, 1, atFull)).toBeCloseTo(60);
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
  draw(pace, 10, 32);
  expect(draw(pace, 1, 32)).toBeCloseTo(60);
});

test('a browser that shows only 30 pictures per second does not cost any beauty', () => {
  const pace = new Pace(8);
  draw(pace, 3000, 8, 2 * SCREEN);
  expect(pace.look).toBe(FULL_BEAUTY);
});

test('after another program was in the way, the beauty comes back step by step', () => {
  const pace = new Pace(8);
  draw(pace, 200, 40);
  expect(pace.look).not.toBe(FULL_BEAUTY);
  draw(pace, 6000, 8);
  expect(pace.look).toBe(FULL_BEAUTY);
});

test('it never becomes more beautiful than the rehearsal allows', () => {
  const pace = new Pace(30);
  const { look } = pace;
  draw(pace, 6000, 2);
  expect(pace.look).toBe(look);
});

test('it tries more beauty less and less often if there is no time for it', () => {
  const pace = new Pace(8);
  let changes = 0;
  let { look } = pace;
  for (let i = 0; i < 18_000; i++) {
    draw(pace, 1, 26);
    if (pace.look !== look) changes++;
    look = pace.look;
  }
  expect(changes).toBeLessThan(14);
});

test('single slow pictures say nothing', () => {
  const pace = new Pace(5);
  for (let i = 0; i < 400; i++) pace.take(i % 10 ? 6 : 60, i % 10 ? SCREEN : 80);
  expect(pace.look).toBe(FULL_BEAUTY);
});
