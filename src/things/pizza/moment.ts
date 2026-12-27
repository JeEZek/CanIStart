import type { Vector3 } from 'three/webgpu';
import type { Pizza } from './logic.ts';

/** What every part of the picture has to know. */
export interface Moment {
  readonly pizza: Pizza;
  /** Where the visitor is in this picture. */
  readonly at: Vector3;
  readonly now: number;
  /** Seconds since the repair, 0 before. */
  readonly since: number;
}
