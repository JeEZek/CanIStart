import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import {
  abs,
  cameraPosition,
  exp,
  float,
  fract,
  mix,
  normalLocal,
  positionLocal,
  sign,
  sin,
  smoothstep,
  step,
  texture,
  uniform,
  vec2,
  vec3,
} from 'three/tsl';
import {
  Mesh,
  MeshBasicNodeMaterial,
  type Node,
  PlaneGeometry,
  type Texture,
  Vector3,
} from 'three/webgpu';
import { STANDS } from '../camera.ts';
import { FLOOR, HALF, WALL_TOP } from '../map.ts';
import { PAINTED_GLOW, PAINTED_SUN, PAPER_LIGHT, RAW_CLOTH, THREAD } from './colours.ts';
import { CLEAR, paintedAt, SKY_LIGHT, SKYLINE, within } from './painting.ts';

type Value = Node<'float'>;

/** The painted sun hangs low on the back wall. */
export const SUN = { x: 10.1, y: 3.4, radius: 1.25, glow: 1.7 };
const HIGH = WALL_TOP - FLOOR;
/** The colour runs up the wall with an edge that is not quite straight. */
const BRUSH = 1.4;
const TREMBLE = { deep: 0.3, far: 0.012, shade: 0.16, near: 0.55, calms: 2.4, waves: 3, quick: 15 };
/**
 * One always looks along a side wall, and that presses everything together. So the picture is wider there,
 * and its mountains sink down to low hills. Clouds would be thin spikes there, so the sky is clear.
 * At the corner it still fits to the back wall.
 */
const SIDE = { wider: 3, lower: 1.7, sinksIn: 12, hillsTo: 3, skyFrom: 13 };
/** So far from the cloth the camera is when he touches it. */
const TOUCHES = STANDS.behind;
/**
 * From far away it must be a real sky, and only from near it is cloth. Up to `from` one sees everything,
 * beyond `to` nothing of it, measured from the camera.
 */
const FOLDS = { below: 0.24, above: 0.09, from: TOUCHES + 2, to: TOUCHES + 50 };
/** Only from very near one sees the threads. */
const WEAVE = { every: 0.045, strong: 0.035, from: TOUCHES - 1, to: TOUCHES + 7 };
const RAW = { from: TOUCHES + 5, to: TOUCHES + 17 };
/** The sheets are sewn together by hand: big slanting stitches, and the cloth is darker beside them. */
const SEAM = {
  every: 16,
  line: 0.02,
  stitch: 0.13,
  slant: 0.9,
  thick: 0.03,
  apart: 0.27,
  wide: 0.45,
  from: TOUCHES + 2,
  to: TOUCHES + 18,
};

const sheet = () => new PlaneGeometry(HALF * 2, HIGH, 72, 14).translate(0, FLOOR + HIGH / 2, -HALF);

/** 1 near the camera and 0 far away from it. */
const nearby = ({ from, to }: { readonly from: number; readonly to: number }) =>
  smoothstep(from, to, positionLocal.distance(cameraPosition)).oneMinus();
/** How far it is to the nearest line, when there is one on every `piece`. Below 0 on one side of it. */
const toLine = (at: Value, piece: number) => fract(at.div(piece).add(0.5)).sub(0.5).mul(piece);

/** Light and dark stripes from top to bottom, around 0. A seam pulls the cloth in. */
function foldsAt(along: Value): Value {
  const wide = sin(along.mul(1.15).add(sin(along.mul(0.31)).mul(2.4)));
  const small = sin(along.mul(2.9).add(sin(along.mul(0.73)).mul(1.9)));
  const pulled = exp(abs(toLine(along, SEAM.every)).div(-SEAM.wide));
  return wide.mul(0.65).add(small.mul(0.35)).sub(pulled);
}

/** The thin line between two sheets and the stitches over it. */
function seamAt(along: Value, y: Value): Value {
  // Which side of the seam it is decides whether a stitch lies higher or lower here.
  const beside = toLine(along, SEAM.every);
  const aside = abs(beside);
  const row = abs(toLine(y.add(beside.mul(SEAM.slant)), SEAM.apart));
  const stitch = within(aside, SEAM.stitch).mul(within(row, SEAM.thick));
  return within(aside, SEAM.line).max(stitch);
}

