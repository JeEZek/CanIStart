import { Group, Vector3 } from 'three/webgpu';
import { type Alarm, ROPE } from './logic.ts';
import { buildCord, buildKnot, MOUTH } from './parts.ts';
import { PIVOT } from './places.ts';

/** Here the rope is tied to the bell, seen from the point where the bell hangs. */
const TIED = new Vector3(ROPE.x, 0.1 - MOUTH, 0.75);
const DOWN = new Vector3(0, -1, 0);
const AHEAD = new Vector3(0, 0, 1);

interface Rope {
  readonly view: Group;
  /** `bell` is how the bell hangs. */
  draw(alarm: Alarm, bell: number): void;
}

/** The rope goes from the bell to its end. */
export function createRope(): Rope {
  const cord = buildCord();
  const knot = buildKnot();
  const view = new Group();
  view.add(cord, knot);
  const tied = new Vector3();
  const way = new Vector3();
  return {
    view,
    draw({ end }, bell) {
      tied.copy(TIED).applyAxisAngle(AHEAD, bell);
      tied.y += PIVOT.y;
      tied.z += PIVOT.z;
      knot.position.set(end.x, end.y, end.z);
      cord.position.addVectors(tied, knot.position).multiplyScalar(0.5);
      way.subVectors(knot.position, tied);
      const long = way.length();
      knot.quaternion.setFromUnitVectors(DOWN, way.divideScalar(long));
      cord.quaternion.copy(knot.quaternion);
      cord.scale.y = long;
    },
  };
}
