import { type InstancedMesh, Matrix4 } from 'three/webgpu';
import type { Model } from '../../shared/model.ts';
import { AROUND_THE_RING, takeOut } from './takeOut.ts';

const QUARTERS = 4;

/** The road. The file has one quarter of it, and every other one is the same, turned around the middle of the ring. */
export function createRing(model: Model): InstancedMesh {
  const { view, add } = takeOut(model, 'ring', QUARTERS, AROUND_THE_RING);
  const turned = new Matrix4();
  for (let i = 0; i < QUARTERS; i++) add(turned.makeRotationY((i / QUARTERS) * Math.PI * 2));
  view.castShadow = false;
  return view;
}
