import {
  mix,
  positionLocal,
  smoothstep,
  texture,
  transformNormalToView,
  vec2,
  vec3,
} from 'three/tsl';
import { CircleGeometry, type DataTexture, Mesh, MeshStandardNodeMaterial } from 'three/webgpu';
import { colourNode } from '../../shared/colourNode.ts';
import { isRisen } from '../building/land.ts';
import { BAY, FLOOR, HALF, LAKE, LAKE_REACH } from '../map.ts';
import type { Seconds } from './blade.ts';
import { RIPPLES_IN_A_PICTURE } from './noise.ts';

/** Where it is flat one sees the sand through the water. */
const SHALLOW = 0x7fae8c;
const DEEP = 0x128a96;
const DEPTH = { flat: 0.01, deep: 0.2 };
/** Two layers of ripples move over each other, large slow ones and small quick ones. The wind makes them long. */
const RIPPLES = {
  large: { size: vec2(0.35, 1.5), way: vec2(0.05, 0.12), high: 0.05 },
  small: { size: vec2(1.7, 5.5), way: vec2(-0.16, 0.3), high: 0.07 },
};
/** The water comes and goes a little at the shore. */
const SHORE = { wide: 0.035, breath: 0.02, light: 0.4 };
const HIDDEN = FLOOR - 0.06;

/** The land around it is higher, so a round pond is enough for a long lake. It mirrors the sky. */
export function createWater(soilMap: DataTexture, noise: DataTexture, seconds: Seconds): Mesh {
  const place = positionLocal.xz;
  const high = texture(soilMap, place.div(HALF * 2).add(0.5)).r;
  const ripple = ({ size, way, high: strong }: typeof RIPPLES.large) =>
    texture(noise, place.mul(size).add(way.mul(seconds)).div(RIPPLES_IN_A_PICTURE))
      .ba.sub(0.5)
      .mul(strong * 2);
  const large = ripple(RIPPLES.large);
  const slope = large.add(ripple(RIPPLES.small));
  const breath = large.x.mul(SHORE.breath / RIPPLES.large.high);
  const depth = high.negate();
  const colour = mix(
    colourNode(SHALLOW),
    colourNode(DEEP),
    smoothstep(DEPTH.flat, DEPTH.deep, depth),
  );
  const isShore = smoothstep(0, SHORE.wide, depth.add(breath)).oneMinus();

  const material = new MeshStandardNodeMaterial({ roughness: 0.12 });
  material.normalNode = transformNormalToView(vec3(slope.x, 1, slope.y).normalize());
  material.colorNode = colour.add(isShore.mul(SHORE.light));
  const { x, y, z } = positionLocal;
  material.positionNode = vec3(x, mix(HIDDEN, y, isRisen(place)), z);
  const reach = LAKE_REACH + Math.hypot(BAY.x - LAKE.x, BAY.z - LAKE.z) / 2;
  const pond = new CircleGeometry(reach, 24).rotateX(-Math.PI / 2);
  pond.translate((LAKE.x + BAY.x) / 2, 0, (LAKE.z + BAY.z) / 2);
  const water = new Mesh(pond, material);
  water.receiveShadow = true;
  water.renderOrder = 1;
  return water;
}
