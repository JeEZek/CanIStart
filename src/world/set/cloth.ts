import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import {
  float,
  mix,
  normalLocal,
  positionLocal,
  sign,
  smoothstep,
  step,
  texture,
  vec2,
} from 'three/tsl';
import { Mesh, MeshBasicNodeMaterial, type Node, PlaneGeometry } from 'three/webgpu';
import { FLOOR, HALF, WALL_TOP } from '../map.ts';
import { colourNode, PAINTED_GLOW, PAINTED_SUN } from './colours.ts';
import { CLEAR, paintCloth, SKYLINE } from './painting.ts';

type Value = Node<'float'>;

/** The painted sun hangs low on the back wall. */
const SUN = { x: 10.1, y: 3.4, radius: 1.25, glow: 1.7 };
const HIGH = WALL_TOP - FLOOR;
/**
 * One always looks along a side wall, and that presses everything together. So the picture is wider there,
 * and its mountains sink down to low hills. Clouds would be thin spikes there, so the sky is clear.
 * At the corner it still fits to the back wall.
 */
const SIDE = { wider: 3, lower: 1.7, sinksIn: 12, hillsTo: 3, skyFrom: 13 };

const sheet = () => new PlaneGeometry(HALF * 2, HIGH).translate(0, FLOOR + HIGH / 2, -HALF);

/** The picture on the back wall and on the sides. */
function pictureAt(along: Value, y: Value, isBack: Value) {
  const picture = paintCloth(HALF * 2, FLOOR, WALL_TOP);
  const paintAt = (at: Value, high: Value) =>
    texture(picture, vec2(at, high.sub(FLOOR).div(HIGH))).rgb;

  const fromCorner = positionLocal.z.add(HALF);
  const side = sign(positionLocal.x)
    .mul(fromCorner)
    .div(HALF * 2 * SIDE.wider);
  const sinks = smoothstep(0, SIDE.sinksIn, fromCorner)
    .mul(smoothstep(SIDE.hillsTo, SIDE.skyFrom, y).oneMinus())
    .mul(SIDE.lower);
  const high = y.add(sinks);
  const clear = paintAt(float(CLEAR / (HALF * 2)), high);
  const sides = mix(paintAt(side, high), clear, step(SKYLINE, high));
  return mix(sides, paintAt(along.div(HALF * 2).add(0.5), y), isBack);
}

/** The painted cloth on the graphics card. */
function createCloth(): MeshBasicNodeMaterial {
  const { x, y, z } = positionLocal;
  const isBack = step(0.5, normalLocal.z);
  const along = mix(z, x, isBack);

  const sky = pictureAt(along, y, isBack);
  const fromSun = vec2(x.sub(SUN.x), y.sub(SUN.y)).length();
  const disc = (radius: number) =>
    smoothstep(radius - 0.03, radius + 0.03, fromSun)
      .oneMinus()
      .mul(isBack);
  const glowing = mix(sky, colourNode(PAINTED_GLOW), disc(SUN.glow).mul(0.8));
  const material = new MeshBasicNodeMaterial();
  material.colorNode = mix(glowing, colourNode(PAINTED_SUN), disc(SUN.radius));
  return material;
}

interface Cloth {
  readonly back: Mesh;
  readonly sides: Mesh;
}

/** The painted sky on three sides, seen from inside. */
export function createSky(): Cloth {
  const material = createCloth();
  const quarter = Math.PI / 2;
  const sides = mergeGeometries([sheet().rotateY(quarter), sheet().rotateY(-quarter)]);
  return { back: new Mesh(sheet(), material), sides: new Mesh(sides, material) };
}
