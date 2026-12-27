import { beforeEach, expect, test, vi } from 'vitest';
import { type InPicture, listen, type Wish } from './input.ts';

const NOTHING: Wish = { right: 0, ahead: 0, jump: false };
const MIDDLE: InPicture = { right: 0, up: 0 };

let page: EventTarget;
let canvas: HTMLElement;
let isPaused: boolean;
let isOrange: boolean;
let ask: (him?: InPicture) => Wish;

beforeEach(() => {
  page = new EventTarget();
  vi.stubGlobal('addEventListener', page.addEventListener.bind(page));
  const size = { clientWidth: 800, clientHeight: 600, setPointerCapture: () => {} };
  canvas = Object.assign(new EventTarget() as HTMLElement, size);
  isPaused = false;
  isOrange = false;
  const askWish = listen(
    canvas,
    () => isPaused,
    () => isOrange,
  );
  ask = (him = MIDDLE) => askWish(him);
});

const key = (type: string, code: string, more = {}) =>
  page.dispatchEvent(Object.assign(new Event(type), { code, ...more }));

function touch(type: string, pointerId: number, clientX: number, clientY: number, more = {}): void {
  const buttons = type === 'pointerup' ? 0 : 1;
  const where = { pointerId, clientX, clientY, pointerType: 'touch', button: 0, buttons };
  canvas.dispatchEvent(Object.assign(new Event(type), where, more));
  if (type === 'pointerup') touch('lostpointercapture', pointerId, clientX, clientY);
}

test('keys: he runs while they are held, and diagonally not faster', () => {
  key('keydown', 'KeyD');
  expect(ask()).toEqual({ ...NOTHING, right: 1 });
  key('keydown', 'ArrowUp');
  const { right, ahead } = ask();
  expect(Math.hypot(right, ahead)).toBeCloseTo(1);
  key('keyup', 'KeyD');
  key('keyup', 'ArrowUp');
  expect(ask()).toEqual(NOTHING);
});

test('space: one press is one jump', () => {
  key('keydown', 'Space');
  expect(ask().jump).toBe(true);
  key('keydown', 'Space', { repeat: true });
  expect(ask().jump).toBe(false);
});

test('space: as long as it is held he wants to hold what is near', () => {
  key('keydown', 'Space');
  expect(ask().grabs).toBe('near');
  expect(ask().grabs).toBe('near');
  key('keyup', 'Space');
  expect(ask()).toEqual(NOTHING);
});

test.each(['touch', 'mouse'])('%s: who presses on something orange holds it and pulls', (type) => {
  isOrange = true;
  touch('pointerdown', 1, 700, 100, { pointerType: type });
  isOrange = false;
  expect(ask()).toEqual({ ...NOTHING, grabs: 'far' });
  touch('pointermove', 1, 600, 100, { pointerType: type });
  expect(ask()).toEqual({ ...NOTHING, right: -1, grabs: 'far' });
  touch('pointermove', 1, 700, 100, { pointerType: type });
  touch('pointerup', 1, 700, 100, { pointerType: type });
  expect(ask()).toEqual(NOTHING);
});

test('a shortcut of the browser stops him', () => {
  key('keydown', 'KeyD');
  key('keydown', 'KeyA', { metaKey: true });
  expect(ask()).toEqual(NOTHING);
});

test('a finger: he runs where it is pulled, a tap makes him jump', () => {
  touch('pointerdown', 1, 100, 100);
  touch('pointermove', 1, 200, 100);
  expect(ask()).toEqual({ ...NOTHING, right: 1 });
  touch('pointerup', 1, 200, 100);
  expect(ask()).toEqual(NOTHING);
  touch('pointerdown', 1, 100, 100);
  touch('pointerup', 1, 102, 100);
  expect(ask().jump).toBe(true);
});

test('a second finger makes him jump while he runs on', () => {
  touch('pointerdown', 1, 100, 100);
  touch('pointermove', 1, 200, 100);
  touch('pointerdown', 2, 500, 100);
  touch('pointermove', 1, 201, 100);
  expect(ask()).toEqual({ ...NOTHING, right: 1 });
  touch('pointerup', 2, 500, 100);
  expect(ask()).toEqual({ right: 1, ahead: 0, jump: true });
  expect(ask()).toEqual({ ...NOTHING, right: 1 });
});

test('the mouse: only the left button counts, and only while it is held', () => {
  const mouse = { pointerType: 'mouse' };
  touch('pointerdown', 1, 700, 300, { ...mouse, button: 2 });
  expect(ask()).toEqual(NOTHING);
  touch('pointerdown', 1, 700, 300, mouse);
  expect(ask()).toEqual({ ...NOTHING, right: 1 });
  touch('pointermove', 1, 100, 300, { ...mouse, buttons: 0 });
  expect(ask()).toEqual(NOTHING);
});

test('he runs towards the mouse, also when he is not in the middle of the picture', () => {
  touch('pointerdown', 1, 300, 300, { pointerType: 'mouse' });
  expect(ask({ right: 0, up: 0 }).right).toBeLessThan(0);
  expect(ask({ right: -0.5, up: 0 }).right).toBeGreaterThan(0);
  expect(ask({ right: -0.25, up: 0 }).right).toBeCloseTo(0);
  // The mouse is half way up. For somebody who stands lower that is ahead, for somebody higher it is behind him.
  expect(ask({ right: 0, up: -0.4 }).ahead).toBeGreaterThan(0);
  expect(ask({ right: 0, up: 0.4 }).ahead).toBeLessThan(0);
});

test('he stops when the window loses the focus or something lies over the game', () => {
  const run = () => {
    key('keydown', 'KeyD');
    touch('pointerdown', 1, 100, 100);
    touch('pointermove', 1, 200, 100);
  };
  run();
  page.dispatchEvent(new Event('blur'));
  expect(ask()).toEqual(NOTHING);
  run();
  key('keydown', 'Space');
  isPaused = true;
  expect(ask()).toEqual(NOTHING);
  isPaused = false;
  expect(ask()).toEqual(NOTHING);
});
