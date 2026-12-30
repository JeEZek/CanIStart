import { MathUtils, type PerspectiveCamera } from 'three/webgpu';
import type { InPicture } from '../core/input.ts';
import type { Walker } from '../core/walk.ts';
import { listenToWheel } from '../core/wheel.ts';
import { AWAY, type Shot, seesBeside, seesHimAt, shot, standBehind } from '../world/camera.ts';
import { isInside, STOPS_INSIDE } from '../world/map.ts';

/** On stairs and hills the camera follows slowly, so it does not hop when he jumps. */
const CLIMBS = 0.05;
/** So quickly it obeys the wheel. */
const TURNS = 0.15;
/**
 * So far the camera stays behind when he stands at a painted wall, in meters. On a narrow screen it is less: there he
 * may only be so far beside the middle of the picture, 1 is its edge.
 */
const STAYS = { back: 4.1, aside: 0.54 };

/**
 * How far it stays behind when he is so far from the middle of the world and it sees so far to each side of him. Before
 * a wall it gets slower with every meter, and it stands when he is there. So it never starts again on the way.
 */
function staysBehind(far: number, wide: number): number {
  const most = Math.min(STAYS.back, STAYS.aside * wide);
  const part = MathUtils.clamp(1 - (STOPS_INSIDE - far) / (2 * most), 0, 1);
  return most * part * part;
}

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
        const back = Math.sign(x) * staysBehind(Math.abs(x), wide);
        aside = back / wide;
        x -= back;
      }
      standBehind(x, high, z, away, camera.aspect, here);
    },
    shot: () => here,
  };
}
