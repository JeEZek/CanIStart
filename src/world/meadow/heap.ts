import { normalWorldGeometry, positionLocal, vec3 } from 'three/tsl';
import {
  type BufferGeometry,
  type Color,
  DoubleSide,
  InstancedMesh,
  Matrix4,
  Vector3,
} from 'three/webgpu';
import type { Wave } from '../wave.ts';
import { createMatte } from './matte.ts';
import { type Eye, sideAt } from './sight.ts';

/** So deep everything lies under the white floor before the wave brings it up. */
const HIDDEN = 4;
/** A piece at the border of the picture still counts. */
const BORDER = 0.3;
/** On this part of the way out of sight a piece gets smaller, so that nothing appears suddenly. */
const FADES = 0.25;

export interface Piece {
  readonly at: Vector3;
  readonly place: Matrix4;
  readonly colour: Color;
}

export interface Limits {
  /** Never more are in the picture. If there are too many, the farthest ones are missing. */
  readonly most: number;
  /** Farther away they are too small. */
  readonly sight: number;
}

/** Many small pieces of the same shape. Only the ones that the camera sees are drawn, all of them at once. */
export interface Heap {
  readonly view: InstancedMesh;
  /** On a slow computer they are only drawn up to the part `near` of the way. */
  lay(eye: Eye, near: number): void;
}

/**
 * `pieces` may lie anywhere on the land. They are sorted by rows, so it only has to look at the ones
 * between the lower edge of the picture and the end of the sight.
 */
export function createHeap(
  shape: BufferGeometry,
  all: readonly Piece[],
  { most, sight }: Limits,
  wave: Wave,
): Heap {
  const pieces = all.toSorted((one, other) => other.at.z - one.at.z);
  const material = createMatte(
    { normal: normalWorldGeometry },
    { side: DoubleSide, vertexColors: shape.hasAttribute('color') },
  );
  const sinks = wave.thereAt(positionLocal.xz).oneMinus().mul(HIDDEN);
  material.positionNode = positionLocal.sub(vec3(0, sinks, 0));
  const view = new InstancedMesh(shape, material, most);
  view.receiveShadow = true;
  view.frustumCulled = false;

  const place = new Matrix4();
  const size = new Vector3();
  /** The number of the first piece that lies at least so far to the back. */
  function firstBehind(z: number): number {
    let [from, to] = [0, pieces.length];
    while (from < to) {
      const middle = (from + to) >> 1;
      if ((pieces[middle]?.at.z ?? z) > z) from = middle + 1;
      else to = middle;
    }
    return from;
  }
  return {
    view,
    lay(eye, near) {
      const { x, y, z, begins } = eye;
      const end = z - sight * near;
      let count = 0;
      if (y < sight)
        for (let i = firstBehind(z - begins); i < pieces.length && count < most; i++) {
          const piece = pieces[i];
          if (!piece || piece.at.z < end) break;
          if (Math.abs(piece.at.x - x) > sideAt(eye, z - piece.at.z) + BORDER) continue;
          const left = (piece.at.z - end) / ((z - end) * FADES);
          view.setMatrixAt(
            count,
            left < 1 ? place.copy(piece.place).scale(size.setScalar(left)) : piece.place,
          );
          view.setColorAt(count++, piece.colour);
        }
      view.count = count;
      view.visible = count > 0;
      for (const changed of [view.instanceMatrix, view.instanceColor]) {
        if (!changed) continue;
        changed.clearUpdateRanges();
        changed.addUpdateRange(0, count * changed.itemSize);
        changed.needsUpdate = true;
      }
    },
  };
}
