import { type InstancedMesh, Object3D } from 'three/webgpu';
import { smooth } from '../../core/curves.ts';
import { repeat } from '../../shared/many.ts';
import type { Model } from '../../shared/model.ts';
import { CHIMNEY, CLOUD } from './frame.ts';
import { HOUSE } from './logic.ts';

/** So high the cloud hangs. The roof that comes from the front lifts it, when it is pulled out so far. */
const HANGS = { y: 3.62, higher: 0.85, from: 1.7, to: 2.8 };
/** When there is nobody left to rain on, it goes away. */
const LEAVES = { waits: 1.4, seconds: 2.4, right: 3.4, up: 1.1 };
const PUFFS = 7;
const SMOKE = { waits: 1.1, seconds: 3.4, high: 1.7, aside: 1.1 };

interface Sky {
  readonly smoke: InstancedMesh;
  /** `raised` is how high the roof is above its place. */
  draw(depth: number, now: number, since: number, raised: number): void;
}

/** The cloud that rains on the family, and the smoke when the house is whole. */
export function createSky(model: Model): Sky {
  const { cloud } = model.parts(['cloud']);
  // One sees its long side.
  cloud.rotation.y = -HOUSE.turn;
  const smoke = repeat(model.mesh('puff'), PUFFS);
  smoke.castShadow = false;
  const place = new Object3D();
  return {
    smoke,
    draw(depth, now, since, raised) {
      const gone = Math.max(0, since - LEAVES.waits) / LEAVES.seconds;
      const away = gone * gone * LEAVES.right;
      const lifted = smooth((depth - HANGS.from) / (HANGS.to - HANGS.from)) * HANGS.higher;
      cloud.position.set(
        CLOUD.x + Math.sin(now * 0.6) * 0.08 + away * Math.cos(HOUSE.turn),
        HANGS.y + lifted + raised + Math.sin(now * 0.9) * 0.04 + gone * LEAVES.up,
        -CLOUD.deep + away * Math.sin(HOUSE.turn),
      );
      cloud.scale.setScalar(1 - smooth((gone - 0.35) / 0.65));

      smoke.visible = since > SMOKE.waits;
      if (!smoke.visible) return;
      for (let i = 0; i < PUFFS; i++) {
        const part = (now / SMOKE.seconds + i / PUFFS) % 1;
        const begins = smooth((since - SMOKE.waits) / SMOKE.seconds - part + 0.2);
        place.position.set(
          CHIMNEY.x + part * part * SMOKE.aside,
          CHIMNEY.y + raised + part * SMOKE.high,
          CHIMNEY.z + Math.sin(part * 5 + i) * 0.06,
        );
        place.rotation.set(part * 1.4, i * 2, 0);
        place.scale.setScalar((0.24 + part * 0.75) * smooth((1 - part) * 3) * begins);
        place.updateMatrix();
        smoke.setMatrixAt(i, place.matrix);
      }
      smoke.instanceMatrix.needsUpdate = true;
    },
  };
}
