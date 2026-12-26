import { Color, type Mesh, Vector3 } from 'three/webgpu';
import { ORANGE } from '../../shared/colours.ts';
import { MOUTH } from './bell.ts';
import type { Boxes } from './boxes.ts';
import { type Alarm, ROPE } from './logic.ts';
import { buildKnot } from './parts.ts';
import { PIVOT } from './places.ts';

/** Here the rope is tied to the bell, seen from the point where the bell hangs. */
const TIED = new Vector3(ROPE.x, 0.1 - MOUTH, 0.75);
const DOWN = new Vector3(0, -1, 0);
const AHEAD = new Vector3(0, 0, 1);
const THICK = 0.13;

const orange = new Color(ORANGE);

interface Rope {
  /** The thick end. The rope itself is one of the boxes. */
  readonly view: Mesh;
  draw(boxes: Boxes, alarm: Alarm, bell: number, size: number): void;
}

/** The rope goes from the bell to its end, wherever somebody has pulled it. */
export function createRope(): Rope {
  const view = buildKnot();
  const tied = new Vector3();
  const way = new Vector3();
  return {
    view,
    draw({ box, put }, { end }, bell, size) {
      tied.copy(TIED).applyAxisAngle(AHEAD, bell);
      tied.y += PIVOT.y;
      tied.z += PIVOT.z;
      view.position.set(end.x, end.y, end.z);
      box.position.addVectors(tied, view.position).multiplyScalar(0.5);
      way.subVectors(view.position, tied);
      const long = way.length();
      view.quaternion.setFromUnitVectors(DOWN, way.divideScalar(long));
      view.scale.setScalar(size);
      box.quaternion.copy(view.quaternion);
      box.scale.set(THICK, long, THICK);
      put(orange);
    },
  };
}
