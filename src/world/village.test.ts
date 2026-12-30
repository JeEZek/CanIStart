import { Raycaster, Vector3 } from 'three/webgpu';
import { expect, test } from 'vitest';
import { NO_WISH, type Wish } from '../core/input.ts';
import { type Land, standAt, walk } from '../core/walk.ts';
import { buildBench } from './buildings/bench.ts';
import { heightAt } from './map.ts';
import { BENCHES, IN_THE_VILLAGE } from './village.ts';

const land: Land = { heightAt, obstacles: IN_THE_VILLAGE };
/** So far before a bench he begins to run, and here he jumps. */
const AWAY = 2.5;
const JUMPS = 1.2;
const STEPS = 90;

test('the seat and the back of a bench are as high as in the picture', () => {
  const [bench] = BENCHES;
  if (!bench) throw new Error('There is no bench.');
  const { x, z, turn } = bench;
  const ground = heightAt(x, z);
  const view = buildBench();
  view.position.set(x, ground, z);
  view.rotation.y = turn;
  view.updateMatrixWorld();
  const near = IN_THE_VILLAGE.filter((circle) => Math.hypot(circle.x - x, circle.z - z) < 1);
  for (const { isFlat, radius, top = 0, ...at } of near) {
    // The back leans, so it is highest a little behind its middle.
    const behind = isFlat ? 0 : radius / 2;
    const from = new Vector3(at.x - Math.sin(turn) * behind, 9, at.z - Math.cos(turn) * behind);
    const [seen] = new Raycaster(from, new Vector3(0, -1, 0)).intersectObject(view);
    expect(Math.abs((seen?.point.y ?? 0) - top)).toBeLessThan(0.1);
  }
  expect(near.map(({ isFlat }) => isFlat)).toContain(true);
});

test.each(BENCHES.flatMap((bench) => [1, -1].map((side) => [bench, side] as const)))(
  'the bench at $x, $z stops whoever runs against it, and one jump brings him over it',
  ({ x, z, turn }, side) => {
    const [right, near] = [Math.sin(turn) * side, Math.cos(turn) * side];
    const wish: Wish = { ...NO_WISH, right: -right, ahead: near };
    const farAfter = (jumps: boolean) => {
      let him = standAt(x + right * AWAY, z + near * AWAY, land);
      let hasJumped = !jumps;
      const far = () => (him.x - x) * right + (him.z - z) * near;
      for (let i = 0; i < STEPS; i++) {
        const jump = !hasJumped && far() < JUMPS;
        hasJumped ||= jump;
        him = walk(him, { ...wish, jump }, land);
      }
      return far();
    };
    expect(farAfter(false)).toBeGreaterThan(0);
    expect(farAfter(true)).toBeLessThan(-1);
  },
);
