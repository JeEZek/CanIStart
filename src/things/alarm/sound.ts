import { Color, type Vector3 } from 'three/webgpu';
import { WHITE, YELLOW } from '../../shared/colours.ts';
import type { Swarm } from './swarm.ts';

/** A few short strokes jump off the edge of the bell when the sock has moved. How they are turned, on both sides. */
const JERK = { seconds: 0.5, fan: [-0.7, -0.25, 0.2], edge: 1.1, long: 0.17, thick: 0.035 };
/** A ring of short strokes goes out from the free bell. */
const RING = { seconds: 0.7, strokes: 14, from: 1.45, far: 1.1, higher: 0.55 };
/** All of them float in front of the bell. */
const BEFORE = 1.05;

const yellow = new Color(YELLOW);
const white = new Color(WHITE);

/** `age` counts the seconds since the sock has moved, `mouth` is the middle of the edge of the bell. */
export function drawJerk({ piece, put }: Swarm, age: number, mouth: Vector3): void {
  const part = age / JERK.seconds;
  if (part >= 1) return;
  const far = JERK.edge + 0.45 * Math.sqrt(part);
  for (const side of [-1, 1]) {
    for (const turn of JERK.fan) {
      piece.position.set(side * Math.cos(turn) * far, Math.sin(turn) * far, BEFORE).add(mouth);
      piece.rotation.set(0, 0, side * turn);
      piece.scale.set(JERK.long, JERK.thick, JERK.thick).multiplyScalar(1 - part * part);
      put(white);
    }
  }
}

/** `age` counts the seconds since the bell was heard. */
export function drawRing({ piece, put }: Swarm, age: number, mouth: Vector3): void {
  const part = age / RING.seconds;
  if (part >= 1) return;
  const far = RING.from + RING.far * part;
  for (let i = 0; i < RING.strokes; i++) {
    const turn = (i / RING.strokes) * Math.PI * 2;
    piece.position.set(Math.cos(turn) * far, Math.sin(turn) * far + RING.higher, BEFORE).add(mouth);
    piece.rotation.set(0, 0, turn);
    piece.scale.set(0.24, 0.075, 0.075).multiplyScalar(1 - part * part);
    put(i % 2 ? white : yellow);
  }
}
