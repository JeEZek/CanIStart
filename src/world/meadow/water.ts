import {
  mix,
  mx_noise_vec3,
  positionLocal,
  smoothstep,
  texture,
  transformNormalToView,
  vec2,
  vec3,
} from 'three/tsl';
import {
  CircleGeometry,
  type DataTexture,
  Mesh,
  MeshStandardNodeMaterial,
  type UniformNode,
} from 'three/webgpu';
import { BAY, FLOOR, HALF, LAKE, LAKE_REACH } from '../map.ts';
import { colourNode, type Wave } from '../wave.ts';

/** Where it is flat one sees the sand through the water. */
const SHALLOW = 0x7fae8c;
const DEEP = 0x128a96;
const DEPTH = { flat: 0.01, deep: 0.2 };
/** Two layers of ripples, large slow ones and small quick ones. The wind makes them long. */
const RIPPLES = [
  { size: vec2(0.35, 1.5), speed: 0.3, high: 0.05 },
  { size: vec2(1.7, 5.5), speed: 0.7, high: 0.07 },
];
/** The water comes and goes a little at the shore. */
const SHORE = { wide: 0.035, speed: 0.35, breath: 0.02, light: 0.4 };
const HIDDEN = FLOOR - 0.06;

/** The time of the game on the graphics card. */
type Seconds = UniformNode<'float', number>;

/** The land around it is higher, so a round pond is enough for a long lake. It mirrors the sky. */
export function createWater(soilMap: DataTexture, wave: Wave, seconds: Seconds): Mesh {
  const place = positionLocal.xz;
  const high = texture(soilMap, place.div(HALF * 2).add(0.5)).r;
  const slope = RIPPLES.map(({ size, speed, high: strong }) =>
    mx_noise_vec3(vec3(place.mul(size), seconds.mul(speed))).xy.mul(strong),
  ).reduce((one, other) => one.add(other));
  const breath = mx_noise_vec3(vec3(place.mul(0.8), seconds.mul(SHORE.speed))).z.mul(SHORE.breath);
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
  material.positionNode = vec3(
    positionLocal.x,
    mix(HIDDEN, positionLocal.y, wave.isThere),
    positionLocal.z,
  );
  const reach = LAKE_REACH + Math.hypot(BAY.x - LAKE.x, BAY.z - LAKE.z) / 2;
  const pond = new CircleGeometry(reach, 24).rotateX(-Math.PI / 2);
  pond.translate((LAKE.x + BAY.x) / 2, 0, (LAKE.z + BAY.z) / 2);
  const water = new Mesh(pond, material);
  water.receiveShadow = true;
  return water;
}
