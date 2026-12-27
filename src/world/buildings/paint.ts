import { attribute, mix, vec3, vertexColor } from 'three/tsl';
import {
  type BufferGeometry,
  Color,
  Float32BufferAttribute,
  MeshStandardNodeMaterial,
} from 'three/webgpu';
import { clearUp } from '../../shared/seeThrough.ts';

/** Every building may have its own colours for these parts. All other parts are the same everywhere. */
export interface Coat {
  readonly wall: number;
  readonly roof: number;
  readonly door: number;
}
/** What a part gets: the colour of the wall, of the roof, of the door, or light. Without a word it keeps its own colour. */
export type Paint = keyof Coat | 'light';

const PAINTS: Record<Paint, readonly number[]> = {
  wall: [1, 0, 0, 0],
  roof: [0, 1, 0, 0],
  door: [0, 0, 1, 0],
  light: [0, 0, 0, 1],
};
const PLAIN = [0, 0, 0, 0];
/** In the windows and in the lamp there is light already. */
const GLOW = 1;

/** Says for every part of a shape how it is painted. A part is a pair of its paint and the number of its corners. */
export function paint(
  shape: BufferGeometry,
  parts: readonly (readonly [Paint | undefined, number])[],
): BufferGeometry {
  const values = parts.flatMap(([name, corners]) =>
    Array.from({ length: corners }, () => (name ? PAINTS[name] : PLAIN)).flat(),
  );
  return shape.setAttribute('paint', new Float32BufferAttribute(values, 4));
}

function createMaterial(): MeshStandardNodeMaterial {
  const material = new MeshStandardNodeMaterial({ roughness: 0.85 });
  const which = attribute<'vec4'>('paint', 'vec4');
  const own = vertexColor().rgb;
  let colour = mix(vec3(1), attribute<'vec3'>('wall', 'vec3'), which.x);
  colour = mix(colour, attribute<'vec3'>('roof', 'vec3'), which.y);
  colour = mix(colour, attribute<'vec3'>('door', 'vec3'), which.z);
  material.colorNode = own.mul(colour);
  material.emissiveNode = own.mul(which.w).mul(GLOW);
  return material;
}

/** All painted buildings share it. */
export const painted = clearUp(createMaterial());

/** Gives every corner of a shape the same colour. */
export function coloured(shape: BufferGeometry, colour: number): BufferGeometry {
  const { r, g, b } = new Color(colour);
  const { count } = shape.getAttribute('position');
  const colours = Array.from({ length: count }, () => [r, g, b]).flat();
  return shape.setAttribute('color', new Float32BufferAttribute(colours, 3));
}
