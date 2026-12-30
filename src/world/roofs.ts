import type { Circle } from '../core/walk.ts';
import { HOUSES, heightAt, type Point, pointOf, type Spot } from './map.ts';

/** A roof with its boards, seen from the middle of the house: half of it, and how high its ridge is. It falls by 45 degrees. */
const ROOF = { wide: 1.5, deep: 1.22, ridge: 3 };
const EAVES = ROOF.ridge - ROOF.wide;
/** So far beside the ridge he can still stand. */
const NARROW = 0.15;
/** One can stand on the chimney too. */
const CHIMNEY = { x: 0.6, z: -0.35, radius: 0.22, high: 3.27 };
/** The posts along the walls. Outside of them he slides along the house, just below the edge of the roof. */
const POST = { radius: 0.05, every: 0.2, wide: 1.25, deep: 0.97 };

const alongWall = (half: number): number[] => {
  const count = Math.ceil((half * 2) / POST.every);
  return Array.from({ length: count + 1 }, (_, i) => (i / count) * half * 2 - half);
};
const POSTS: readonly Point[] = [-1, 1].flatMap((side) => [
  ...alongWall(POST.wide).map((x) => ({ x, z: side * POST.deep })),
  ...alongWall(POST.deep).map((z) => ({ x: side * POST.wide, z })),
]);
// They push him one after the other, so in the order of the wall they would also push him along it.
const EVERY_SECOND = [0, 1].flatMap((first) => POSTS.filter((_, i) => i % 2 === first));

/** The walls and the chimneys of the village. Whoever stands on a roof is above the walls. */
export const SOLID_HOUSES: readonly Circle[] = HOUSES.flatMap((house) => {
  const ground = heightAt(house.x, house.z);
  const { radius, high } = CHIMNEY;
  return [
    ...EVERY_SECOND.map((at) => ({
      ...pointOf(house, at),
      radius: POST.radius,
      top: ground + EAVES,
    })),
    { ...pointOf(house, CHIMNEY), radius, top: ground + high, isFlat: true },
  ];
});

/** The house whose roof is above this point, and how far beside the ridge that is. To the right it is above 0. */
function findRoof(x: number, z: number): { readonly house: Spot; readonly aside: number } | null {
  for (const house of HOUSES) {
    const [right, near] = [x - house.x, z - house.z];
    // Everybody who moves asks this many times, and most houses are far away.
    if (Math.abs(right) > ROOF.wide * 2 || Math.abs(near) > ROOF.wide * 2) continue;
    const [cos, sin] = [Math.cos(house.turn), Math.sin(house.turn)];
    const aside = right * cos - near * sin;
    const along = right * sin + near * cos;
    if (Math.abs(aside) < ROOF.wide && Math.abs(along) < ROOF.deep) return { house, aside };
  }
  return null;
}

/** How high one stands on a roof at this point. */
export function roofAt(x: number, z: number): number {
  const roof = findRoof(x, z);
  if (!roof) return Number.NEGATIVE_INFINITY;
  return heightAt(roof.house.x, roof.house.z) + ROOF.ridge - Math.abs(roof.aside);
}

/** The way down where a roof is too steep to stand on it. */
export function slopeAt(x: number, z: number): Point | null {
  const roof = findRoof(x, z);
  if (!roof || Math.abs(roof.aside) < NARROW) return null;
  const { turn } = roof.house;
  const side = Math.sign(roof.aside);
  return { x: side * Math.cos(turn), z: -side * Math.sin(turn) };
}
