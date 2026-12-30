import {
  attribute,
  cameraProjectionMatrix,
  modelViewMatrix,
  positionGeometry,
  texture,
  uniform,
  uv,
  vec2,
  vec3,
  vec4,
} from 'three/tsl';
import {
  DataTexture,
  InstancedBufferAttribute,
  InstancedBufferGeometry,
  LinearFilter,
  Mesh,
  MeshBasicNodeMaterial,
  PlaneGeometry,
} from 'three/webgpu';
import { STEP_SECONDS } from '../../core/steps.ts';
import { dustDice as dice } from './dice.ts';
import { walkAround } from './outline.ts';
import { beside, FRONT, TURN } from './places.ts';
import { SLAM, SLOPE } from './wayDown.ts';

const COUNT = 110;
const COLOUR = [0.93, 0.68, 0.42] as const;
/** So many seconds a puff lives, so far it rolls away from the edge of the board, so high it rises, and so large it gets. */
const LIVES = { least: 0.45, more: 0.7 };
const ROLLS = { least: 0.8, more: 2.4 };
const RISES = { least: 0.02, more: 0.12 };
const SIZE = { least: 0.2, more: 0.3, grows: 1.2 };
const STRONG = 0.42;
/** It lies so far over what is behind it, or the ground and the board would cut it off. */
const LIFTED = 0.45;
/** Four different puffs in one picture, each so many pixels wide. */
const PIXELS = 64;

/** Soft bumps between -1 and 1. */
const bumps = (x: number, y: number, seed: number): number =>
  (Math.sin(x * 3.1 + seed * 5) * Math.cos(y * 2.7 + seed * 3) +
    0.6 * Math.sin(x * 6.3 - y * 4.1 + seed) +
    0.4 * Math.cos(y * 9.7 + x * 5.2 + seed * 7)) /
  2;

/** Red is how light a puff is, the evening sun comes from the left. Green is how thick it is. */
function paintPuffs(): DataTexture {
  const side = PIXELS * 2;
  const pixels = new Uint8Array(side * side * 4);
  for (let i = 0; i < side * side; i++) {
    const [column, row] = [i % side, Math.floor(i / side)];
    const x = ((column % PIXELS) + 0.5) / (PIXELS / 2) - 1;
    const y = ((row % PIXELS) + 0.5) / (PIXELS / 2) - 1;
    const bump = bumps(x, y, Math.floor(column / PIXELS) + 2 * Math.floor(row / PIXELS));
    const thick = Math.min(1, Math.max(0, (0.92 - Math.hypot(x, y) + bump * 0.22) * 1.7));
    const light = Math.min(1, Math.max(0, 0.72 - x * 0.25 + y * 0.22 + bump * 0.2));
    pixels.set([light * 255, thick * thick * (3 - 2 * thick) * 255, 0, 255], i * 4);
  }
  const picture = new DataTexture(pixels, side, side);
  picture.minFilter = picture.magFilter = LinearFilter;
  picture.needsUpdate = true;
  return picture;
}

/** One square for every puff: where it starts at the edge of the board and which way it goes, and its luck. */
function placePuffs(): InstancedBufferGeometry {
  const from = new InstancedBufferAttribute(new Float32Array(COUNT * 4), 4);
  const luck = new InstancedBufferAttribute(new Float32Array(COUNT * 4), 4);
  walkAround(COUNT, dice).forEach(({ across, up, outX, outY }, i) => {
    from.setXYZW(i, across, up * Math.cos(SLOPE), outX, outY);
    luck.setXYZW(i, dice(i * 3 + 1), dice(i * 5 + 2), dice(i * 7 + 3), dice(i * 11 + 4));
  });
  const quad = new PlaneGeometry(2, 2);
  const shape = new InstancedBufferGeometry()
    .setAttribute('position', quad.getAttribute('position'))
    .setAttribute('uv', quad.getAttribute('uv'))
    .setAttribute('starts', from)
    .setAttribute('luck', luck)
    .setIndex(quad.getIndex());
  shape.instanceCount = COUNT;
  return shape;
}

/** The cloud of dust when the board hits the ground. The graphics card moves it, so it only costs something while one sees it. */
export function createDust() {
  const seconds = uniform(0);
  const starts = attribute<'vec4'>('starts', 'vec4');
  const luck = attribute<'vec4'>('luck', 'vec4');
  const age = seconds.div(luck.x.mul(LIVES.more).add(LIVES.least)).min(1);
  const goes = age.oneMinus().pow(3).oneMinus();
  const rolls = luck.y.mul(ROLLS.more).add(ROLLS.least).mul(goes);
  const size = luck.w.mul(SIZE.more).add(SIZE.least).mul(goes.mul(SIZE.grows).add(0.5));
  const rises = luck.z.mul(RISES.more).add(RISES.least).mul(goes).add(size.mul(0.45));
  const middle = vec3(starts.x.add(starts.z.mul(rolls)), rises, starts.y.add(starts.w.mul(rolls)));
  const seen = modelViewMatrix.mul(vec4(middle, 1));
  const material = new MeshBasicNodeMaterial({ transparent: true, depthWrite: false });
  const corner = seen.xy.add(positionGeometry.xy.mul(size));
  const at = cameraProjectionMatrix.mul(vec4(corner, seen.z, 1));
  const nearer = cameraProjectionMatrix.mul(vec4(corner, seen.z.add(LIFTED), 1));
  material.vertexNode = vec4(at.xy, nearer.z.div(nearer.w).mul(at.w), at.w);
  const which = vec2(luck.x.mul(2).floor(), luck.y.mul(2).floor()).mul(0.5);
  const puff = texture(paintPuffs(), uv().mul(0.5).add(which.toVarying()));
  const strong = age.mul(12).min(1).mul(age.oneMinus().pow(1.4)).mul(STRONG).toVarying();
  material.colorNode = vec3(...COLOUR).mul(puff.r.mul(0.75).add(0.45));
  material.opacityNode = puff.g.mul(strong);
  const view = new Mesh(placePuffs(), material);
  const { x, z } = beside(0, FRONT);
  view.position.set(x, 0, z);
  view.rotation.y = TURN;
  view.frustumCulled = false;
  view.renderOrder = 5;
  view.visible = false;
  return {
    view,
    /** `fallen`: for how many steps the board has been falling. */
    draw(fallen: number) {
      seconds.value = (fallen - SLAM) * STEP_SECONDS;
      view.visible = seconds.value > 0 && seconds.value < LIVES.least + LIVES.more;
    },
  };
}
