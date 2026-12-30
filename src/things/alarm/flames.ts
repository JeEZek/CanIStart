import { Color } from 'three/webgpu';
import { smooth } from '../../core/curves.ts';
import type { Model } from '../../shared/model.ts';
import { leftOf } from './fires.ts';
import { HOUSE } from './places.ts';
import { show } from './show.ts';
import type { Swarm } from './swarm.ts';

const FLAMES = [0, 1, 2, 3, 4] as const;
/** Which fire each flame belongs to, the roof, the window or the door, and how large it is there. */
const BELONGS = [0, 0, 0, 1, 2] as const;
const SIZES = [1.12, 1.1, 1.1, 1.1, 1.45] as const;
/** So much smoke comes from each of these fires. */
const SMOKES = [0.55, 0.25, 0.2] as const;
/** It comes out of the hole in the roof. */
const SMOKE = { puffs: 14, x: HOUSE.x + 0.15, y: 2.9, z: HOUSE.z + 0.1, way: 4 };
export const PUFFS = SMOKE.puffs;
const DARK = new Color(0x4c484e);
const STEAM = new Color(0xf7f5f0);
const tone = new Color();

/** Dark smoke while it burns, white steam afterwards. The puffs become smaller on their way. */
function drawSmoke({ piece, put }: Swarm, now: number, fire: number): void {
  tone.lerpColors(STEAM, DARK, smooth(fire));
  for (let i = 0; i < SMOKE.puffs; i++) {
    const part = (now * 0.2 + i / SMOKE.puffs) % 1;
    const own = 0.8 + ((i * 7) % 5) * 0.1;
    const size = 0.52 * own * smooth(part * 6) * (1 - part) ** 0.7 * (0.4 + fire * 0.6);
    const aside = Math.sin(part * 6 + i * 2.4) * 0.26 + part * 1.1;
    piece.position.set(SMOKE.x + aside, SMOKE.y + part * SMOKE.way, SMOKE.z - part);
    piece.rotation.set(part * 2, i * 2.4, part + i);
    show(piece, size);
    put(tone);
  }
}

/** Flames of felt in the roof, the window and the door, and the smoke over the house. */
export function createFlames(model: Model) {
  const feet = model.parts(FLAMES.map((i) => `flame${i}` as const));
  const tips = model.parts(FLAMES.map((i) => `flame${i}Tip` as const));
  return {
    /** `aimed` counts the steps in which water has been going to the house. */
    draw(puffs: Swarm, aimed: number, now: number) {
      for (const i of FLAMES) {
        const left = leftOf(BELONGS[i], aimed);
        const foot = feet[`flame${i}`];
        const tip = tips[`flame${i}Tip`];
        // It fights: under the water it ducks and jumps up again, every time a little lower.
        const fights = left < 1 ? 1 + 0.28 * Math.sin(left * 21) * left : 1;
        const tall = 1 + Math.sin(now * 9 + i * 2.1) * 0.13 + Math.sin(now * 15.3 + i) * 0.05;
        show(foot, smooth(left * 1.15) * fights * SIZES[i]);
        foot.scale.x *= 2 - tall;
        foot.scale.y *= tall;
        tip.rotation.z = Math.sin(now * 6.1 + i * 1.7) * 0.34;
        tip.position.x = Math.sin(now * 6.1 + i * 1.7 + 0.9) * -0.05;
        tip.scale.y = 1 + Math.sin(now * 12.7 + i * 2.9) * 0.18;
      }
      const fire = SMOKES.reduce((sum, much, i) => sum + much * leftOf(i, aimed), 0);
      drawSmoke(puffs, now, fire);
    },
  };
}
