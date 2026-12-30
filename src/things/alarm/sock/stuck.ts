import { type Matrix4, Vector3 } from 'three/webgpu';
import { smooth } from '../../../core/curves.ts';
import { type Alarm, takenBy } from '../logic.ts';
import { seen } from '../spring.ts';
import { MOUTH } from './knots.ts';

/** So deep in the bell it is stuck, and so much of it comes out with every slip. */
const STUCK = { deep: 0.6, less: 0.24 };
/** It stays behind him a little, like a rope in the wind. */
const BENDS = 0.05;
/** He hugs it: its toe is behind his head, and it ends a little below his hands. */
const HUGS = { behind: 0.3, below: 0.2 };

const mouth = new Vector3();
const toe = new Vector3();
const pulled = new Vector3();

/**
 * Lays the sock while it is in the bell: from deep in there to its mouth, and from the mouth to the toe that dangles or
 * to the hands of the visitor. `hands` is where one sees them.
 */
export function layStuck(
  out: readonly Vector3[],
  alarm: Alarm,
  share: number,
  bell: Matrix4,
  hands: Vector3,
): void {
  const { slip, swing, sock } = alarm;
  const { angle, speed } = swing;
  const taken = smooth(takenBy(alarm, share));
  mouth.set(0, -MOUTH, 0).applyMatrix4(bell);
  toe.set(Math.sin(angle), -Math.cos(angle), 0).multiplyScalar(HUGS.below).add(hands);
  toe.z -= HUGS.behind;
  const last = sock.knots.length - 1;
  out.forEach((point, i) => {
    const [at, was] = [sock.knots[i - 1], sock.before[i - 1]];
    if (!at || !was) {
      const deep = STUCK.deep + STUCK.less * seen(slip, share);
      point.set(0, -deep, 0).applyMatrix4(bell);
      return;
    }
    point.copy(was).lerp(at, share);
    const part = (i - 1) / last;
    pulled.lerpVectors(mouth, toe, part).x -= speed * BENDS * Math.sin(part * Math.PI);
    point.lerp(pulled, taken);
  });
}
