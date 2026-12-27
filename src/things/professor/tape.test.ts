import { Object3D, Vector3 } from 'three/webgpu';
import { expect, test } from 'vitest';
import { FRONT, PEDESTAL_HIGH, RIM, TAPES } from './spots.ts';
import { createTape } from './tape.ts';

/** The strips on a cardboard that nobody moves. */
function setUp() {
  const card = new Object3D();
  card.position.set(0, PEDESTAL_HIGH, FRONT);
  card.updateMatrix();
  const tape = createTape(card);
  return {
    draw: tape.draw,
    /** All corners of a strip, seen from the middle of the pedestal. */
    cornersOf(n: number): Vector3[] {
      const place = tape.view.geometry.getAttribute('position');
      const each = place.count / TAPES.length;
      return Array.from({ length: each }, (_, i) =>
        new Vector3().fromBufferAttribute(place, n * each + i),
      );
    },
  };
}

test('it sticks to his gown, and its loose end hangs over the rim of the pedestal', () => {
  const { draw, cornersOf } = setUp();
  draw(0);
  TAPES.forEach(({ high }, n) => {
    const corners = cornersOf(n);
    const top = Math.max(...corners.map(({ y }) => y));
    expect(top - PEDESTAL_HIGH).toBeGreaterThan(high);
    expect(top - PEDESTAL_HIGH).toBeLessThan(high + 0.1);
    expect(Math.min(...corners.map(({ y }) => y))).toBeGreaterThan(0);
    expect(Math.max(...corners.map(({ z }) => z))).toBeGreaterThan(RIM + 0.3);
    for (const { x, y, z } of corners)
      if (Math.abs(x) < 1.2 && y < PEDESTAL_HIGH - 0.1) expect(z).toBeGreaterThan(RIM - 0.05);
  });
});
