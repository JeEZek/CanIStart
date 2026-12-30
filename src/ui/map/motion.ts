export const clamp = (value: number, low = 0, high = 1): number =>
  Math.min(high, Math.max(low, value));
/** Which part of the way from `a` to `b` the value has gone. */
export const part = (value: number, a: number, b: number): number => clamp((value - a) / (b - a));
export const mix = (a: number, b: number, share: number): number => a + (b - a) * share;
