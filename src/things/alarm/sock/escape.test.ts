import { Matrix4, Vector3 } from 'three/webgpu';
import { expect, test } from 'vitest';
import { createEscape, createLine, LANDS } from './escape.ts';

/** The head of the sleeper and his left hand. */
const HEAD = new Matrix4().makeTranslation(5.2, 0.8, -0.9);
const HAND = new Vector3(5.4, 1.3, -0.4);
/** The grass lies a little higher than the bell. */
const GRASS = 0.1;

test('the sock flies onto the face of the sleeper and then far away into the grass, and never jumps', () => {
  const line = createLine();
  line.forEach((point, i) => {
    point.set(0.2 * i, 3 - 0.2 * i, 0);
  });
  const last = createLine();
  const { draw } = createEscape(() => GRASS);
  const face = new Vector3(0, 0.24, 0).applyMatrix4(HEAD);
  for (let i = 0; i < 360; i++) {
    last.forEach((point, k) => {
      point.copy(line[k] ?? point);
    });
    draw(line, i / 60, HEAD, HAND);
    line.forEach((point, k) => {
      expect(point.distanceTo(last[k] ?? point), `picture ${i}`).toBeLessThan(0.55);
    });
    if (i === LANDS * 60)
      for (const point of line) expect(point.distanceTo(face)).toBeLessThan(0.4);
  }
  for (const { x, y } of line) {
    expect(x).toBeGreaterThan(9);
    expect(y).toBeGreaterThan(GRASS);
    expect(y).toBeLessThan(GRASS + 0.3);
  }
});
