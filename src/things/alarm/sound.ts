import { Color } from 'three/webgpu';
import { WHITE, YELLOW } from '../../shared/colours.ts';
import { PIVOT } from './places.ts';
import type { Swarm } from './swarm.ts';

/** So far the mouth of the bell is below the point where it hangs. */
const MOUTH = 1.4;
/** A few short strokes jump off the edge of the bell when the sock has moved. How they are turned, on both sides. */
const JERK = { seconds: 0.5, fan: [-0.7, -0.25, 0.2], edge: 1.1, long: 0.17, thick: 0.035 };
/** A ring of short strokes goes out from the free bell. */
const RING = { seconds: 0.7, strokes: 14, from: 1.45, far: 1.1 };

const yellow = new Color(YELLOW);
const white = new Color(WHITE);

/** `age` counts the seconds since the sock has moved. */
export function drawJerk({ piece, put }: Swarm, age: number, angle: number): void {
  const part = age / JERK.seconds;
  if (part >= 1) return;
  const far = JERK.edge + 0.45 * Math.sqrt(part);
  for (const side of [-1, 1]) {
    for (const turn of JERK.fan) {
      piece.position.set(
        Math.sin(angle) * MOUTH + side * Math.cos(turn) * far,
        PIVOT.y - Math.cos(angle) * MOUTH + Math.sin(turn) * far,
        PIVOT.z + 0.9,
      );
      piece.rotation.set(0, 0, side * turn);
      piece.scale.set(JERK.long, JERK.thick, JERK.thick).multiplyScalar(1 - part * part);
      put(white);
    }
  }
}

/** `age` counts the seconds since the bell was heard. */
export function drawRing({ piece, put }: Swarm, age: number, angle: number): void {
  const part = age / RING.seconds;
  if (part >= 1) return;
  const far = RING.from + RING.far * part;
  for (let i = 0; i < RING.strokes; i++) {
    const turn = (i / RING.strokes) * Math.PI * 2;
    piece.position.set(
      Math.sin(angle) * MOUTH + Math.cos(turn) * far,
      PIVOT.y - MOUTH * 0.6 + Math.sin(turn) * far,
      PIVOT.z + 1.2,
    );
    piece.rotation.set(0, 0, turn);
    piece.scale.set(0.24, 0.075, 0.075).multiplyScalar(1 - part * part);
    put(i % 2 ? white : yellow);
  }
}
