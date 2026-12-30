import { expect, test } from 'vitest';
import { layRows } from './atlas.ts';

const PICTURES = Array.from({ length: 30 }, (_, i) => ({
  width: 100 + ((i * 137) % 300),
  height: 80 + ((i * 53) % 200),
}));

test('every picture has its own place in the large one', () => {
  const { places, high } = layRows(PICTURES, 1000, 0.8);
  expect(places).toHaveLength(PICTURES.length);
  for (const { picture, x, y, w, h } of places) {
    expect(w).toBe(Math.round(picture.width * 0.8));
    expect(x + w).toBeLessThanOrEqual(1000);
    expect(y + h).toBeLessThanOrEqual(high);
  }
  places.forEach((one, i) => {
    for (const other of places.slice(i + 1)) {
      const isBeside = one.x + one.w < other.x || other.x + other.w < one.x;
      const isBelow = one.y + one.h < other.y || other.y + other.h < one.y;
      expect(isBeside || isBelow).toBe(true);
    }
  });
});
