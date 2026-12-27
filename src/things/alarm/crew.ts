import { Color } from 'three/webgpu';
import { arc } from '../../core/curves.ts';
import { BLUE, INK } from '../../shared/colours.ts';
import type { Model } from '../../shared/model.ts';
import type { Boxes } from './boxes.ts';
import { createMan, JUMPS } from './man.ts';
import { BED_HEIGHT, BEDS } from './places.ts';

/** Here they land and spray the water. */
export const HOSES = [
  { x: 1.98, z: -1 },
  { x: 2.78, z: -1.05 },
] as const;
/** The second fireman is a little slower. In seconds. */
const LATER = 0.12;
export const HOSES_START = JUMPS + LATER;
const QUILT_SECONDS = 1.5;
/** The bars of a Z: how high, how it is turned and how long. */
const BARS = [
  { y: 0.2, turn: 0, long: 0.4 },
  { y: 0, turn: 0.79, long: 0.5 },
  { y: -0.2, turn: 0, long: 0.4 },
];

const blue = new Color(BLUE);
const ink = new Color(INK);

function drawSleep({ box, put }: Boxes, now: number) {
  for (const { x, z, side } of BEDS) {
    for (let i = 0; i < 2; i++) {
      const part = (now * 0.4 + i / 2) % 1;
      const size = (0.6 + part * 0.7) * Math.min(1, (1 - part) * 5);
      for (const { y, turn, long } of BARS) {
        const sway = Math.sin(part * 5) * 0.15;
        box.position.set(x + side * 0.7 + sway, 1.4 + part * 1.3 + y * size, z);
        box.rotation.set(0, 0, turn);
        box.scale.set(long * size, 0.09 * size, 0.06);
        put(ink);
      }
    }
  }
}

/** The quilts fly up and fall back on the empty beds. */
function drawQuilts({ box, put }: Boxes, now: number, since: number, shake: number) {
  const part = Math.min(1, since / QUILT_SECONDS);
  for (const { x, z, side } of BEDS) {
    const breath = Math.sin(now * 1.8 + side) * 0.03 * (1 - part) + shake * 0.25;
    box.position.set(x - side * 0.4, BED_HEIGHT + 0.2 + breath / 2 + 2.6 * arc(part), z);
    box.rotation.set(part * Math.PI * 2, 0, 0);
    box.scale.set(1.3, 0.42 + breath - part * 0.2, 1.16);
    put(blue);
  }
}

/** Two firemen who sleep until the bell rings. */
export function createCrew(model: Model) {
  const men = [createMan(model, 1, BEDS[0], HOSES[0]), createMan(model, 2, BEDS[1], HOSES[1])];
  return {
    /** `since` counts the seconds after the repair, `shake` is how much the bell disturbs them in their sleep. */
    draw(boxes: Boxes, now: number, since: number, shake: number) {
      men.forEach((man, i) => {
        man.draw(now, since - i * LATER, shake);
      });
      if (since === 0) drawSleep(boxes, now);
      drawQuilts(boxes, now, since, shake);
    },
  };
}
