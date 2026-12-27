import type { Object3D } from 'three/webgpu';
import type { Model } from '../../shared/model.ts';

/** Parts that are there several times: `rod0`, `rod1` and so on. */
export const allOf = (model: Model, name: string, count: number): readonly Object3D[] =>
  Object.values(model.parts(Array.from({ length: count }, (_, i) => `${name}${i}`)));
