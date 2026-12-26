import { expect, test } from 'vitest';
import { createNoise } from './noise.ts';

const noise = createNoise(3, 5);

test('the noise fits to itself, so nobody sees where a picture ends', () => {
  for (let at = 0; at < 5; at += 0.37) {
    expect(noise(at, 5)).toBeCloseTo(noise(at, 0));
    expect(noise(-2, at)).toBeCloseTo(noise(3, at));
  }
});

test('it is soft, and it goes up as often as down', () => {
  let sum = 0;
  for (let i = 0; i < 400; i++) {
    const [x, y] = [(i % 20) / 4, Math.floor(i / 20) / 4];
    sum += noise(x, y) / 400;
    expect(Math.abs(noise(x, y))).toBeLessThanOrEqual(1.1);
    expect(Math.abs(noise(x + 0.01, y) - noise(x, y))).toBeLessThan(0.05);
  }
  expect(Math.abs(sum)).toBeLessThan(0.1);
});
