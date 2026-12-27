import { Vector3 } from 'three/webgpu';
import type { Model } from '../../shared/model.ts';
import { type Chain, ROPE } from './chain.ts';
import { TIE } from './places.ts';

const DOWN = new Vector3(0, -1, 0);
/** From the zero point of the handle down to the knob where he holds it. */
const HOLDS = 0.43;

/** The rope hangs on one bone for every knot. Between them it bends softly, and whoever pulls makes it longer and thinner. */
export function createRope(model: Model) {
  const parts = model.parts([
    'bell',
    'rope0',
    'rope1',
    'rope2',
    'rope3',
    'rope4',
    'rope5',
    'handle',
  ]);
  const { bell, rope0, rope1, rope2, rope3, rope4, rope5, handle } = parts;
  const bones = [rope0, rope1, rope2, rope3, rope4, rope5];
  const hands = new Vector3();
  const way = new Vector3();
  return {
    draw({ knots, before, part }: Chain, share: number) {
      [...bones, null].forEach((bone, i) => {
        const [from, to] = [before[i], knots[i]];
        if (from && to) (bone?.position ?? hands).lerpVectors(from, to, share);
      });
      // The bell is already where it is in this picture.
      rope0.position.set(TIE.x, TIE.y, TIE.z).applyQuaternion(bell.quaternion).add(bell.position);
      way.subVectors(hands, rope5.position).normalize();
      rope5.position.copy(hands).addScaledVector(way, -ROPE.handle);
      handle.position.copy(hands).addScaledVector(way, -HOLDS);
      handle.quaternion.setFromUnitVectors(DOWN, way);

      const long = part / ROPE.part;
      const thin = 1 / Math.sqrt(long);
      bones.forEach((bone, i) => {
        const [above, below] = [bones[i - 1] ?? bone, bones[i + 1] ?? handle];
        way.subVectors(below.position, above.position).normalize();
        bone.quaternion.setFromUnitVectors(DOWN, way);
        bone.scale.set(thin, long, thin);
      });
    },
  };
}
