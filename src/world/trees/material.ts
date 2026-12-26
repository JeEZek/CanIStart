import {
  attribute,
  cameraViewMatrix,
  mix,
  positionGeometry,
  positionLocal,
  positionWorld,
  texture,
  vec3,
  vec4,
} from 'three/tsl';
import {
  CustomBlending,
  DoubleSide,
  MeshLambertNodeMaterial,
  type Node,
  OneFactor,
  ZeroFactor,
} from 'three/webgpu';
import { lightOnCards, paint, TO_SUN } from './light.ts';
import { paintTwigs } from './picture.ts';

const CUT = 0.32;
/** The leaves of one tree are between these two versions of its colour. */
const REDDER = vec3(1.1, 0.86, 0.75);
const YELLOWER = vec3(0.92, 1.14, 1.1);
const BRIGHT = 1.7;
/** Every tree has its own shades already. So it looks for shadows a little nearer to the sun, where only others throw them. */
const BEFORE_ITSELF = 1.7;

/** A material for trees in the sun: `lit` is its colour where the sun comes, `dim` what it has from the sky. */
function createSunny(
  lit: Node<'vec3'>,
  dim: Node<'vec3'>,
  covers: Node<'float'>,
): MeshLambertNodeMaterial {
  const material = new MeshLambertNodeMaterial({ side: DoubleSide });
  material.colorNode = vec4(lit, covers);
  material.emissiveNode = dim;
  // How much of the sun comes to which side is already in the colour.
  material.normalNode = cameraViewMatrix.transformDirection(TO_SUN);
  material.receivedShadowPositionNode = positionWorld.add(TO_SUN.mul(BEFORE_ITSELF));
  material.alphaToCoverage = true;
  // Half covered edges must not make the picture itself transparent, the white page would shine through.
  material.blending = CustomBlending;
  material.blendSrc = OneFactor;
  material.blendDst = ZeroFactor;
  material.blendSrcAlpha = ZeroFactor;
  material.blendDstAlpha = OneFactor;
  return material;
}

/** One material for all trees. Every tree brings its own colour and its bow. */
export function createTreeMaterial(): MeshLambertNodeMaterial {
  const twig = texture(paintTwigs());
  const look = attribute<'vec2'>('look', 'vec2');
  const isWood = look.y;
  const covers = mix(twig.g, 1, isWood);
  const shade = mix(twig.r.mul(BRIGHT), 1, isWood).mul(look.x);
  const { sun, sky } = lightOnCards();

  const leaf = attribute<'vec3'>('tint', 'vec3').mul(mix(REDDER, YELLOWER, twig.b));
  const colour = paint(leaf, isWood).mul(shade);
  const material = createSunny(colour.mul(sun), colour.mul(sky), covers);
  material.alphaTest = CUT;
  // The wind moves the top most of all.
  const high = positionGeometry.y;
  const bow = attribute<'vec2'>('bow', 'vec2').mul(high.mul(high).div(2));
  material.positionNode = positionLocal.add(vec3(bow.x, 0, bow.y));
  return material;
}
