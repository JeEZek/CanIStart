import {
  attribute,
  cos,
  dot,
  Fn,
  float,
  mix,
  normalViewGeometry,
  positionLocal,
  sin,
  texture,
  vec2,
  vec3,
  vec4,
} from 'three/tsl';
import {
  CustomBlending,
  DoubleSide,
  MeshStandardNodeMaterial,
  OneFactor,
  ZeroFactor,
} from 'three/webgpu';
import { colourNode } from '../wave.ts';
import { paintTwigs } from './picture.ts';

const BARK = 0x5a4230;
const CUT = 0.32;
/** The leaves of one tree are between these two versions of its colour. */
const REDDER = vec3(1.1, 0.86, 0.75);
const YELLOWER = vec3(0.92, 1.14, 1.1);
/** Even a straight tree gets a tiny bow, so that nothing is divided by zero. */
const STRAIGHT = 0.002;

/** Bends a tree over to the side: its trunk becomes a part of a circle, and the crown goes along. */
const bent = Fn(() => {
  const foot = attribute<'vec3'>('foot', 'vec3');
  const bow = attribute<'vec2'>('bow', 'vec2');
  const curve = bow.length().max(STRAIGHT).toVar();
  const way = bow
    .add(vec2(STRAIGHT / 2, 0))
    .normalize()
    .toVar();
  const from = positionLocal.sub(foot).toVar();
  const angle = from.y.mul(curve).toVar();
  const along = dot(from.xz, way).toVar();
  const moved = cos(angle)
    .oneMinus()
    .div(curve)
    .add(along.mul(cos(angle)))
    .sub(along);
  const high = sin(angle)
    .div(curve)
    .sub(along.mul(sin(angle)));
  const flat = from.xz.add(way.mul(moved));
  return foot.add(vec3(flat.x, high, flat.y));
});

/** One material for all trees. Every tree brings its own colour, its foot and its bow. */
export function createTreeMaterial(): MeshStandardNodeMaterial {
  const material = new MeshStandardNodeMaterial({ roughness: 0.8, side: DoubleSide });
  const twig = texture(paintTwigs());
  const look = attribute<'vec2'>('look', 'vec2');
  const isWood = look.y;
  const tint = attribute<'vec3'>('tint', 'vec3');
  const leaf = tint.mul(mix(REDDER, YELLOWER, twig.b)).mul(twig.r.mul(1.7));
  const colour = mix(leaf, colourNode(BARK), isWood).mul(look.x);
  material.colorNode = vec4(colour, mix(twig.g, float(1), isWood));
  material.aoNode = look.x.clamp(0, 1);
  material.alphaTest = CUT;
  material.alphaToCoverage = true;
  // Half covered edges must not make the picture itself transparent, the white page would shine through.
  material.blending = CustomBlending;
  material.blendSrc = OneFactor;
  material.blendDst = ZeroFactor;
  material.blendSrcAlpha = ZeroFactor;
  material.blendDstAlpha = OneFactor;
  // Both sides of a card belong to the same round crown.
  material.normalNode = normalViewGeometry;
  material.positionNode = bent();
  return material;
}
