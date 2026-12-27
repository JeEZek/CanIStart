import {
  BasicShadowFilter,
  context,
  diffuseColor,
  getShIrradianceAt,
  uniformArray,
  varying,
} from 'three/tsl';
import {
  MeshLambertNodeMaterial,
  type MeshLambertNodeMaterialParameters,
  type Node,
  SphericalHarmonics3,
  Vector3,
} from 'three/webgpu';
import { SKY_STRENGTH } from '../daylight.ts';
import { lightFrom } from '../evening.ts';

/** From so many directions the light of the sky is added up. */
const DIRECTIONS = 600;
const GOLDEN_ANGLE = Math.PI * (3 - Math.sqrt(5));

/** All the light of the evening sky, in nine numbers for each colour. */
function addUpSky(): SphericalHarmonics3 {
  const sky = new SphericalHarmonics3();
  const way = new Vector3();
  const light = new Vector3();
  const basis: number[] = [];
  for (let i = 0; i < DIRECTIONS; i++) {
    const y = 1 - (2 * i + 1) / DIRECTIONS;
    const flat = Math.sqrt(1 - y * y);
    way.set(Math.cos(i * GOLDEN_ANGLE) * flat, y, Math.sin(i * GOLDEN_ANGLE) * flat);
    SphericalHarmonics3.getBasisAt(way, basis);
    light.set(...lightFrom(way)).multiplyScalar((4 * SKY_STRENGTH) / DIRECTIONS);
    sky.coefficients.forEach((one, j) => {
      one.addScaledVector(light, basis[j] ?? 0);
    });
  }
  return sky;
}

const sky = uniformArray(addUpSky().coefficients, 'vec3');

/** Even the darkest matte thing throws a little light back, as if it were so bright. */
const SHEEN = 0.03;

interface Look {
  /** Without it the shape and its instances have their own colours. */
  readonly colour?: Node<'vec3'>;
  /** Where the surface looks to in the world. */
  readonly normal: Node<'vec3'>;
  /** How much of the sun is gone here because of a painted shadow. */
  readonly shade?: Node<'float'>;
}

/**
 * Earth, grass and stones do not shine. So the light of the sky is calculated only at the corners, and one
 * look at the shadow is enough. That is much cheaper than a material that could also be metal or glass.
 */
export function createMatte(
  { colour, normal, shade }: Look,
  parameters?: MeshLambertNodeMaterialParameters,
): MeshLambertNodeMaterial {
  const material = new MeshLambertNodeMaterial(parameters);
  const light = varying(getShIrradianceAt(normal, sky) as Node<'vec3'>);
  const own = colour ? colour.add(SHEEN) : diffuseColor.rgb;
  // Only the sun makes use of this colour.
  if (colour) material.colorNode = shade ? own.mul(shade.oneMinus()) : own;
  material.emissiveNode = own.mul(light);
  material.contextNode = context({ shadowFilter: BasicShadowFilter });
  return material;
}
