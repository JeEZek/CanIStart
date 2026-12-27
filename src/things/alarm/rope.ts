import { type Object3D, Vector3 } from 'three/webgpu';
import type { Model } from '../../shared/model.ts';
import type { Alarm } from './logic.ts';

const DOWN = new Vector3(0, -1, 0);
const AHEAD = new Vector3(0, 0, 1);
/** So long the rope is in the file. */
const LONG = 1.95;
/** The handle is a little behind the end of the rope and higher, so that he does not run around inside of it. */
const BEHIND = new Vector3(0, 0.1, -0.3);

/** The rope goes from the bell to its end, wherever somebody has pulled it. */
export function createRope(model: Model) {
  const { bell, rope, handle } = model.parts(['bell', 'rope', 'handle']);
  /** Here the rope is tied to the bell, seen from the point where the bell hangs. */
  const tied = rope.position.clone().sub(bell.position);
  const way = new Vector3();
  const lean = (part: Object3D) => part.quaternion.setFromUnitVectors(DOWN, way);
  return {
    /** `size` is how large its handle is. */
    draw({ end }: Alarm, angle: number, size: number) {
      rope.position.copy(tied).applyAxisAngle(AHEAD, angle).add(bell.position);
      handle.position.set(end.x, end.y, end.z).add(BEHIND);
      way.subVectors(handle.position, rope.position);
      const long = way.length();
      way.divideScalar(long);
      lean(rope);
      rope.scale.y = long / LONG;
      lean(handle);
      handle.scale.setScalar(size);
    },
  };
}
