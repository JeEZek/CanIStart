/** Goes from 0 to 1 with a soft start and a soft end. Before it stays at 0, after it at 1. */
export function smooth(part: number): number {
  const inside = Math.min(1, Math.max(0, part));
  return inside * inside * (3 - 2 * inside);
}
