import { Color } from 'three/webgpu';
import { arc, smooth } from '../../core/curves.ts';
import type { Model } from '../../shared/model.ts';
import { HOSES, HOSES_START } from './crew.ts';
import { HOUSE } from './places.ts';
import { show } from './show.ts';
import type { Swarm } from './swarm.ts';

const FLAMES = [0, 1, 2, 3, 4] as const;
/** The smoke comes out of the hole in the roof. */
const SMOKE = { puffs: 12, x: HOUSE.x + 0.15, y: 2.9, z: HOUSE.z + 0.1, way: 4 };
const DROPS = 20;
const WATER_SECONDS = 1.3;

const DARK = new Color(0x5a565c);
const STEAM = new Color(0xf7f5f0);
const WATER = new Color(0xb4e2ff);
const smokeColour = new Color();

/** How much of the fire is left, `since` the repair. */
const fireAt = (since: number) => 1 - smooth((since - HOSES_START - 0.2) / WATER_SECONDS);

/** Dark smoke while it burns, white steam afterwards. The puffs become smaller on their way. */
function drawSmoke({ piece, put }: Swarm, now: number, fire: number) {
  smokeColour.lerpColors(STEAM, DARK, smooth(fire));
  for (let i = 0; i < SMOKE.puffs; i++) {
    const part = (now * 0.2 + i / SMOKE.puffs) % 1;
    const own = 0.8 + ((i * 7) % 5) * 0.1;
    const size = 0.5 * own * smooth(part * 6) * (1 - part) ** 0.7 * (0.55 + fire * 0.45);
    const aside = Math.sin(part * 6 + i * 2.4) * 0.26 + part * 1.1;
    piece.position.set(SMOKE.x + aside, SMOKE.y + part * SMOKE.way, SMOKE.z - part);
    piece.rotation.set(part * 2, i * 2.4, part + i);
    show(piece, size);
    put(smokeColour);
  }
}

/** Round drops fly in an arc from both hoses into the fire. */
function drawWater({ piece, put }: Swarm, now: number, since: number) {
  const time = since - HOSES_START;
  if (time < 0 || time > WATER_SECONDS + 0.4) return;
  HOSES.forEach((hose, side) => {
    for (let i = 0; i < DROPS; i++) {
      const part = (now * 1.7 + i / DROPS) % 1;
      if (part * 0.5 > time) continue;
      const x = HOUSE.x + (side - 0.5) * 0.9;
      piece.position.set(
        hose.x + (x - hose.x) * part,
        0.8 + 1.7 * part + 1.3 * arc(part),
        hose.z - 0.7 + (HOUSE.z + 1.1 - hose.z) * part,
      );
      // Every drop is long in the direction of its flight.
      piece.rotation.set(1.1 - part * 2.2, 0, 0);
      piece.scale.setScalar(0.05 + part * 0.05 + ((i * 5) % 7) * 0.006);
      piece.scale.z *= 1.7;
      put(WATER);
    }
  });
}

/** Flames of felt that lick out of the roof and the window until the firemen come. */
export function createFire(model: Model) {
  const feet = model.parts(FLAMES.map((i) => `flame${i}` as const));
  const tips = model.parts(FLAMES.map((i) => `flame${i}Tip` as const));
  return {
    /** `since` counts the seconds after the repair, 0 before. */
    draw(puffs: Swarm, drops: Swarm, now: number, since: number) {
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
      drawSmoke(puffs, now, fire);
      drawWater(drops, now, since);
    },
  };
}
