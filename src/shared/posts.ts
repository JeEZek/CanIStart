/** So close to each other that nobody notices that a wall is made of round posts. */
const EVERY = 0.2;

interface Point {
  readonly x: number;
  readonly z: number;
}

const alongWall = (half: number): number[] => {
  const count = Math.ceil((half * 2) / EVERY);
  return Array.from({ length: count + 1 }, (_, i) => (i / count) * half * 2 - half);
};

/** The posts along the four walls of a house, seen from its middle: half of it is so `wide` and so `deep`. */
export function postsAround(wide: number, deep: number): readonly Point[] {
  const posts = [-1, 1].flatMap((side) => [
    ...alongWall(wide).map((x) => ({ x, z: side * deep })),
    ...alongWall(deep).map((z) => ({ x: side * wide, z })),
  ]);
  // They push him one after the other, so in the order of the wall they would also push him along it.
  return [0, 1].flatMap((first) => posts.filter((_, i) => i % 2 === first));
}
