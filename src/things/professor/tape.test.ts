import { Object3D, Vector3 } from 'three/webgpu';
import { expect, test } from 'vitest';
import { STILL, type Walker } from '../../core/walk.ts';
import { FRONT, PEDESTAL_HIGH, RIM, seenFromHim, TAPES } from './spots.ts';
import { isOff } from './strip.ts';
import { createTape } from './tape.ts';
import { type Cardboard, finish, gripOf, start, step } from './tapeLogic.ts';

const far: Walker = { ...STILL, z: 9 };

/** The strips on a cardboard that nobody moves. */
function setUp() {
  const card = new Object3D();
  card.position.set(0, PEDESTAL_HIGH, FRONT);
  card.updateMatrix();
  const tape = createTape(card);
  let state = start;
  return {
    get state() {
      return state;
    },
    play(next: (state: Cardboard) => Cardboard, steps: number): void {
      for (let i = 0; i < steps; i++) {
        state = next(state);
        tape.step(state);
      }
      tape.draw(1);
    },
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
const rest = (state: Cardboard) => step(state, far, false);
/** So far away from the root of his strip he pulls, as a part of what it can bear. */
const pulled = (part: number) => (state: Cardboard) => {
  const { root, most } = gripOf(state) ?? { root: { x: 0, z: 0 }, most: 0 };
  return step(state, { ...STILL, x: root.x, z: root.z + most * part, turn: Math.PI }, true);
};

test('it sticks to his gown, and its loose end hangs over the rim of the pedestal', () => {
  const { play, cornersOf } = setUp();
  play(rest, 1);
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

test('its end is in the hands of whoever pulls', () => {
  const strip = setUp();
  strip.play(pulled(0.9), 60);
  const { chosen, strips } = strip.state;
  const { across, before } = seenFromHim(strips[chosen]?.end ?? { x: 0, z: 0 });
  const hands = new Vector3(across, strips[chosen]?.end.y, before);
  const near = strip.cornersOf(chosen).map((corner) => corner.distanceTo(hands));
  expect(Math.min(...near)).toBeLessThan(0.1);
});

test('when it has come off it falls to the ground and stays there', () => {
  const strip = setUp();
  strip.play(pulled(1), 3);
  expect(strip.state.strips.filter(isOff)).toHaveLength(1);
  strip.play(rest, 400);
  const gone = strip.state.strips.findIndex(isOff);
  const before = strip.cornersOf(gone);
  expect(Math.max(...before.map(({ y }) => y))).toBeLessThan(0.3);
  strip.play(rest, 60);
  strip.cornersOf(gone).forEach((corner, i) => {
    expect(corner.distanceTo(before[i] ?? far)).toBeLessThan(0.02);
  });
});

test('finished, all of them come off by themselves', () => {
  const strip = setUp();
  strip.play(finish, 1);
  strip.play(rest, 400);
  for (const n of TAPES.keys())
    expect(Math.min(...strip.cornersOf(n).map(({ y }) => y))).toBeLessThan(0.2);
});
