import { Vector3 } from 'three/webgpu';
import type { Model } from '../../shared/model.ts';
import { POST } from './logic.ts';
import { allOf, type Moment } from './parts.ts';

/** In the file the loop hangs down straight, with a joint in each of its rings. */
const RINGS = 13;
const DOWN = new Vector3(0, -1, 0);
/** Half of the way from its upper end to its lower one. */
const HALF_HIGH = 0.42;
/** Not stretched it is a wide handle, and stretched it runs straight from his hands to the post. */
const SHAPE = { long: 0.7, most: 2.2, wide: 2, narrow: -1.6 };
/** Rubber that is stretched gets thin. */
const THINNEST = 0.55;
/** When a fold springs open, both halves of the loop swing like strings. */
const QUIVERS = { far: 0.14, haste: 34, calms: 6 };
/** When the house is whole, nobody needs it any more. */
const VANISHES_SECONDS = 0.2;

/** The orange loop of rubber at the edge. It goes from the post around the hands of the visitor and back. */
export function createLoop(model: Model) {
  const rings = allOf(model, 'loop', RINGS);
  const { shell } = model.parts(['shell']);
  const post = new Vector3();
  const way = new Vector3();
  const along = new Vector3();
  return {
    draw({ depth, since, end, jumped }: Moment) {
      const size = Math.max(0, 1 - since / VANISHES_SECONDS);
      // The post shakes and leans with the whole house.
      post.set(POST.x, POST.y, -depth).applyMatrix4(shell.matrix);
      way.subVectors(end, post);
      const long = way.length();
      const part = Math.min(1, Math.max(0, (long - SHAPE.long) / (SHAPE.most - SHAPE.long)));
      const wide = SHAPE.wide + (SHAPE.narrow - SHAPE.wide) * part;
      const thin = size * Math.max(THINNEST, Math.min(1, Math.sqrt(SHAPE.long / long)));
      const { far, haste, calms } = QUIVERS;
      const quivers = far * Math.exp(-calms * jumped) * Math.sin(haste * jumped) * part;
      rings.forEach((ring, i) => {
        // From 1 at its upper end to -1 at the lower one. In the middle are his hands.
        const up = 1 - (2 * i) / (RINGS - 1);
        const out = 1 - up * up;
        ring.position.copy(post).addScaledVector(way, out);
        ring.position.y += HALF_HIGH * up * (1 + (wide * out) / 4);
        ring.position.y += quivers * Math.sign(up) * 4 * out * (1 - out);
        along.copy(way).multiplyScalar(4 * up);
        along.y += HALF_HIGH * (wide - 2 - (wide * out * 3) / 2);
        ring.quaternion.setFromUnitVectors(DOWN, along.normalize());
        ring.scale.set(thin, size, thin);
      });
    },
  };
}
