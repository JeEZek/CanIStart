/** One picture closer to the goal, equally fast on every screen. */
export const towards = (from: number, to: number, haste: number, passed: number): number =>
  from + (to - from) * (1 - Math.exp(-haste * passed));
