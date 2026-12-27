import { expect, test } from 'vitest';
import { listenToWheel } from './wheel.ts';

test('the wheel goes up and down between its two ends', () => {
  const canvas = new EventTarget() as HTMLElement;
  const ask = listenToWheel(canvas, 0.5);
  const turn = (deltaY: number, deltaMode = 0) =>
    canvas.dispatchEvent(Object.assign(new Event('wheel'), { deltaY, deltaMode }));
  expect(ask()).toBe(0.5);
  turn(200);
  expect(ask()).toBeCloseTo(0.7);
  turn(-3, 1);
  expect(ask()).toBeLessThan(0.65);
  turn(9000);
  expect(ask()).toBe(1);
  turn(-9000);
  expect(ask()).toBe(0);
});
