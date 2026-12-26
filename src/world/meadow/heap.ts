import { normalWorldGeometry, positionLocal, vec3 } from 'three/tsl';
import {
  type BufferGeometry,
  type Color,
  DoubleSide,
  InstancedMesh,
  type Matrix4,
  type Vector3,
} from 'three/webgpu';
import type { Wave } from '../wave.ts';
import { createMatte } from './matte.ts';
import { type Eye, sideAt } from './sight.ts';

/** So deep everything lies under the white floor before the wave brings it up. */
const HIDDEN = 4;
/** A piece at the border of the picture still counts. */
const BORDER = 0.3;

export interface Piece {
  readonly at: Vector3;
  readonly place: Matrix4;
  readonly colour: Color;
}

export interface Limits {
  /** Never more are in the picture. */
  readonly most: number;
  /** Farther away they are too small. */
  readonly sight: number;
}

/** Many small pieces of the same shape. Only the ones that the camera sees are drawn, all of them at once. */
export interface Heap {
  readonly view: InstancedMesh;
  lay(eye: Eye): void;
}

export function createHeap(
  shape: BufferGeometry,
  pieces: readonly Piece[],
  { most, sight }: Limits,
  wave: Wave,
): Heap {
  const material = createMatte(
    { normal: normalWorldGeometry },
    { side: DoubleSide, vertexColors: shape.hasAttribute('color') },
  );
  const sinks = wave.thereAt(positionLocal.xz).oneMinus().mul(HIDDEN);
  material.positionNode = positionLocal.sub(vec3(0, sinks, 0));
  const view = new InstancedMesh(shape, material, most);
  view.receiveShadow = true;
  view.frustumCulled = false;
  return {
    view,
    lay(eye) {
      const { x, y, z, begins } = eye;
      let count = 0;
      for (const { at, place, colour } of pieces) {
        const away = z - at.z;
        if (count === most || y > sight) break;
        if (away < begins || away > sight || Math.abs(at.x - x) > sideAt(eye, away) + BORDER)
          continue;
        view.setMatrixAt(count, place);
        view.setColorAt(count++, colour);
      }
      view.count = count;
      view.visible = count > 0;
      view.instanceMatrix.needsUpdate = true;
      if (view.instanceColor) view.instanceColor.needsUpdate = true;
    },
  };
}
