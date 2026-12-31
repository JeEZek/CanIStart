import { describe, expect, test } from 'vitest';
import { CLEAR, edgeSpot, freeOf, nearTurn, type Page, turnTo } from './edge.ts';

const RIGHT = 0;
const DOWN = Math.PI / 2;
const LEFT = Math.PI;
const UP = -Math.PI / 2;
const BADGE = 23;
const NOTES = { left: 0, listRight: 180, notesBottom: 71 };

const monitor: Page = { ...NOTES, width: 1440, floor: 900, nameLeft: 1300 };
const monitorWithPanel: Page = { ...monitor, floor: 835 };
const monitorWithList: Page = { ...monitor, left: 285, listRight: 285 };
const phone: Page = { ...NOTES, width: 390, floor: 780, nameLeft: 255 };
const smallPhone: Page = { ...NOTES, width: 320, floor: 500, nameLeft: 185 };
const phoneSideways: Page = { ...NOTES, width: 844, floor: 340, nameLeft: 710 };

const around = Array.from({ length: 3600 }, (_, i) => (i / 1800) * Math.PI);

const box = (left: number, top: number, width: number, height: number) => {
  return { left, top, width, height, right: left + width, bottom: top + height };
};
const NOTHING = box(0, 0, 0, 0);

test('on a phone it stays below the words of the robot and above the thumbs', () => {
  const parts = {
    canvas: box(0, 0, 390, 844),
    name: box(228, 12, 152, 76),
    list: box(10, 12, 128, 76),
    sound: box(160, 20, 46, 46),
    panel: box(45, 100, 300, 36),
    stick: box(30, 670, 112, 112),
  };
  const heights = around.map((turn) => edgeSpot(freeOf(parts), turn).y);
  expect(Math.min(...heights)).toBeCloseTo(136 + CLEAR);
  expect(Math.max(...heights)).toBeCloseTo(670 - CLEAR);
  // Without both of them it has the whole window below the notes.
  const alone = freeOf({ ...parts, panel: NOTHING, stick: NOTHING });
  expect(edgeSpot(alone, UP).y).toBeCloseTo(88 + CLEAR);
  expect(edgeSpot(alone, DOWN).y).toBeCloseTo(844 - CLEAR);
});

test('on a phone there is no room beside the open list, so it stays below', () => {
  const open = box(10, 100, 236, 300);
  const free = freeOf({
    canvas: box(0, 0, 390, 844),
    name: box(228, 12, 152, 76),
    list: open,
    sound: box(160, 20, 46, 46),
    panel: NOTHING,
    stick: box(30, 670, 112, 112),
  });
  for (const { x, y } of around.map((turn) => edgeSpot(free, turn))) {
    expect(y - BADGE).toBeGreaterThan(open.bottom);
    expect(Math.min(x, 390 - x)).toBeGreaterThan(BADGE);
  }
});

test('held sideways the robot speaks between the notes, so it does not go there', () => {
  const parts = {
    canvas: box(0, 0, 844, 390),
    name: box(623, 12, 152, 76),
    list: box(69, 12, 128, 76),
    sound: box(208, 20, 46, 46),
    panel: box(264, 12, 348, 36),
    stick: box(89, 195, 112, 112),
  };
  for (const { y } of around.map((turn) => edgeSpot(freeOf(parts), turn)))
    expect(y - BADGE).toBeGreaterThan(88);
  expect(edgeSpot(freeOf({ ...parts, panel: NOTHING }), UP).y).toBeCloseTo(CLEAR);
});

test.each([
  ['the note with the name', box(1002, 20, 46, 46)],
  ['the list', box(264, 20, 46, 46)],
])('it does not cover the button of the sound beside %s', (_, sound) => {
  const free = freeOf({
    canvas: box(0, 0, 1280, 720),
    name: box(1064, 16, 198, 107),
    list: box(18, 16, 231, 266),
    sound,
    panel: NOTHING,
    stick: NOTHING,
  });
  for (const { x, y } of around.map((turn) => edgeSpot(free, turn))) {
    const isBeside = x + BADGE < sound.left || x - BADGE > sound.right;
    expect(isBeside || y - BADGE > sound.bottom).toBe(true);
  }
  // Between the two notes there is still room for it.
  expect(edgeSpot(free, UP).y).toBeCloseTo(CLEAR);
});

test('up on the screen is away from the camera', () => {
  const he = { x: 5, z: 5 };
  expect(turnTo(he, { x: 9, z: 5 })).toBeCloseTo(RIGHT);
  expect(turnTo(he, { x: 5, z: 9 })).toBeCloseTo(DOWN);
  expect(turnTo(he, { x: 5, z: 1 })).toBeCloseTo(UP);
});

test('it goes around the shorter way', () => {
  expect(nearTurn(3, -3)).toBeCloseTo(2 * Math.PI - 3);
  expect(nearTurn(0.5, 1)).toBeCloseTo(1);
});

test('on a monitor it stands at the edge', () => {
  expect(edgeSpot(monitor, RIGHT).x).toBeCloseTo(1440 - CLEAR);
  expect(edgeSpot(monitor, LEFT).x).toBeCloseTo(CLEAR);
  expect(edgeSpot(monitor, UP).y).toBeCloseTo(CLEAR);
  expect(edgeSpot(monitor, DOWN).y).toBeCloseTo(900 - CLEAR);
});

test('it stands beside the open list, not on it', () => {
  for (const turn of around)
    expect(edgeSpot(monitorWithList, turn).x).toBeGreaterThanOrEqual(285 + CLEAR - 0.001);
});

test('on a phone there is no room between the two notes', () => {
  expect(edgeSpot(phone, UP).y).toBeCloseTo(71 + CLEAR);
});

describe.each([
  ['a monitor', monitor],
  ['a monitor with the panel', monitorWithPanel],
  ['a phone', phone],
  ['a small phone', smallPhone],
  ['a phone held sideways', phoneSideways],
])('%s', (_, page) => {
  test('it covers nothing and never leaves the window', () => {
    for (const { x, y } of around.map((turn) => edgeSpot(page, turn))) {
      expect(Math.min(x, page.width - x, y, page.floor - y)).toBeGreaterThan(BADGE);
      const isBetween = x - BADGE > page.listRight && x + BADGE < page.nameLeft;
      expect(isBetween || y - BADGE > page.notesBottom).toBe(true);
    }
  });

  test('it stands where it points, seen from one point', () => {
    const middle = { x: page.width / 2, z: edgeSpot(page, RIGHT).y };
    for (const turn of around) {
      const { x, y } = edgeSpot(page, turn);
      expect(Math.cos(turnTo(middle, { x, z: y }) - turn)).toBeCloseTo(1);
    }
  });

  test('it moves along the edge without a jump', () => {
    let before = edgeSpot(page, around.at(-1) ?? 0);
    for (const turn of around) {
      const now = edgeSpot(page, turn);
      expect(Math.hypot(now.x - before.x, now.y - before.y)).toBeLessThan(12);
      before = now;
    }
  });
});
