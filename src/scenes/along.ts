import { MathUtils, type PerspectiveCamera } from 'three/webgpu';
import type { Walker } from '../core/walk.ts';
import { listenToWheel } from '../core/wheel.ts';
import { AWAY, lookDownOn, type Shot, shot } from '../world/camera.ts';
import { HALF, isInside } from '../world/map.ts';

/** On stairs and hills the camera follows slowly, so it does not hop when he jumps. */
const CLIMBS = 0.05;
/** So quickly it obeys the wheel. */
const TURNS = 0.15;
/** Closer to a painted wall it would stand behind it. */
const FROM_WALL = 6;
/** So far beside the middle of the picture he may be, 1 is its edge. */
const ASIDE = 0.55;

interface Along {
  /** How far a painted wall pushes the visitor out of the middle of the picture: 1 is its right edge, -1 its left one. */
  readonly aside: number;
  /** One step of the visitor. */
  look(visitor: Walker): void;
  /** Where the camera should stand now. */
  shot(): Shot;
}

/** The camera goes along with the visitor. It comes nearer when somebody turns the wheel over the `canvas`. */
export function createAlong(camera: PerspectiveCamera, canvas: HTMLElement): Along {
  const { near, usual, far } = AWAY;
  const askWheel = listenToWheel(canvas, (usual - near) / (far - near));
  const here = shot([0, 0, 0], [0, 0, 0]);
  let away = usual;
  let high: number | null = null;
  let aside = 0;
  return {
    get aside() {
      return aside;
    },
    look({ x, y, z }) {
      away += (MathUtils.lerp(near, far, askWheel()) - away) * TURNS;
      high = high === null ? y : high + (y - high) * CLIMBS;
      aside = 0;
      if (isInside(x, z)) {
        const wide = Math.tan((camera.fov / 2) * MathUtils.DEG2RAD) * camera.aspect * away;
        const tooFar = Math.max(0, Math.abs(x) - (HALF - FROM_WALL));
        aside = Math.sign(x) * Math.min(tooFar / wide, ASIDE);
        x -= aside * wide;
      }
      lookDownOn(x, high, z, away, here);
    },
    shot: () => here,
  };
}
