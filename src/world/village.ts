import type { Circle } from '../core/walk.ts';
import { facing, heightAt, pointOf, type Spot } from './map.ts';

/**
 * Where the roads leave the square. The one that is missing at its right side leans on a broom.
 * None stands south of the middle of the square, because the camera would look right through it.
 */
export const LAMPS: readonly Spot[] = [
  facing(-2.7, 19.8),
  facing(3.7, 19),
  facing(11.2, 9.9),
  facing(-9.6, -1.4),
  facing(-1.2, -6.4),
  facing(9.2, -2.6),
  facing(-2.6, -16.6),
];

/** Whoever is tired may look at the professor. */
export const BENCHES: readonly Spot[] = [
  facing(-6.2, 13.9),
  facing(6.9, 13.3),
  facing(10.8, 0.4),
  facing(-4.6, -5.4),
];

/** One can stand on the seat of a bench. Its back is thin and so far behind the middle. */
const SEAT = { asides: [-0.45, 0, 0.45], radius: 0.24, high: 0.33 };
const BACK = { asides: [-0.7, -0.5, -0.3, -0.1, 0.1, 0.3, 0.5, 0.7], radius: 0.05, high: 0.72 };
const BEHIND = 0.23;

function solidBench(bench: Spot): Circle[] {
  const ground = heightAt(bench.x, bench.z);
  const row = ({ asides, radius, high }: typeof SEAT, z: number): Circle[] =>
    asides.map((x) => ({ ...pointOf(bench, { x, z }), radius, top: ground + high }));
  return [...row(SEAT, 0).map((part) => ({ ...part, isFlat: true })), ...row(BACK, -BEHIND)];
}

/** What stands in the way in the village. */
export const IN_THE_VILLAGE: readonly Circle[] = [
  ...LAMPS.map(({ x, z }) => ({ x, z, radius: 0.22 })),
  ...BENCHES.flatMap(solidBench),
];
