import { Color } from 'three/webgpu';
import { arc, smooth } from '../../core/curves.ts';
import { BLUE, INK, RED, WHITE, YELLOW } from '../../shared/colours.ts';
import type { Boxes } from './boxes.ts';
import { HOSES, HOSES_START } from './crew.ts';
import { MOUTH } from './parts.ts';
import { HOUSE, PIVOT } from './places.ts';

interface Flame {
  readonly x: number;
  readonly y: number;
  readonly z: number;
  readonly high: number;
}

const FLAMES: readonly Flame[] = [
  { x: -1, y: 2, z: 0.6, high: 1 },
  { x: -0.35, y: 2.5, z: 0.4, high: 1.5 },
  { x: 0.4, y: 2.5, z: 0.4, high: 1.2 },
  { x: 1.05, y: 2, z: 0.6, high: 1.1 },
  { x: 0.5, y: 0.8, z: 1.1, high: 0.9 },
];
const SMOKE = 9;
const SMOKE_WAY = 3.2;
const DROPS = 14;
const WATER_SECONDS = 1.3;
const DASHES = 14;
const RING_SECONDS = 0.7;

const red = new Color(RED);
const yellow = new Color(YELLOW);
const blue = new Color(BLUE);
const white = new Color(WHITE);
const black = new Color(INK);
const smokeColour = new Color();

/** How much of the fire is left, `since` the repair. */
const fireAt = (since: number) => 1 - smooth((since - HOSES_START - 0.2) / WATER_SECONDS);

function drawFlames({ box, put }: Boxes, now: number, fire: number) {
  if (fire < 0.02) return;
  FLAMES.forEach(({ x, y, z, high }, i) => {
    const tall = high * fire * (1 + Math.sin(now * 11 + i * 2) * 0.22);
    box.rotation.set(0, Math.PI / 4, Math.sin(now * 7 + i) * 0.12);
    box.position.set(HOUSE.x + x, y + tall / 2, HOUSE.z + z);
    box.scale.set(0.42 * fire, tall, 0.42 * fire);
    put(red);
    box.position.set(HOUSE.x + x, y + tall * 0.3, HOUSE.z + z + 0.22);
    box.scale.set(0.24 * fire, tall * 0.6, 0.24 * fire);
    put(yellow);
  });
}

/** Black smoke while it burns, white clouds of steam afterwards. */
function drawSmoke({ box, put }: Boxes, now: number, fire: number) {
  smokeColour.lerpColors(white, black, fire * 0.75);
  for (let i = 0; i < SMOKE; i++) {
    const part = (now * 0.25 + i / SMOKE) % 1;
    const size = (0.3 + part * 0.75) * Math.min(1, (1 - part) * 4) * (0.7 + fire * 0.3);
    const side = Math.sin(part * 5 + i) * 0.25 + part * 0.8;
    box.position.set(HOUSE.x + side, 2.9 + part * SMOKE_WAY, HOUSE.z - 0.2);
    box.rotation.set(part * 2, i, part);
    box.scale.setScalar(size);
    put(smokeColour);
  }
}

function drawWater({ box, put }: Boxes, now: number, since: number) {
  const time = since - HOSES_START;
  if (time < 0 || time > WATER_SECONDS + 0.4) return;
  HOSES.forEach((hose, side) => {
    for (let i = 0; i < DROPS; i++) {
      const part = (now * 1.7 + i / DROPS) % 1;
      if (part * 0.5 > time) continue;
      const x = HOUSE.x + (side - 0.5) * 1.1;
      box.position.set(
        hose.x + (x - hose.x) * part,
        0.8 + 1.7 * part + 1.3 * arc(part),
        hose.z + (HOUSE.z + 0.4 - hose.z) * part,
      );
      box.rotation.set(now * 5 + i, i, 0);
      box.scale.setScalar(0.17 + part * 0.2);
      put(blue);
    }
  });
}

/** A ring of short lines goes out from the bell. */
function drawRing({ box, put }: Boxes, age: number, angle: number) {
  const part = age / RING_SECONDS;
  if (part >= 1) return;
  const far = 1.7 + 1.6 * part;
  for (let i = 0; i < DASHES; i++) {
    const turn = (i / DASHES) * Math.PI * 2;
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

interface Fire {
  readonly now: number;
  /** Seconds since the repair, 0 before. */
  readonly since: number;
  readonly angle: number;
  /** Seconds since the bell was heard, only when it is free. */
  readonly rang: number;
}

export function drawFire(boxes: Boxes, { now, since, angle, rang }: Fire): void {
  const fire = fireAt(since);
  drawFlames(boxes, now, fire);
  drawSmoke(boxes, now, fire);
  drawWater(boxes, now, since);
  drawRing(boxes, rang, angle);
}
