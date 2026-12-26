import { Color, type InstancedMesh, Object3D } from 'three/webgpu';
import { buildBlocks } from '../../shared/blocks.ts';
import { WHITE } from '../../shared/colours.ts';
import { repeat } from '../../shared/many.ts';

export interface Boxes {
  readonly view: InstancedMesh;
  /** Set its place, size and turn, then call `put`. */
  readonly box: Object3D;
  /** Forgets all boxes of the last frame. */
  clear(): void;
  put(colour: Color): void;
}

/** Boxes of every size and colour that are placed anew in every frame. All of them are one draw call. */
export function createBoxes(most: number): Boxes {
  const view = repeat(buildBlocks([{ size: [1, 1, 1], at: [0, -0.5, 0], colour: WHITE }]), most);
  // Fire, water and rings have no shadow.
  view.castShadow = false;
  view.receiveShadow = false;
  const box = new Object3D();
  const none = new Color(WHITE);
  // The colours have to be there before the first picture.
  for (let i = 0; i < most; i++) view.setColorAt(i, none);
  view.count = 0;
  return {
    view,
    box,
    clear() {
      view.count = 0;
    },
    put(colour) {
      const i = view.count;
      if (i === most) return;
      box.updateMatrix();
      view.setMatrixAt(i, box.matrix);
      view.setColorAt(i, colour);
      view.count = i + 1;
      view.instanceMatrix.needsUpdate = true;
      if (view.instanceColor) view.instanceColor.needsUpdate = true;
    },
  };
}
