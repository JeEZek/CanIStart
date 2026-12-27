import { type InstancedMesh, Object3D } from 'three/webgpu';
import { STEP_SECONDS } from '../../core/steps.ts';
import { createCrowd } from '../../shared/many.ts';
import type { Model } from '../../shared/model.ts';
import { MOST_SPLASHES, SPLASH_STEPS, type Splash } from './splash.ts';

/** So many drops the largest splash has. */
const DROPS = 22;
/** Some drops fly up steeply, others fly far, and most of them something in between. In meters per second. */
const FLIES = { low: 2, high: 5, near: 0.5, far: 2.3 };
const GRAVITY = 13;
/** They come from the edge of what falls into the water. */
const EDGE = 0.3;
const SIZE = { least: 0.7, more: 0.8 };
/** Steps that never meet, so that the drops of one splash spread evenly and no two of them are equal. */
const NEXT = { around: 2.4, up: 0.414, size: 0.732 };

interface Drops {
  readonly view: InstancedMesh;
  draw(splashes: readonly Splash[], share: number): void;
}

/** The drops that fly up wherever something leaves the water or falls into it. */
export function createDrops(model: Model): Drops {
  const drops = createCrowd(model.mesh('drop'), MOST_SPLASHES * DROPS);
  // Nobody sees the shadow of a drop.
  drops.view.castShadow = false;
  drops.view.receiveShadow = false;
  const one = new Object3D();
  return {
    view: drops.view,
    draw(splashes, share) {
      drops.clear();
      for (const { x, z, size, age } of splashes) {
        const time = (age + share) * STEP_SECONDS;
        const strong = Math.sqrt(size);
        const count = Math.ceil(DROPS * size);
        for (let k = 0; k < count; k++) {
          const angle = k * NEXT.around + x * 7;
          const steep = (k * NEXT.up) % 1;
          const up = (FLIES.low + (FLIES.high - FLIES.low) * steep) * strong;
          const out = (FLIES.far + (FLIES.near - FLIES.far) * steep) * strong;
          const away = EDGE * strong + out * time;
          const high = up * time - (GRAVITY * time * time) / 2;
          const large = (SIZE.least + SIZE.more * ((k * NEXT.size) % 1)) * strong;
          one.position.set(x + Math.sin(angle) * away, high, z + Math.cos(angle) * away);
          one.scale.setScalar(large * (1 - (0.6 * (age + share)) / SPLASH_STEPS));
          one.updateMatrix();
          drops.add(one.matrix);
        }
      }
    },
  };
}
