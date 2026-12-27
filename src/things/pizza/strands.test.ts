import { Vector3 } from 'three/webgpu';
import { expect, test } from 'vitest';
import { createStrands } from './strands.ts';

const from = new Vector3(0, 0.7, 0);
const to = new Vector3(0, 0.9, 2);

/** The corners of the strands between two places on their way. The way goes along Z, so X says how thick they are. */
function cut({ view }: ReturnType<typeof createStrands>, start: number, end: number) {
  const place = view.geometry.getAttribute('position');
  const points = Array.from({ length: place.count }, (_, i) =>
    new Vector3().fromBufferAttribute(place, i),
  ).filter(({ z }) => z >= start && z <= end);
  return {
    thick: Math.max(...points.map(({ x }) => Math.abs(x))),
    high: points.reduce((sum, { y }) => sum + y, 0) / points.length,
  };
}

test('a thread is thick at both ends, thin in its middle, and it hangs down a little', () => {
  const strands = createStrands(1);
  strands.stretch(from, to, 0.1, 0.02, 0.1);
  expect(cut(strands, -0.1, 0.05).thick).toBeGreaterThan(0.08);
  expect(cut(strands, 1.95, 2.1).thick).toBeGreaterThan(0.08);
  const middle = cut(strands, 0.6, 1.4);
  expect(middle.thick).toBeLessThan(0.03);
  expect(middle.high).toBeLessThan(0.75);
});

test('a thread that swings goes to the side in its middle and stays fastened at both ends', () => {
  const strands = createStrands(1);
  strands.stretch(from, to, 0.1, 0.02, 0, 0.3);
  expect(cut(strands, 0.6, 1.4).thick).toBeGreaterThan(0.25);
  expect(cut(strands, -0.1, 0.02).thick).toBeLessThan(0.13);
  expect(cut(strands, 1.98, 2.1).thick).toBeLessThan(0.13);
});

test('a drop is closed at both ends', () => {
  const strands = createStrands(1);
  strands.drop(from, to, 0.1);
  expect(cut(strands, 0.8, 1.2).thick).toBeGreaterThan(0.08);
  expect(cut(strands, -0.1, 0.01).thick).toBeLessThan(0.01);
  expect(cut(strands, 1.99, 2.1).thick).toBeLessThan(0.01);
});

test('there is never more glue than it has memory for, and before every picture there is none', () => {
  const strands = createStrands(2);
  const { geometry } = strands.view;
  for (let i = 0; i < 3; i++) strands.stretch(from, to, 0.1, 0.02, 0);
  expect(strands.view.visible).toBe(true);
  expect(geometry.drawRange.count).toBe(geometry.getIndex()?.count);
  strands.clear();
  expect(strands.view.visible).toBe(false);
  strands.drop(from, to, 0.1);
  expect(geometry.drawRange.count).toBe((geometry.getIndex()?.count ?? 0) / 2);
});
