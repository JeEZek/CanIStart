import type { Object3D } from 'three/webgpu';
import type { Grip } from '../core/grab.ts';
import type { Circle, Walker } from '../core/walk.ts';

/**
 * What every broken thing can do. It stands at the middle of its own small world and looks along Z:
 * the scene puts it somewhere and turns it, and tells it in its own coordinates where the visitor is.
 */
export interface Thing {
  readonly view: Object3D;
  /** What stands in the way right now. Whatever has a `top` can be jumped over. */
  readonly obstacles: readonly Circle[];
  readonly isRepaired: boolean;
  /** The orange part that the visitor can take now. While he holds it, null means that it has come off. */
  readonly grip?: Grip | null;
  /** Applies the rules for one step of the game. `isHeld` says that he holds the grip and pulls. */
  step(visitor: Walker, isHeld: boolean): void;
  draw(share: number): void;
  /** Kirill does it himself: it goes right at once, with the same happy moment. */
  finish(): void;
  /** How high one stands at this point, for example on stairs. Without it there is only the ground. */
  floorAt?(x: number, z: number): number;
}
