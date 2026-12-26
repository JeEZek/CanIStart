const SWING = 1.7;

/** The size of something that jumps out of nothing: 0 at the beginning, a little too large, then 1. */
export function pop(part: number): number {
  if (part <= 0) return 0;
  const rest = Math.min(1, part) - 1;
  return 1 + (SWING + 1) * rest ** 3 + SWING * rest ** 2;
}
