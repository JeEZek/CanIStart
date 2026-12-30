import { expect, test } from 'vitest';
import { fansAt, hasMoved, obstaclesAt } from './crowd.ts';
import { coveredAt, floorOn, markAt, placeOf } from './lying.ts';
import { FACE } from './outline.ts';
import { AFTER_IT, BOOKS, FANS, SIGN_AT } from './places.ts';
import { DONE, SLAM, topAt } from './wayDown.ts';

test('a place on the board and back again is the same place', () => {
  const mark = markAt(placeOf({ across: 0.4, up: 1.7 }));
  expect(mark.across).toBeCloseTo(0.4);
  expect(mark.up).toBeCloseTo(1.7);
});

test('nobody is under the board, and the only one who is close to it leaps aside', () => {
  const room = -0.7;
  for (const spot of [BOOKS, SIGN_AT]) expect(coveredAt(spot)).toBeLessThan(room);
  expect(coveredAt(FANS[0])).toBeGreaterThan(room);
  const fans = fansAt(SLAM);
  for (const fan of fans) expect(coveredAt(fan)).toBeLessThan(room);
  expect(fans.slice(1)).toEqual(FANS.slice(1));
});

test('what stands in the way only changes while he leaps, and when all is well', () => {
  let before = obstaclesAt(0);
  for (let fallen = 1; fallen < DONE + 60; fallen++) {
    const now = obstaclesAt(fallen);
    if (!hasMoved(fallen)) expect(now).toEqual(before);
    before = now;
  }
  expect(before).toEqual(expect.arrayContaining([...AFTER_IT]));
});

test('one stands on the board, in its hole on the ground, and beside it there is only the ground', () => {
  const at = (across: number, up: number, hasHole = true) =>
    floorOn(placeOf({ across, up }), hasHole);
  expect(at(-0.9, 1)).toBeCloseTo(topAt(1));
  expect(at(0, 1.8)).toBeCloseTo(topAt(1.8));
  expect(at(FACE.across, FACE.up)).toBe(0);
  expect(at(FACE.across, FACE.up, false)).toBeCloseTo(topAt(FACE.up));
  expect(at(-2.5, 1)).toBe(Number.NEGATIVE_INFINITY);
  expect(at(0, 4.5)).toBe(Number.NEGATIVE_INFINITY);
});

test('nobody jerks when he climbs out of the hole or steps onto the far end', () => {
  for (const up of [2.3, FACE.up, 2.9]) {
    const heightAt = (across: number) => Math.max(0, floorOn(placeOf({ across, up }), true));
    let before = heightAt(-2);
    for (let across = -2; across < 0.5; across += 0.03) {
      const now = heightAt(across);
      expect(Math.abs(now - before)).toBeLessThan(0.1);
      before = now;
    }
  }
});
