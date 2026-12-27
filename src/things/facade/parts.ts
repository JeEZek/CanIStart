import type { Object3D } from 'three/webgpu';
import type { Model } from '../../shared/model.ts';

/** Parts that are there several times: `rod0`, `rod1` and so on. */
export const allOf = (model: Model, name: string, count: number): readonly Object3D[] =>
  Object.values(model.parts(Array.from({ length: count }, (_, i) => `${name}${i}`)));

/** What every part of the picture has to know, between two steps of the game. All times are in seconds. */
export interface Moment {
  readonly now: number;
  /** So long ago the house has become whole, 0 before. */
  readonly since: number;
  /** So many of the family have a roof over their heads. */
  readonly dry: number;
  /** How far behind the front the edge is. */
  readonly depth: number;
  /** How high walls and roof are above their place, because somebody is inside. */
  readonly raised: number;
}
