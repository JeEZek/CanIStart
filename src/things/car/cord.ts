import { CapsuleGeometry, Mesh, MeshStandardNodeMaterial, Object3D, Vector3 } from 'three/webgpu';
import { ORANGE } from '../../shared/colours.ts';
import { repeat } from '../../shared/many.ts';
import { LINKS, type Rope, THICK } from './rope.ts';

/** One piece goes from every point to the next. It is so long before somebody stretches it. */
const LONG = 0.13;
const UP = new Vector3(0, 1, 0);

interface Cord {
  readonly view: Object3D;
  /** Shows the rope between two steps. `size` makes it disappear. */
  draw(rope: Rope, size: number, share: number): void;
}

/** An orange rope. Nobody sees through it, not even when it hides the visitor, because he has to find it. */
export function createCord(): Cord {
  const yarn = new MeshStandardNodeMaterial({ color: ORANGE, roughness: 0.85 });
  const view = repeat(new Mesh(new CapsuleGeometry(THICK, LONG, 3, 8), yarn), LINKS);
  const points = Array.from({ length: LINKS + 1 }, () => new Vector3());
  const piece = new Object3D();
  const way = new Vector3();
  return {
    view,
    draw({ at, before }, size, share) {
      view.visible = size > 0;
      points.forEach((point, i) => {
        const old = before[i];
        const now = at[i];
        if (old && now) point.lerpVectors(old, now, share);
        const last = points[i - 1];
        if (!last) return;
        way.subVectors(point, last);
        piece.position.lerpVectors(last, point, 0.5);
        piece.scale.set(size, way.length() / LONG, size);
        piece.quaternion.setFromUnitVectors(UP, way.normalize());
        piece.updateMatrix();
        view.setMatrixAt(i - 1, piece.matrix);
      });
      view.instanceMatrix.needsUpdate = true;
    },
  };
}
