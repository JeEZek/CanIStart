import { clamp, cos, PI2, sin, uv, varying, vec2, vec3 } from 'three/tsl';
import {
  DynamicDrawUsage,
  InstancedBufferAttribute,
  InstancedBufferGeometry,
  Mesh,
  type MeshBasicNodeMaterial,
  PlaneGeometry,
} from 'three/webgpu';

/** The colours of the evening on white water: what the sun reaches, what lies in the shade, and the lake that shines through. */
export const EVENING = {
  sunny: vec3(1, 0.93, 0.8),
  shady: vec3(0.62, 0.74, 0.8),
  deep: vec3(0.2, 0.56, 0.58),
};
/** Seen from above, and only the direction. */
const TO_SUN = vec2(-0.89, 0.45);

/** Where a point of a ring is: around it, and from there away from the middle. */
export const angle = uv().x.mul(PI2);
export const way = vec2(sin(angle), cos(angle));
/** How much of it lies in the sun. */
export const lit = varying(clamp(way.dot(TO_SUN).mul(0.5).add(0.55)));

interface Rings {
  readonly view: Mesh;
  /** Four numbers each for every ring. Its shader finds them by the same names. */
  readonly spot: InstancedBufferAttribute;
  readonly look: InstancedBufferAttribute;
  /** Before every picture: nothing is there. */
  clear(): void;
  /** Adds a ring and says its number. If there is no room, it is the last one again. */
  add(): number;
}

/** Rings of water in one mesh, so many at most. Each of them is a strip with so many parts around and across. */
export function createRings(
  material: MeshBasicNodeMaterial,
  most: number,
  around: number,
  across: number,
): Rings {
  const strip = new PlaneGeometry(1, 1, around, across);
  const shape = new InstancedBufferGeometry().setIndex(strip.index);
  for (const name of ['position', 'uv']) shape.setAttribute(name, strip.getAttribute(name));
  const createRow = () =>
    new InstancedBufferAttribute(new Float32Array(most * 4), 4).setUsage(DynamicDrawUsage);
  const [spot, look] = [createRow(), createRow()];
  shape.setAttribute('spot', spot).setAttribute('look', look);
  const view = new Mesh(shape, material);
  return {
    view,
    spot,
    look,
    clear() {
      shape.instanceCount = 0;
      view.visible = false;
    },
    add() {
      shape.instanceCount = Math.min(shape.instanceCount + 1, most);
      spot.needsUpdate = look.needsUpdate = view.visible = true;
      return shape.instanceCount - 1;
    },
  };
}
