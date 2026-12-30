import type { Spot } from './pool.ts';

/** Something falls in or leaps out, a column hides everything, a wave runs away, or somebody drips. */
export type Kind = 'splash' | 'column' | 'ripple' | 'drips';

/** Drops, foam and waves that begin at one point. How they go on only follows from their age. */
export interface Burst extends Spot {
  readonly kind: Kind;
  readonly y: number;
  /** How large a splash is, 1 is the largest. */
  readonly size: number;
  /** No two of them look equal. */
  readonly seed: number;
  /** In steps. */
  readonly age: number;
}

/** After so many steps all of it is back in the lake. */
const LASTS = 78;

export const burst = (kind: Kind, { x, z }: Spot, size = 1, y = 0): Burst => ({
  kind,
  x,
  y,
  z,
  size,
  seed: Math.round(Math.abs(x * 97 + z * 57 + y * 31) * 10) % 997,
  age: 0,
});

/** One step later. */
export const flowOn = (bursts: readonly Burst[]): readonly Burst[] =>
  bursts.filter(({ age }) => age + 1 < LASTS).map((one) => ({ ...one, age: one.age + 1 }));
