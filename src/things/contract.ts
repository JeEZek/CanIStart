import type { Object3D } from 'three/webgpu';
import type { Act } from '../core/act.ts';
import type { Grip } from '../core/grab.ts';
import type { Wish } from '../core/input.ts';
import type { Circle, Walker } from '../core/walk.ts';
import type { Noise } from '../shared/noise.ts';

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
  /**
   * While it is there, the thing moves the visitor itself: he rides on it or hangs on it. If the next step finds him
   * somewhere else, the story has taken him away, and the act is over.
   */
  readonly act?: Act | null;
  /** What one could hear in the last step, seen from its middle. */
  readonly noises?: readonly Noise[];
  /** Applies the rules for one step of the game. `isHeld` says that he holds the grip and pulls, `wish` what he wants. */
  step(visitor: Walker, isHeld: boolean, wish: Wish): void;
  draw(share: number): void;
  /** Kirill does it himself: it goes right at once, with the same happy moment. */
  finish(): void;
  /** How high one stands at this point, for example on stairs. Without it there is only the ground. */
  floorAt?(x: number, z: number): number;
  /** Where this floor is too steep to stand on it: the way down, 1 long. */
  slopeAt?(x: number, z: number): { readonly x: number; readonly z: number } | null;
}
