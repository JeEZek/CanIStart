import { MathUtils, type PerspectiveCamera } from 'three/webgpu';
import type { InPicture } from '../core/input.ts';
import type { Walker } from '../core/walk.ts';
import { listenToWheel } from '../core/wheel.ts';
import { AWAY, type Shot, seesBeside, seesHimAt, shot, standBehind } from '../world/camera.ts';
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
  /** Where the visitor stands in the picture. A painted wall pushes him to one side. */
  readonly him: InPicture;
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
    get him() {
      return { right: aside, up: seesHimAt(camera) };
    },
    look({ x, y, z }) {
      away += (MathUtils.lerp(near, far, askWheel()) - away) * TURNS;
      high = high === null ? y : high + (y - high) * CLIMBS;
      aside = 0;
      if (isInside(x, z)) {
        const wide = seesBeside(camera, away);
        const tooFar = Math.max(0, Math.abs(x) - (HALF - FROM_WALL));
        aside = Math.sign(x) * Math.min(tooFar / wide, ASIDE);
        x -= aside * wide;
      }
      standBehind(x, high, z, away, camera.aspect, here);
    },
    shot: () => here,
  };
}
