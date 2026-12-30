import { mix, smoothstep, step, vec3 } from 'three/tsl';
import type { Node } from 'three/webgpu';
import { FLOOR } from '../map.ts';
import { clock, SPANS } from './clock.ts';

type Value = Node<'float'>;
type Way = Node<'vec3'>;

/** The arrow pulls the walls up out of their lines: first the left one, then the back, then the right one. */
export function pulledUp({ x, y, z }: Way, isBack: Value): Way {
  const [from, to] = SPANS.sky;
  const turn = mix(step(0, x).mul(2), 1, isBack);
  const later = clock
    .sub(from)
    .div((to - from) / 3)
    .sub(turn);
  return vec3(x, mix(FLOOR, y, smoothstep(0, 1, later)), z);
}
