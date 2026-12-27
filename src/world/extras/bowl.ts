import {
  attribute,
  float,
  mix,
  normalView,
  positionViewDirection,
  step as reaches,
} from 'three/tsl';
import { Mesh, MeshStandardNodeMaterial, type Object3D } from 'three/webgpu';

/** In the file what is smoother than `from` is glass or water. `parts` times this number says how much one sees of it. */
const CLEAR = { from: 0.1, parts: 10, roughness: 0.06 };
/** Glass that one sees from the side is thicker, so its edge is brighter. */
const EDGE = { bright: 0.75, narrow: 2.6 };

function createGlaze(): MeshStandardNodeMaterial {
  const glaze = new MeshStandardNodeMaterial({ transparent: true });
  const colour = attribute<'vec4'>('color', 'vec4');
  const isClear = reaches(colour.a, CLEAR.from);
  const aside = normalView.dot(positionViewDirection).abs().oneMinus().pow(EDGE.narrow);
  glaze.colorNode = colour.rgb.mul(colour.rgb);
  glaze.roughnessNode = mix(colour.a, float(CLEAR.roughness), isClear);
  glaze.opacityNode = mix(float(1), colour.a.mul(CLEAR.parts).add(aside.mul(EDGE.bright)), isClear);
  return glaze;
}

/**
 * Makes glass out of the smooth parts of a model. The glass is the last part of the file, so everything in the bowl is
 * drawn before it and shines through. That way the bowl and what lives in it cost one draw call together.
 */
export function glaze(view: Object3D): void {
  const material = createGlaze();
  view.traverse((part) => {
    if (!(part instanceof Mesh)) return;
    part.material = material;
    part.castShadow = false;
  });
}
