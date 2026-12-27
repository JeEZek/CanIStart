import type { Vector3 } from 'three/webgpu';
import type { Pizza } from './logic.ts';

/** What every part of the picture has to know. The places lie between the last step and this one. */
export interface Moment {
  readonly pizza: Pizza;
  /** Where the visitor has his feet. */
  readonly at: Vector3;
  /** Where hands hold the orange crust. */
  readonly crust: Vector3;
  /** How tight the glue is, from 0 to 1. */
  readonly tight: number;
  readonly now: number;
  /** Seconds since the repair, 0 before. */
  readonly since: number;
}
