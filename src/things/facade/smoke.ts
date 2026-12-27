import { type InstancedMesh, Object3D } from 'three/webgpu';
import { smooth } from '../../core/curves.ts';
import { repeat } from '../../shared/many.ts';
import type { Model } from '../../shared/model.ts';
import { CHIMNEY } from './frame.ts';
import type { Moment } from './parts.ts';

const PUFFS = 7;
const RISES = { waits: 1.1, seconds: 3.4, high: 1.7, aside: 1.1 };

interface Smoke {
  readonly view: InstancedMesh;
  draw(moment: Moment): void;
}

/** When the house is whole, somebody makes a fire in its stove. */
export function createSmoke(model: Model): Smoke {
  const view = repeat(model.mesh('puff'), PUFFS);
  view.castShadow = false;
  const place = new Object3D();
  return {
    view,
    draw({ now, since, raised }) {
      view.visible = since > RISES.waits;
      if (!view.visible) return;
      for (let i = 0; i < PUFFS; i++) {
        const part = (now / RISES.seconds + i / PUFFS) % 1;
        const begins = smooth((since - RISES.waits) / RISES.seconds - part + 0.2);
        place.position.set(
          CHIMNEY.x + part * part * RISES.aside,
          CHIMNEY.y + raised + part * RISES.high,
          CHIMNEY.z + Math.sin(part * 5 + i) * 0.06,
        );
        place.rotation.set(part * 1.4, i * 2, 0);
        place.scale.setScalar((0.24 + part * 0.75) * smooth((1 - part) * 3) * begins);
        place.updateMatrix();
        view.setMatrixAt(i, place.matrix);
      }
      view.instanceMatrix.needsUpdate = true;
    },
  };
}
