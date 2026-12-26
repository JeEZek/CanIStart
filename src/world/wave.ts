import { mix, positionLocal, smoothstep, uniform, vec2, vec3 } from 'three/tsl';
import { Color, MeshStandardNodeMaterial, type Node } from 'three/webgpu';
import { WHITE } from '../shared/colours.ts';
import { FRONT } from './growth.ts';
import { ROBOT } from './map.ts';

/** The same colour on the graphics card. */
export const colourNode = (colour: number): Node<'vec3'> => vec3(...new Color(colour).toArray());

export interface Wave {
  /** From 0, it is still white here, to 1. Works only for shapes that lie at their real place in the world. */
  readonly isThere: Node<'float'>;
  /** Shows the land up to this distance from the robot. */
  grow(grown: number): void;
}

/** The wave of the building on the graphics card. `landAt` says the same for everything else. */
export function createWave(): Wave {
  const grown = uniform(0);
  const away = positionLocal.xz.sub(vec2(ROBOT.x, ROBOT.z)).length();
  return {
    isThere: smoothstep(grown.sub(FRONT), grown, away).oneMinus(),
    grow(distance) {
      grown.value = distance;
    },
  };
}

/** Lies white and flat at the height `hidden` until the wave comes. Then it gets its own height and colour. */
export function growing(
  { isThere }: Wave,
  colour: Node<'vec3'>,
  hidden: number,
): MeshStandardNodeMaterial {
  const material = new MeshStandardNodeMaterial({ roughness: 0.95, flatShading: true });
  const { x, y, z } = positionLocal;
  material.positionNode = vec3(x, mix(hidden, y, isThere), z);
  material.colorNode = mix(colourNode(WHITE), colour, isThere);
  return material;
}
