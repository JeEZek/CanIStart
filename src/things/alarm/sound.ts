import { Color } from 'three/webgpu';
import { INK, WHITE, YELLOW } from '../../shared/colours.ts';
import type { Boxes } from './boxes.ts';
import { PIVOT } from './places.ts';

/** So far the mouth of the bell is below the point where it hangs. */
const MOUTH = 1.4;
/** A few short strokes jump off the edge of the bell when the sock has moved. How they are turned, on both sides. */
const JERK = { seconds: 0.55, fan: [-0.75, -0.3, 0.15], edge: 1.25 };
/** A ring of short strokes goes out from the free bell. */
const RING = { seconds: 0.7, strokes: 14, from: 1.7, far: 1.6 };

const ink = new Color(INK);
const yellow = new Color(YELLOW);
const white = new Color(WHITE);

/** `age` counts the seconds since the sock has moved. */
export function drawJerk({ box, put }: Boxes, age: number, angle: number): void {
  const part = age / JERK.seconds;
  if (part >= 1) return;
  const far = JERK.edge + 0.45 * Math.sqrt(part);
  for (const side of [-1, 1]) {
    for (const turn of JERK.fan) {
      box.position.set(
        Math.sin(angle) * MOUTH + side * Math.cos(turn) * far,
        PIVOT.y - Math.cos(angle) * MOUTH + Math.sin(turn) * far,
        PIVOT.z + 0.9,
      );
      box.rotation.set(0, 0, side * turn);
      box.scale.set(0.5 * (1 - part * part), 0.12, 0.05);
      put(ink);
    }
  }
}

/** `age` counts the seconds since the bell was heard. */
export function drawRing({ box, put }: Boxes, age: number, angle: number): void {
  const part = age / RING.seconds;
  if (part >= 1) return;
  const far = RING.from + RING.far * part;
  for (let i = 0; i < RING.strokes; i++) {
    const turn = (i / RING.strokes) * Math.PI * 2;
    box.position.set(
      Math.sin(angle) * MOUTH + Math.cos(turn) * far,
      PIVOT.y - MOUTH * 0.6 + Math.sin(turn) * far,
      PIVOT.z + 1.2,
    );
    box.rotation.set(0, 0, turn);
    box.scale.set(0.5 * (1 - part) + 0.1, 0.12 * (1 - part), 0.05);
    put(i % 2 ? white : yellow);
  }
}
