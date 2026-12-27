import type { Object3D, Vector3 } from 'three/webgpu';
import type { Model } from '../../shared/model.ts';

/** Parts that are there several times: `rod0`, `rod1` and so on. */
export const allOf = (model: Model, name: string, count: number): readonly Object3D[] =>
  Object.values(model.parts(Array.from({ length: count }, (_, i) => `${name}${i}`)));

/** What every part of the picture has to know, between two steps of the game. All times are in seconds. */
export interface Moment {
  readonly now: number;
  /** So long ago the house has become whole, 0 before. */
  readonly since: number;
  /** So long ago a fold has sprung open. */
  readonly jumped: number;
  /** So many folds are open, and so many of the family have a roof over their heads. */
  readonly folds: number;
  readonly dry: number;
  /** How far behind the front the edge is. */
  readonly depth: number;
  /** How far the front leans back, in radians. */
  readonly lean: number;
  /** From -1 to 1: everything trembles while he works on a fold, more and more until it springs open. */
  readonly trembles: number;
  /** The end of the orange loop, and how much the family looks there, from 0 to 1. */
  readonly end: Vector3;
  readonly attention: number;
  /** How high walls and roof are above their place, because somebody is inside. */
  readonly raised: number;
}
