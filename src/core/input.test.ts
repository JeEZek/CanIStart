import { beforeEach, expect, test, vi } from 'vitest';
import { listen, type Wish } from './input.ts';

const NOTHING: Wish = { right: 0, ahead: 0, jump: false };

let page: EventTarget;
let ask: () => Wish;

beforeEach(() => {
  page = new EventTarget();
  vi.stubGlobal('addEventListener', page.addEventListener.bind(page));
  ask = listen();
});

const key = (type: string, code: string, more = {}) =>
  page.dispatchEvent(Object.assign(new Event(type), { code, ...more }));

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

test('a shortcut of the browser stops him', () => {
  key('keydown', 'KeyD');
  key('keydown', 'KeyA', { metaKey: true });
  expect(ask()).toEqual(NOTHING);
});

test('he stops when the window loses the focus', () => {
  key('keydown', 'KeyD');
  page.dispatchEvent(new Event('blur'));
  expect(ask()).toEqual(NOTHING);
});
