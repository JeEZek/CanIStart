import type { Block } from '../../shared/blocks.ts';
import type { Paint } from './paint.ts';

export type Part = Block & { readonly paint?: Paint };

/** The walls of a house. The slopes of its roof fall by 45 degrees. */
export const WIDE = 2.4;
export const DEEP = 2;
export const HIGH = 1.65;
/** The house stands a little in the ground, because the ground is not flat. */
export const SUNK = 0.3;
export const BEAM = 0x7a5233;
export const WOOD = 0xf3e7cd;
