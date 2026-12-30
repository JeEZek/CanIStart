import { attribute } from 'three/tsl';
import {
  Color,
  DynamicDrawUsage,
  InstancedBufferAttribute,
  InstancedMesh,
  MeshBasicNodeMaterial,
  Object3D,
  TorusGeometry,
  type Vector3,
} from 'three/webgpu';
import { STEP_SECONDS } from '../../core/steps.ts';
import { MOST, type Stroke } from './strokes.ts';

const GOLD = new Color(0xffe9ae).multiplyScalar(1.9);
/** How a ring grows: from the edge of the bell far over its roof. */
const RING = { seconds: 0.85, from: 1.05, to: 3.4, thick: 0.024 };
/** They float in front of the bell, around its middle, seen from the middle of its lower edge. */
const FLOATS = { up: 0.55, before: 0.95 };

/** Sound that one can see: a golden ring runs away from the bell with every stroke. All of them are one draw call. */
export function createRings() {
  const strong = new InstancedBufferAttribute(new Float32Array(MOST), 1);
  const shape = new TorusGeometry(1, RING.thick, 6, 72);
  shape.setAttribute('strong', strong.setUsage(DynamicDrawUsage));
  const material = new MeshBasicNodeMaterial({ transparent: true, depthWrite: false, fog: false });
  material.color = GOLD;
  material.opacityNode = attribute<'float'>('strong', 'float');
  const view = new InstancedMesh(shape, material, MOST);
  view.frustumCulled = false;
  view.renderOrder = 6;
  const piece = new Object3D();
  return {
    view,
    /** `now` counts the steps of the game, and `mouth` is the middle of the lower edge of the bell. */
    draw(strokes: readonly Stroke[], now: number, mouth: Vector3) {
      view.count = 0;
      for (const { at, loud } of strokes) {
        const part = ((now - at) * STEP_SECONDS) / RING.seconds;
        if (part <= 0 || part >= 1) continue;
        const most = (RING.to - RING.from) * (0.35 + 0.65 * loud);
        const size = RING.from + most * (1 - (1 - part) ** 1.6);
        piece.position.copy(mouth);
        piece.position.y += FLOATS.up;
        piece.position.z += FLOATS.before;
        piece.scale.set(size, size, 1);
        piece.updateMatrix();
        view.setMatrixAt(view.count, piece.matrix);
        strong.setX(view.count, 0.95 * (1 - part) ** 0.8 * Math.min(1, loud * 1.6));
        view.count++;
      }
      view.visible = view.count > 0;
      view.instanceMatrix.needsUpdate = strong.needsUpdate = true;
    },
  };
}
