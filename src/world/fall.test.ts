import {
  InstancedBufferGeometry,
  Mesh,
  PerspectiveCamera,
  Vector3,
  type WebGPURenderer,
} from 'three/webgpu';
import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import { readModels } from '../../tests/models.ts';
import type { Wish } from '../core/input.ts';
import { STEP_SECONDS } from '../core/steps.ts';
import { type Land, STILL, standAt, type Walker, walk } from '../core/walk.ts';
import { clock, RUNS_AT } from './building/clock.ts';
import { createBrick } from './extras/brick.ts';
import type { Extra } from './extras/contract.ts';
import { FALL_SECONDS, leanAt } from './fall.ts';
import { createScenery } from './scenery.ts';

/** The sign draws its words on a canvas. Here nobody reads them. */
beforeEach(() => {
  vi.stubGlobal('document', { createElement: () => ({ getContext: () => null }) });
});
afterEach(() => {
  vi.unstubAllGlobals();
});

const models = await readModels();
const FALL_STEPS = Math.ceil(FALL_SECONDS / STEP_SECONDS);
const steps = Array.from({ length: FALL_STEPS + 1 }, (_, i) => i);
const leansOf = (distance: number) => steps.map((step) => leanAt(distance, step * STEP_SECONDS));

test('a tree falls faster and faster, bounces once, lies for about a second and stands again', () => {
  const leans = leansOf(0);
  const down = leans.indexOf(1);
  const fall = leans.slice(0, down + 1);
  const speeds = fall.slice(1).map((lean, i) => lean - (fall[i] ?? 0));
  expect(speeds).toEqual([...speeds].sort((a, b) => a - b));
  const bounce = Math.min(...leans.slice(down, down + 0.3 / STEP_SECONDS));
  expect(bounce).toBeGreaterThan(0.8);
  expect(bounce).toBeLessThan(0.95);
  const lies = leans.filter((lean) => lean > 0.99).length * STEP_SECONDS;
  expect(lies).toBeGreaterThan(0.8);
  expect(lies).toBeLessThan(1.3);
  expect(leans.at(-1)).toBe(0);
});

test('a tree never jumps from one place to another', () => {
  const leans = leansOf(12);
  const jumps = leans.slice(1).map((lean, i) => Math.abs(lean - (leans[i] ?? 0)));
  expect(Math.max(...jumps)).toBeLessThan(0.07);
});

test('the wave goes outwards and everything is over after about four seconds', () => {
  const starts = [2, 8, 20, 40, 100].map((away) => leansOf(away).findIndex((lean) => lean > 0));
  expect(starts).toEqual([...new Set(starts)].sort((a, b) => a - b));
  expect((starts[0] ?? 0) * STEP_SECONDS).toBeLessThan(0.2);
  expect(leanAt(1000, FALL_SECONDS)).toBeCloseTo(0);
  expect(FALL_SECONDS).toBeCloseTo(4);
});

const NOWHERE = new Vector3(Number.NaN);
const NOTHING: Wish = { right: 0, ahead: 0, jump: false };
const landOf = ({ obstacles }: Extra): Land => ({ heightAt: () => 0, obstacles });

/** Plays so many steps and counts how often the forest begins to fall. */
function play(brick: Extra, visitor: Walker, wish: Wish, count: number) {
  let pushes = 0;
  for (let i = 0; i < count; i++) {
    const was = brick.fellsForest;
    visitor = walk(visitor, wish, landOf(brick));
    brick.step?.(visitor);
    if (brick.fellsForest && !was) pushes++;
  }
  return { visitor, pushes };
}

test('whoever runs to the brick fells the forest, from every side and at every post', () => {
  for (let i = 0; i < 72; i++) {
    const angle = (i / 72) * Math.PI * 2;
    const [right, ahead] = [Math.cos(angle), Math.sin(angle)];
    const brick = createBrick(models);
    const start = standAt(-right * 4, ahead * 4, landOf(brick));
    expect(play(brick, start, NOTHING, 60).pushes).toBe(0);
    expect(play(brick, start, { right, ahead, jump: false }, 60).pushes).toBe(1);
  }
});

test('who stays there has to jump, who has gone away can come back', () => {
  const brick = createBrick(models);
  const inside = standAt(0, 0.8, landOf(brick));
  const first = play(brick, inside, NOTHING, FALL_STEPS * 3);
  expect(first.pushes).toBe(1);
  const jumped = play(brick, first.visitor, { ...NOTHING, jump: true }, 1);
  expect(jumped.pushes).toBe(1);
  expect(play(brick, { ...STILL, z: 5 }, NOTHING, FALL_STEPS).pushes).toBe(0);
  expect(play(brick, inside, NOTHING, 1).pushes).toBe(1);
});

test('all trees fall away from the push and then stand exactly as before', () => {
  const trees = [
    { x: 5, z: 1, radius: 0.3 },
    { x: -4, z: 2, radius: 0.3 },
    { x: 1, z: -9, radius: 0.3 },
    { x: 2, z: 12, radius: 0.3 },
  ];
  const push = { x: 1, z: 1 };
  // Nobody takes pictures of the trees here.
  const renderer = { setRenderTarget() {}, render() {} } as unknown as WebGPURenderer;
  const scenery = createScenery(trees, renderer);
  clock.value = RUNS_AT;
  // The forest shows only what a camera sees. This one stands high in front of all four.
  const camera = new PerspectiveCamera(60);
  camera.position.set(0, 12, 34);
  camera.lookAt(0, 0, 0);
  /** All of them are so far away that they are flat. Where are their feet, and where do their trunks go? */
  const look = () => {
    scenery.draw(camera);
    const flat: { foot: Vector3; up: Vector3 }[] = [];
    scenery.view.traverse((one) => {
      if (!(one instanceof Mesh && one.geometry instanceof InstancedBufferGeometry)) return;
      const { foot, up } = one.geometry.attributes;
      for (let i = 0; foot && up && i < one.geometry.instanceCount; i++)
        flat.push({
          foot: new Vector3().fromBufferAttribute(foot, i),
          up: new Vector3().fromBufferAttribute(up, i),
        });
    });
    return flat;
  };
  const before = look();
  expect(before).toHaveLength(trees.length);
  scenery.fall(null);
  expect(look()).toEqual(before);

  // All of them lie at this moment.
  for (let i = 0; i < 1.8 / STEP_SECONDS; i++) scenery.fall(push);
  for (const { foot, up } of look()) {
    const outwards = new Vector3(foot.x - push.x, 0, foot.z - push.z).normalize();
    expect(up.normalize().dot(outwards)).toBeGreaterThan(0.95);
  }

  // The push may last too long, for example when nobody sees the brick any more. They fall only once.
  for (let i = 0; i < FALL_STEPS * 2; i++) scenery.fall(push);
  look().forEach(({ foot, up }, i) => {
    expect(foot.distanceTo(before[i]?.foot ?? NOWHERE)).toBeCloseTo(0);
    expect(up.distanceTo(before[i]?.up ?? NOWHERE)).toBeCloseTo(0);
  });
});
