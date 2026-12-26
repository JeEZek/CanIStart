import {
  attribute,
  cameraViewMatrix,
  mix,
  positionGeometry,
  positionLocal,
  positionWorld,
  step,
  texture,
  vec3,
  vec4,
} from 'three/tsl';
import {
  CustomBlending,
  DoubleSide,
  MeshBasicNodeMaterial,
  MeshLambertNodeMaterial,
  type Node,
  OneFactor,
  ZeroFactor,
} from 'three/webgpu';
import { lightOnCards, paint, partOfSky, TO_SUN } from './light.ts';
import { paintTwigs } from './picture.ts';

const CUT = 0.32;
/** The leaves of one tree are between these two versions of its colour. */
const REDDER = vec3(1.1, 0.86, 0.75);
const YELLOWER = vec3(0.92, 1.14, 1.1);
export const MIDDLE_LEAF = vec3(1.01, 1, 0.925);
const BRIGHT = 1.7;
/** Every tree has its own shades already. So it looks for shadows a little nearer to the sun, where only others throw them. */
const BEFORE_ITSELF = 1.7;

/**
 * A material for trees in the sun: `lit` is its colour where the sun comes, `dim` what it has from the sky.
 * On `surface` fall the shadows of the others.
 */
export function createSunny(
  lit: Node<'vec3'>,
  dim: Node<'vec3'>,
  covers: Node<'float'>,
  surface: Node<'vec3'>,
): MeshLambertNodeMaterial {
  const material = new MeshLambertNodeMaterial({ side: DoubleSide });
  material.colorNode = vec4(lit, covers);
  material.emissiveNode = dim;
  // How much of the sun comes to which side is already in the colour.
  material.normalNode = cameraViewMatrix.transformDirection(TO_SUN);
  material.receivedShadowPositionNode = surface.add(TO_SUN.mul(BEFORE_ITSELF));
  material.alphaToCoverage = true;
  // Half covered edges must not make the picture itself transparent, the white page would shine through.
  material.blending = CustomBlending;
  material.blendSrc = OneFactor;
  material.blendDst = ZeroFactor;
  material.blendSrcAlpha = ZeroFactor;
  material.blendDstAlpha = OneFactor;
  return material;
}

interface CardMaterials {
  /** Every tree brings its own colour and its bow. */
  readonly near: MeshLambertNodeMaterial;
  /** For the pictures of the trees. Red: how bright it is in the sun, green: in the light of the sky, blue: is it wood. */
  readonly picture: MeshBasicNodeMaterial;
}

/** The materials for trees that are built of cards. */
export function createCardMaterials(): CardMaterials {
  const twig = texture(paintTwigs());
  const look = attribute<'vec2'>('look', 'vec2');
  const isWood = step(0.75, look.y);
  const covers = twig.g.max(step(0.25, look.y));
  const shade = mix(twig.r.mul(BRIGHT), 1, isWood).mul(look.x);
  const { sun, sky } = lightOnCards();

  const leaf = attribute<'vec3'>('tint', 'vec3').mul(mix(REDDER, YELLOWER, twig.b));
  const colour = paint(leaf, isWood).mul(shade);
  const near = createSunny(colour.mul(sun), colour.mul(sky), covers, positionWorld);
  near.alphaTest = CUT;
  // The wind moves the top most of all.
  const high = positionGeometry.y;
  const bow = attribute<'vec2'>('bow', 'vec2').mul(high.mul(high).div(2));
  near.positionNode = positionLocal.add(vec3(bow.x, 0, bow.y));

  const picture = new MeshBasicNodeMaterial({ side: DoubleSide, alphaTest: CUT });
  picture.colorNode = vec4(
    vec3(shade.mul(sun), shade.mul(partOfSky(sky)), isWood).mul(vec3(DARKER, DARKER, 1)),
    covers,
  );
  return { near, picture };
}

/** The pictures keep numbers up to 1 only, but the tips of the needles are brighter. */
export const DARKER = 0.5;
