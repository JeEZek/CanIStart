import type { Object3D } from 'three/webgpu';
import type { Circle, Walker } from '../../core/walk.ts';

/**
 * A small joke that lives in the forest. Nobody has to repair it.
 * Like a broken thing it stands in the middle of its own small world and hears in its own coordinates
 * where the visitor is. It is never turned as a whole, so words that look along Z look at the camera.
 */
export interface Extra {
  readonly view: Object3D;
  /** What stands in the way. Whatever has a `top` can be jumped over. */
  readonly obstacles: readonly Circle[];
  /** Only who moves or talks needs the next two. */
  step?(visitor: Walker): void;
  draw?(share: number): void;
  /** True while the whole forest has to fall over, away from it. The scene asks after every step. */
  readonly fellsForest?: boolean;
}
