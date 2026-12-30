import { Color } from 'three/webgpu';
import type { Land } from '../../core/walk.ts';
import { WHITE } from '../../shared/colours.ts';
import type { Model } from '../../shared/model.ts';
import { type Dog, heightOf } from './dog.ts';
import type { Swarm } from './swarm.ts';

/** How its legs run and how its tail wags. */
const RUN = { pace: 6.5, angle: 0.75 };
const WAG = { pace: 14, angle: 0.55 };
/** When it sits, its hips are down, its breast is up, and its hind legs come to the front. */
const SIT = { down: 0.29, lean: 0.7, hind: 0.62 };
const MOST_TURN = 1.75;
const EARS = 0.9;
/** It barks so often, in seconds, and so long one sees each of them. With every one its head goes up. */
const BARKS = { every: 0.5, seconds: 0.26, nods: 0.5 };
/** Nobody hears it, so one has to see it: short strokes that fly out of its mouth, turned up and down. */
const STROKE = { long: 0.15, thick: 0.034, far: 0.36, fan: [-0.55, 0.05, 0.65] };
export const STROKES = STROKE.fan.length;
/** Where its mouth is, seen from its feet. */
const MOUTH = { y: 0.8, z: 0.68 };
const white = new Color(WHITE);

/** The worried Dalmatian of the firemen. */
export function createHound(model: Model, heightAt: Land['heightAt']) {
  const parts = model.parts([
    ...(['dog', 'dogBody', 'dogHead', 'dogTail', 'dogEarL', 'dogEarR'] as const),
    ...(['dogLegFL', 'dogLegFR', 'dogLegHL', 'dogLegHR'] as const),
  ]);
  const { dog, dogBody, dogHead, dogTail, dogEarL, dogEarR } = parts;
  const { dogLegFL, dogLegFR, dogLegHL, dogLegHR } = parts;
  const hips = dogBody.position.y;

  /** `left` goes from 1 to 0 with every bark. */
  function bark({ piece, put }: Swarm, left: number): void {
    dogHead.rotation.x -= BARKS.nods * left;
    const { x, y, z } = dog.position;
    const turn = dog.rotation.y;
    const far = 0.14 + STROKE.far * (1 - left * left);
    for (const up of STROKE.fan) {
      const ahead = MOUTH.z + Math.cos(up) * far;
      const high = y + MOUTH.y + Math.sin(up) * far;
      piece.position.set(x + Math.sin(turn) * ahead, high, z + Math.cos(turn) * ahead);
      piece.rotation.set(0, turn - Math.PI / 2, up, 'YXZ');
      piece.scale.set(STROKE.long, STROKE.thick, STROKE.thick);
      piece.scale.multiplyScalar(Math.min(1, left * 2));
      put(white);
    }
    piece.rotation.order = 'XYZ';
  }

  return {
    /** While it `barks` one sees it in `strokes`. */
    draw(now: number, state: Dog, strokes: Swarm, barks: boolean) {
      const { sat, jumped, x, z, turn, gaze, way, low } = state;
      const high = heightOf(state);
      dog.position.set(x, heightAt(x, z) + high, z);
      dog.rotation.y = turn;
      const isRunning = sat === 0 && jumped === 0;
      const swing = isRunning ? Math.sin(way * RUN.pace) * RUN.angle : jumped > 0 ? 0.35 : 0;
      dogBody.position.y = hips - SIT.down * low;
      dogBody.rotation.x = -SIT.lean * low - (jumped > 0 ? 0.25 : 0);
      dogLegFL.rotation.x = swing + SIT.lean * low;
      dogLegFR.rotation.x = -swing + SIT.lean * low;
      dogLegHL.rotation.x = -swing - SIT.hind * low;
      dogLegHR.rotation.x = swing - SIT.hind * low;
      const looks = Math.atan2(Math.sin(gaze - turn), Math.cos(gaze - turn));
      dogHead.rotation.x = SIT.lean * low;
      dogHead.rotation.y = low * Math.max(-MOST_TURN, Math.min(MOST_TURN, looks));
      dogTail.rotation.z =
        Math.sin(now * WAG.pace) * WAG.angle * (isRunning || jumped > 0 ? 1 : 0.5);
      dogEarL.rotation.z = high * EARS;
      dogEarR.rotation.z = -high * EARS;
      const left = 1 - (now % BARKS.every) / BARKS.seconds;
      if (barks && left > 0) bark(strokes, left);
    },
  };
}
