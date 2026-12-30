import { Quaternion, Vector3 } from 'three/webgpu';
import { arc } from '../../core/curves.ts';
import type { Model } from '../../shared/model.ts';

/** Where it touches the back of the board, told from its lower edge. */
const HELD = new Vector3(0.55, 1.95, -0.19);
/** When the board does not lean against it any more it falls over to his right, so quickly, and hops once. In steps. */
const LIES = new Vector3(-0.97, 0.05, -0.24).normalize();
const FALLS = { steps: 46, hops: 14, high: 0.05 };

/** The broom behind the board. In the file it stands upright on its bristles. */
export function createBroom(model: Model) {
  const { card, broom } = model.parts(['card', 'broom']);
  const up = new Vector3(0, 1, 0);
  const way = new Vector3();
  const leans = new Quaternion();
  const lies = new Quaternion().setFromUnitVectors(up, LIES);
  return {
    /** `dropped`: for how many steps nobody has leaned against it. */
    draw(dropped: number) {
      if (dropped === 0) {
        way.copy(HELD).applyMatrix4(card.matrix).sub(broom.position).normalize();
        leans.setFromUnitVectors(up, way);
      }
      const part = Math.min(1, dropped / FALLS.steps);
      const hop = Math.min(1, Math.max(0, (dropped - FALLS.steps) / FALLS.hops));
      broom.quaternion.slerpQuaternions(leans, lies, part ** 2.2 - FALLS.high * arc(hop));
    },
  };
}
