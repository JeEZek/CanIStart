import {
  attribute,
  clamp,
  cos,
  mix,
  mx_noise_float,
  sin,
  smoothstep,
  uv,
  varying,
  vec2,
  vec3,
} from 'three/tsl';
import { DoubleSide, MeshBasicNodeMaterial } from 'three/webgpu';
import { angle, EVENING, lit, way } from './rings.ts';

/** Waves that run away over the water, and torn walls of water around something that falls in. */
export function createFoamLook(): MeshBasicNodeMaterial {
  /** Where it is, how far its middle line is from there, and how high it is. */
  const spot = attribute<'vec4'>('spot', 'vec4');
  /** How wide it is, how much one sees of it, whether it is a wall, and a number that makes it different from all others. */
  const look = attribute<'vec4'>('look', 'vec4');
  const [wide, solid, isWall, seed] = [look.x, look.y, look.z, look.w];
  const out = uv().y;
  const across = out.mul(2).sub(1);
  const crest = cos(across.mul(Math.PI / 2)).pow(2);
  const uneven = sin(angle.mul(9).add(seed))
    .mul(0.1)
    .add(sin(angle.mul(23).sub(seed)).mul(0.07));
  const fingers = sin(angle.mul(5).add(seed))
    .mul(0.16)
    .add(sin(angle.mul(9).add(seed.mul(2.4))).mul(0.12))
    .add(sin(angle.mul(17).add(seed.mul(5))).mul(0.08))
    .add(0.62);

  // The front of a wave is steeper than its back, and the upper edge of a wall is torn.
  const waveFar = spot.z.add(across.add(crest.mul(0.25)).mul(wide)).max(0.01);
  const far = mix(waveFar, spot.z.add(wide.mul(out).mul(out)), isWall);
  const wallHigh = out.mul(mix(0.8, fingers, out));
  const high = spot.w.mul(mix(crest.mul(uneven.add(0.86)), wallHigh, isWall));

  const material = new MeshBasicNodeMaterial({ transparent: true, side: DoubleSide });
  material.depthWrite = false;
  // Foam before foam looks the same in every order, so its back and its front need only one draw call.
  material.forceSinglePass = true;
  material.positionNode = vec3(
    spot.x.add(way.x.mul(far)),
    high.add(0.012),
    spot.y.add(way.y.mul(far)),
  );

  const seen = varying(vec3(crest, solid, isWall));
  const place = varying(vec2(angle.mul(3.4), far.mul(2.2).add(seed)));
  const torn = mx_noise_float(place.mul(1.7)).mul(0.5).add(0.5);
  const white = clamp(smoothstep(0.7, 1, seen.x).mul(torn.mul(1.1).add(0.25)).add(seen.x.mul(0.1)));
  const foam = mix(EVENING.deep, vec3(1), mix(white, out.mul(0.5).add(0.55), seen.z));
  material.colorNode = foam.mul(mix(EVENING.shady, EVENING.sunny, lit));
  const waveSolid = seen.x.mul(0.42).add(white.mul(0.55));
  const wallSolid = out.oneMinus().pow(1.1).mul(0.85).mul(torn.mul(0.6).add(0.6));
  material.opacityNode = clamp(mix(waveSolid, wallSolid, seen.z).mul(seen.y));
  return material;
}
