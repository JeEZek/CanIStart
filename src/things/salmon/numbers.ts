/** Small helpers for everything that swims and flies in the lake. */
export const mix = (from: number, to: number, share: number): number => from + (to - from) * share;

export const clamp = (value: number, least = 0, most = 1): number =>
  Math.min(most, Math.max(least, value));

/** How much of the way from one number to another is over, from 0 to 1. */
export const part = (now: number, from: number, to: number): number =>
  clamp((now - from) / (to - from));

/** The shorter way round from one angle to another. */
export const turnBetween = (from: number, to: number): number =>
  Math.atan2(Math.sin(to - from), Math.cos(to - from));

export const steer = (from: number, to: number, share: number): number =>
  from + turnBetween(from, to) * share;

/** Always the same number from 0 to 1 for the same two numbers. */
export function dice(i: number, what: number): number {
  const value = Math.sin(i * 127.1 + what * 311.7 + 74.7) * 43758.5453;
  return value - Math.floor(value);
}
