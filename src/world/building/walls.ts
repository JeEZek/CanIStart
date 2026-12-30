import { mix, positionGeometry, smoothstep, step, vec2, vec3 } from 'three/tsl';
import type { Node } from 'three/webgpu';
import { FLOOR } from '../map.ts';
import { glowOfColour, isGrey, netAt } from './clay.ts';
import { clock, SPANS } from './clock.ts';

type Value = Node<'float'>;
type Way = Node<'vec3'>;

const BOARD = { colour: vec3(0.62, 0.68, 0.74), line: vec3(0.3, 0.34, 0.4), mesh: 4.8 };
/** The back wall gets more light than the other two. */
const LIGHT = { sides: 1.05, back: 1.3 };

/** A painted wall in the grey world: a flat board with a net on it. */
export function greyBoard(sky: Way, along: Value, isBack: Value): Way {
  const { colour, line, mesh } = BOARD;
  const isLine = netAt(vec2(along, positionGeometry.y.sub(FLOOR)).div(mesh));
  const light = mix(LIGHT.sides, LIGHT.back, isBack);
  const board = mix(colour.mul(light), line, isLine.mul(0.55));
  return mix(sky, board, isGrey).add(glowOfColour);
}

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
