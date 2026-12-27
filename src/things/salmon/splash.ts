import { type InstancedMesh, Object3D } from 'three/webgpu';
import { STEP_SECONDS } from '../../core/steps.ts';
import { createCrowd } from '../../shared/many.ts';
import type { Model } from '../../shared/model.ts';
import { hopOf } from './hop.ts';
import { FISH, type Shoal } from './logic.ts';

const DROPS = 7;
const SPLASH = { seconds: 0.6, up: 3.6, out: 1.7, gravity: 13 };

interface Splashes {
  readonly view: InstancedMesh;
  draw(shoal: Shoal, share: number): void;
}

/** The drops that fly up wherever a fish leaves the water or falls back. */
export function createSplashes(model: Model): Splashes {
  const drops = createCrowd(model.mesh('drop'), FISH * DROPS);
  // Nobody sees the shadow of a drop.
  drops.view.castShadow = false;
  drops.view.receiveShadow = false;
  const one = new Object3D();
  return {
    view: drops.view,
    draw({ fish }, share) {
      drops.clear();
      fish.forEach((salmon, i) => {
        const { x, z, leap } = salmon;
        const since = leap === null ? hopOf(salmon, i, share).sinceWater : leap + share;
        const time = since * STEP_SECONDS;
        if (time > SPLASH.seconds) return;
        for (let k = 0; k < DROPS; k++) {
          const angle = (k / DROPS) * Math.PI * 2 + i;
          const out = 0.2 + SPLASH.out * time;
          const up = SPLASH.up * (k % 2 ? 1 : 0.7);
          const high = up * time - (SPLASH.gravity * time * time) / 2;
          one.position.set(x + Math.sin(angle) * out, high, z + Math.cos(angle) * out);
          one.scale.setScalar(1.2 - time / SPLASH.seconds);
          one.updateMatrix();
          drops.add(one.matrix);
        }
      });
    },
  };
}
