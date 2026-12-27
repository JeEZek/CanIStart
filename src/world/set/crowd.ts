import {
  Color,
  type InstancedMesh,
  Matrix4,
  type Mesh,
  type Quaternion,
  Vector3,
} from 'three/webgpu';
import { WHITE } from '../../shared/colours.ts';
import { repeat } from '../../shared/many.ts';
import { pop } from '../../shared/pop.ts';

/** So long one of them jumps, as a part of the whole time. */
const JUMPS = 0.3;

/** One of many, crooked in its own way. */
export interface Crooked {
  readonly at: Vector3;
  readonly turn: Quaternion;
  readonly size: Vector3;
  /** When it jumps up: from 0 to 0.7, and the second 99 from 1 to 1.7. */
  readonly start: number;
  /** Colours it all over. */
  readonly tint?: number;
}

export interface Crowd {
  readonly view: InstancedMesh;
  /** Up to 1 the first 99 jump up one after the other, up to 2 the second 99. */
  show(part: number): void;
}

/** The same world again and again, in the order in which they jump up. All of them cost only one draw call. */
export function createCrowd(one: Mesh, places: readonly Crooked[]): Crowd {
  const view = repeat(one, places.length);
  // The shadows of the sun do not reach so far.
  view.castShadow = false;
  view.receiveShadow = false;
  places.forEach(({ tint = WHITE }, i) => {
    view.setColorAt(i, new Color(tint));
  });
  const place = new Matrix4();
  const scale = new Vector3();
  let before = -1;
  return {
    view,
    show(part) {
      if (part === before) return;
      before = part;
      view.count = places.filter(({ start }) => start < part).length;
      view.visible = view.count > 0;
      places.forEach(({ at, turn, size, start }, i) => {
        scale.copy(size).multiplyScalar(pop((part - start) / JUMPS));
        view.setMatrixAt(i, place.compose(at, turn, scale));
      });
      view.instanceMatrix.needsUpdate = true;
    },
  };
}
