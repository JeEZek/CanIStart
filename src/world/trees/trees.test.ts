import {
  InstancedBufferGeometry,
  InstancedMesh,
  Mesh,
  PerspectiveCamera,
  type WebGPURenderer,
} from 'three/webgpu';
import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import { clock, RUNS_AT } from '../building/clock.ts';
import { AWAY, shot, standBehind } from '../camera.ts';
import { plantForest } from '../forest.ts';
import { groundAt } from '../map.ts';
import { createTrees } from './index.ts';

/** Nobody sees the pictures here, so nobody takes them. */
const renderer = { setRenderTarget() {}, render() {} } as unknown as WebGPURenderer;

/** The twigs are painted on a canvas. Here nobody sees them. */
beforeEach(() => {
  vi.stubGlobal('document', { createElement: () => ({ getContext: () => null }) });
});
afterEach(() => {
  vi.unstubAllGlobals();
});

/**
 * The share of the forest in what the whole picture may cost. All trees near the visitor and far ahead of him are
 * built of cards, so it is a large one. On a slow computer it is much smaller.
 */
const LIMIT = { calls: 6, triangles: 70_000, plain: 14_000 };

const countOf = ({ geometry }: Mesh) =>
  geometry instanceof InstancedBufferGeometry ? geometry.instanceCount : 1;

/** What the forest costs when somebody looks from `eye` to `target`, shadows included. */
function createMeter(isPlain: boolean) {
  const trees = createTrees(plantForest([], []).trees, true, renderer);
  trees.simplify(isPlain);
  clock.value = RUNS_AT;
  const camera = new PerspectiveCamera(35, 16 / 9, 0.1, 2000);
  // The forest needs some pictures until it is as simple as it should be.
  for (let i = 0; i < 40; i++) trees.draw(camera);
  return (eye: readonly [number, number, number], target: readonly [number, number, number]) => {
    camera.position.set(...eye);
    camera.lookAt(...target);
    camera.updateMatrixWorld();
    trees.draw(camera);
    let calls = 0;
    let triangles = 0;
    for (const mesh of trees.view.children) {
      if (!(mesh instanceof Mesh) || !mesh.visible) continue;
      const count = mesh instanceof InstancedMesh ? mesh.count : countOf(mesh);
      const times = mesh.castShadow ? 2 : 1;
      calls += times;
      triangles += ((mesh.geometry.index?.count ?? 0) / 3) * count * times;
    }
    return { calls, triangles };
  };
}

/** The dearest place on the land. */
function findMost(isPlain: boolean): number {
  const measure = createMeter(isPlain);
  const here = shot([0, 0, 0], [0, 0, 0]);
  let most = 0;
  for (let x = -42; x <= 42; x += 6)
    for (let z = -44; z <= 46; z += 6) {
      const { eye, target } = standBehind(x, groundAt(x, z), z, AWAY.usual, 16 / 9, here);
      const { calls, triangles } = measure(eye.toArray(), target.toArray());
      expect(calls).toBeLessThanOrEqual(LIMIT.calls);
      most = Math.max(most, triangles);
    }
  return most;
}

test('the forest never costs too much, wherever the visitor stands', () => {
  expect(findMost(false)).toBeLessThan(LIMIT.triangles);
  expect(findMost(true)).toBeLessThan(LIMIT.plain);
});

test('the flight over the whole forest does not cost too much', () => {
  const measure = createMeter(false);
  for (let part = 0; part <= 1; part += 0.02) {
    const eye = [3 - 45 * part, 2 + 116 * part, 53 + 185 * part] as const;
    const target = [3 + 21 * part, 1 - 13 * part, 46.7 * (1 - part)] as const;
    const { calls, triangles } = measure(eye, target);
    expect(calls).toBeLessThanOrEqual(LIMIT.calls);
    expect(triangles).toBeLessThan(LIMIT.triangles);
  }
});
