/** A chance from 0 to 1 that is always the same for the same number. */
export function dice(n: number): number {
  const wild = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return wild - Math.floor(wild);
}