/** The picture on the back wall and on the sides. `wave` moves it a little. */
function pictureAt(painting: Texture, along: Value, y: Value, isBack: Value, wave: Value) {
  const paintAt = (at: Value, high: Value) =>
    texture(painting, vec2(at, high.sub(FLOOR).div(HIGH)).add(wave.mul(TREMBLE.far))).rgb.mul(
      SKY_LIGHT,
    );

  const fromCorner = positionLocal.z.add(HALF);
  const side = sign(positionLocal.x)
    .mul(fromCorner)
    .div(HALF * 2 * SIDE.wider);
  const isAway = smoothstep(0, SIDE.sinksIn, fromCorner);
  const sinks = isAway.mul(smoothstep(SIDE.hillsTo, SIDE.skyFrom, y).oneMinus()).mul(SIDE.lower);
  const high = y.add(sinks);
  const clear = paintAt(float(CLEAR / (HALF * 2)), high);
  const sides = mix(paintAt(side, high), clear, smoothstep(SKYLINE, SKYLINE + 2, high).mul(isAway));
  return mix(sides, paintAt(along.div(HALF * 2).add(0.5), y), isBack);
}

/** Everything about the cloth that changes, on the graphics card. */
function createCloth(painting: Texture) {
  const painted = uniform(0);
  const touched = uniform(new Vector3());
  const seconds = uniform(60);
  const { x, y, z } = positionLocal;
  const isBack = step(0.5, normalLocal.z);
  const along = mix(z, x, isBack);

  const near = positionLocal.distance(touched);
  const calmer = exp(near.mul(-TREMBLE.near)).mul(exp(seconds.mul(-TREMBLE.calms)));
  const wave = sin(near.mul(TREMBLE.waves).sub(seconds.mul(TREMBLE.quick))).mul(calmer);

  const sky = pictureAt(painting, along, y, isBack, wave);
  const fromSun = vec2(x.sub(SUN.x), y.sub(SUN.y)).length().add(wave);
  const disc = (radius: number) =>
    smoothstep(radius - 0.03, radius + 0.03, fromSun)
      .oneMinus()
      .mul(isBack);
  const glowing = mix(sky, vec3(...PAINTED_GLOW), disc(SUN.glow).mul(0.8));
  const picture = mix(glowing, vec3(...PAINTED_SUN), disc(SUN.radius));

  const strength = mix(FOLDS.below, FOLDS.above, smoothstep(0, WALL_TOP, y));
  const folds = foldsAt(along).mul(strength).mul(nearby(FOLDS));
  const threadsAt = (at: Value) => sin(at.mul((Math.PI * 2) / WEAVE.every));
  const weave = threadsAt(along).add(threadsAt(y)).mul(WEAVE.strong).mul(nearby(WEAVE));
  const raw = paintedAt(along, y).oneMinus().mul(nearby(RAW));
  const cloth = mix(picture, vec3(...RAW_CLOTH), raw);
  const sewn = mix(cloth, vec3(...THREAD), seamAt(along, y).mul(nearby(SEAM)));

  const brush = sin(x.add(z).mul(1.3))
    .add(sin(x.sub(z).mul(0.37)))
    .mul(0.5);
  const isPainted = smoothstep(painted.sub(BRUSH), painted, y.add(brush)).oneMinus();
  // The haze is already painted.
  const material = new MeshBasicNodeMaterial({ fog: false });
  material.positionNode = positionLocal.add(normalLocal.mul(wave).mul(TREMBLE.deep));
  material.colorNode = mix(
    vec3(...PAPER_LIGHT),
    sewn.mul(float(1).add(wave.mul(TREMBLE.shade)).add(folds).add(weave)),
    isPainted,
  );
  return { material, painted, touched, seconds };
}

interface Cloth {
  readonly view: Mesh;
  /** The back wall can stand between the camera and somebody outside. */
  hideBack(isHidden: boolean): void;
  /** From 0, white, to 1: the sky is painted from below to above. */
  paint(part: number): void;
  /** So many seconds ago somebody ran into it at this place. */
  tremble(at: Vector3, seconds: number): void;
}

/** The painted sky on three sides, seen from inside. */
export function createSky(painting: Texture): Cloth {
  const { material, painted, touched, seconds } = createCloth(painting);
  const walls = [0, Math.PI / 2, -Math.PI / 2].map((turn) => sheet().rotateY(turn));
  const shape = mergeGeometries(walls);
  const sidesFrom = (shape.index?.count ?? 0) / walls.length;
  return {
    view: new Mesh(shape, material),
    hideBack(isHidden) {
      shape.setDrawRange(isHidden ? sidesFrom : 0, Number.POSITIVE_INFINITY);
    },
    paint(part) {
      painted.value = FLOOR - BRUSH + part * (HIGH + BRUSH * 3);
    },
    tremble(at, since) {
      touched.value.copy(at);
      seconds.value = since;
    },
  };
}
