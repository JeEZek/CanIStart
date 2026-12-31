import { afterEach, expect, test, vi } from 'vitest';
import { layRows, loadAtlas } from './atlas.ts';

afterEach(() => vi.unstubAllGlobals());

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

test('as soon as the graphics card has the large picture the page forgets its pixels', async () => {
  const pen = {
    canvas: {},
    drawImage: () => {},
    getImageData: (_: number, __: number, width: number, height: number) => ({
      data: new Uint8ClampedArray(width * height * 4),
    }),
  };
  vi.stubGlobal('document', { createElement: () => ({ getContext: () => pen }) });
  vi.stubGlobal('matchMedia', () => ({ matches: false }));
  vi.stubGlobal('fetch', async () => ({ blob: () => null }));
  vi.stubGlobal('createImageBitmap', async () => ({ width: 30, height: 20, close: () => {} }));
  const { map } = await loadAtlas([
    ['blue', 'blue.webp'],
    ['tree', 'tree.webp'],
  ]);
  const { data, width, height } = map.image;
  expect(data?.length).toBe(width * height * 4);
  // Three.js calls this right after it has sent them.
  map.onUpdate?.(map);
  expect(map.image).toEqual({ data: null, width, height });
});
