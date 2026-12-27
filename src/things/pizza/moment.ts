import type { Vector3 } from 'three/webgpu';
import type { Pizza } from './logic.ts';

/** What every part of the picture has to know. The places lie between the last step and this one. */
export interface Moment {
  readonly pizza: Pizza;
  /** Where the visitor has his feet. */
  readonly him: Vector3;
  /** Where hands hold the orange crust. */
  readonly crust: Vector3;
  /** How far the table has been pulled away, and how tight the glue is that pulls it, from 0 to 1. */
  readonly pulled: Vector3;
  readonly tight: number;
  /** How far the bottle leans, for every meter of its height. */
  readonly lean: Vector3;
  readonly now: number;
  /** Seconds since the last thread tore. */
  readonly torn: number;
  /** 1 when a thread tears, then it fades. Everything shakes with it. */
  readonly jolt: number;
  /** Seconds since the repair, 0 before. */
  readonly since: number;
}
