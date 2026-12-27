import { Color } from 'three/webgpu';
import { INK } from '../../shared/colours.ts';
import type { Boxes } from './boxes.ts';
import { MOUTH } from './parts.ts';
import { PIVOT } from './places.ts';

const SECONDS = 0.55;
/** How the lines are turned, on both sides of the bell. */
const FAN = [-0.75, -0.3, 0.15];
const EDGE = 1.25;
const ink = new Color(INK);

/** A few short lines jump off the edge of the bell when the sock has moved, `age` seconds ago. */
export function drawJerk({ box, put }: Boxes, age: number, angle: number): void {
  const part = age / SECONDS;
  if (part >= 1) return;
  const far = EDGE + 0.45 * Math.sqrt(part);
  for (const side of [-1, 1]) {
    for (const turn of FAN) {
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
