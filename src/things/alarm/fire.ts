import { Color } from 'three/webgpu';
import { arc, smooth } from '../../core/curves.ts';
import { BLUE, INK, WHITE } from '../../shared/colours.ts';
import type { Model } from '../../shared/model.ts';
import type { Boxes } from './boxes.ts';
import { HOSES, HOSES_START } from './crew.ts';
import { HOUSE } from './places.ts';
import { show } from './show.ts';

const FLAMES = [0, 1, 2, 3, 4] as const;
const SMOKE = 9;
const SMOKE_WAY = 3.2;
const DROPS = 14;
const WATER_SECONDS = 1.3;

const blue = new Color(BLUE);
const white = new Color(WHITE);
const black = new Color(INK);
const smokeColour = new Color();

/** How much of the fire is left, `since` the repair. */
const fireAt = (since: number) => 1 - smooth((since - HOSES_START - 0.2) / WATER_SECONDS);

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

/** Flames of felt that lick out of the roof and the window until the firemen come. */
export function createFire(model: Model) {
  const feet = model.parts(FLAMES.map((i) => `flame${i}` as const));
  const tips = model.parts(FLAMES.map((i) => `flame${i}Tip` as const));
  return {
    /** `since` counts the seconds after the repair, 0 before. */
    draw(boxes: Boxes, now: number, since: number) {
      const fire = fireAt(since);
      for (const i of FLAMES) {
        const foot = feet[`flame${i}`];
        const tip = tips[`flame${i}Tip`];
        const tall = 1 + Math.sin(now * 9 + i * 2.1) * 0.13 + Math.sin(now * 15.3 + i) * 0.05;
        show(foot, fire);
        foot.scale.x *= 2 - tall;
        foot.scale.y *= tall;
        tip.rotation.z = Math.sin(now * 6.1 + i * 1.7) * 0.34;
        tip.position.x = Math.sin(now * 6.1 + i * 1.7 + 0.9) * -0.05;
        tip.scale.y = 1 + Math.sin(now * 12.7 + i * 2.9) * 0.18;
      }
      drawSmoke(boxes, now, fire);
      drawWater(boxes, now, since);
    },
  };
}
