import type { Mesh } from 'three/webgpu';
import { STEP_SECONDS } from '../../core/steps.ts';
import { createFoamLook } from './foamLook.ts';
import { mix } from './numbers.ts';
import { createRings } from './rings.ts';
import type { Burst, Kind } from './water.ts';

const FINE = { around: 48, across: 5 };
const MOST = 34;

/** A torn wall of water that stands up around something: for so many seconds, and how it goes on until its end. */
interface Wall {
  readonly long: number;
  readonly far: readonly [number, number];
  readonly wide: readonly [number, number];
  readonly high: number;
  readonly solid: number;
}
const WALLS: Readonly<Partial<Record<Kind, Wall>>> = {
  splash: { long: 0.61, far: [0.18, 0.48], wide: [0.1, 0.46], high: 1.05, solid: 1.15 },
  column: { long: 0.55, far: [0.35, 0.65], wide: [0.22, 0.9], high: 0.78, solid: 1.3 },
};
/** Waves that run away: how late each of them begins, for so many seconds, and how strong it is. */
const WAVES: Readonly<Record<Kind, readonly (readonly [number, number, number])[]>> = {
  splash: [
    [0.02, 1.05, 1],
    [0.2, 0.88, 0.6],
  ],
  column: [
    [0.02, 1.25, 1.35],
    [0.18, 1.1, 1],
    [0.36, 0.92, 0.7],
  ],
  ripple: [[0, 0.78, 0.4]],
  drips: [],
};
const RUNS = { from: 0.15, least: 1.2, more: 1.5, high: 0.19, narrow: 0.12, wide: 0.24 };

interface Foam {
  readonly view: Mesh;
  draw(bursts: readonly Burst[], share: number): void;
}

/** All waves and walls of water. */
export function createFoam(): Foam {
  const rings = createRings(createFoamLook(), MOST, FINE.around, FINE.across);

  function raise({ kind, x, z, size, seed }: Burst, seconds: number): void {
    const wall = WALLS[kind];
    if (!wall || seconds >= wall.long) return;
    const s = seconds / wall.long;
    const strong = Math.sqrt(size);
    const high = wall.high * strong * Math.sin(Math.min(1, s * 1.02) ** 0.7 * Math.PI);
    const far = mix(...wall.far, s ** 0.6) * strong;
    const i = rings.add();
    rings.spot.setXYZW(i, x, z, far, high);
    rings.look.setXYZW(i, mix(...wall.wide, s) * strong, wall.solid * (1 - s), 1, seed);
  }

  function run({ kind, x, z, size, seed }: Burst, seconds: number): void {
    for (const [late, long, how] of WAVES[kind]) {
      const now = seconds - late;
      const s = now / long;
      if (s <= 0 || s >= 1) continue;
      const strong = how * Math.sqrt(size);
      const { from, least, more, high, narrow, wide } = RUNS;
      const far = from + (least + more * strong) * now * (1 - 0.25 * s);
      const up = high * strong * (1 - s) ** 1.2 * Math.min(1, now * 9);
      const solid = Math.min(1, (1 - s) * 1.7) * Math.min(1, 0.5 + strong * 0.5);
      const i = rings.add();
      rings.spot.setXYZW(i, x, z, far, up);
      rings.look.setXYZW(i, (narrow + wide * strong) * (0.7 + 0.9 * s), solid, 0, seed);
    }
  }

  return {
    view: rings.view,
    draw(bursts, share) {
      rings.clear();
      for (const one of bursts) {
        const seconds = (one.age + share) * STEP_SECONDS;
        raise(one, seconds);
        run(one, seconds);
      }
    },
  };
}
