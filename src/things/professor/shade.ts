import { positionGeometry, smoothstep, texture, uniform, vec2 } from 'three/tsl';
import {
  DataTexture,
  LinearFilter,
  Mesh,
  MeshBasicNodeMaterial,
  PlaneGeometry,
  RedFormat,
} from 'three/webgpu';
import { smooth } from '../../core/curves.ts';
import type { Cardboard } from './logic.ts';
import { inside } from './outline.ts';
import { beside, FRONT, TURN } from './places.ts';
import { leanAt, SLAM, YANK } from './wayDown.ts';

/** A little larger than the board, so that its soft edge has room. It has so many points in a meter. */
const SIZE = { left: -2, low: -0.6, wide: 4.4, high: 4.8, fine: 20 };
/** The picture knows up to so many meters how far a point is outside of the board. */
const FAR = 0.6;
const COLOUR = 0x1a0d06;
/** So high it lies on the stones. */
const HIGH = 0.03;
/** When the board falls it is longer than a light from above would throw it, so it is over the visitor before the board comes. */
const LONGER = 0.4;
/** The nearer the board comes, the darker it gets and the sharper its edge. When the board lies there a little of it stays around it. */
const DARK = { most: 0.66, stays: 0.8, from: 0.15, to: 0.8 };
const SOFT = { far: 0.5, near: 0.07, stays: 0.1 };

/** How far every point is outside of the board. The graphics card looks it up instead of asking all corners. */
function paintDistance(): DataTexture {
  const [width, height] = [SIZE.wide * SIZE.fine, SIZE.high * SIZE.fine];
  const pixels = Uint8Array.from({ length: width * height }, (_, i) => {
    const across = SIZE.left + ((i % width) + 0.5) / SIZE.fine;
    const up = SIZE.low + (Math.floor(i / width) + 0.5) / SIZE.fine;
    return Math.min(1, Math.max(0, 0.5 - inside({ across, up }) / FAR / 2)) * 255;
  });
  const picture = new DataTexture(pixels, width, height, RedFormat);
  picture.minFilter = picture.magFilter = LinearFilter;
  // A row of single bytes needs no padding.
  picture.unpackAlignment = 1;
  picture.needsUpdate = true;
  return picture;
}

/** How long it is, as a part of the board: 0 when it stands and 1 when it lies there. */
function lengthOf(lean: number, fallen: number): number {
  const over = Math.min(Math.PI / 2, Math.max(0, -leanAt(lean, fallen)));
  return Math.sin(over) ** (1 - LONGER * smooth(fallen / YANK));
}

/** The shadow that grows on the ground, over whoever stands under the board. */
export function createShade() {
  const dark = uniform(0);
  const soft = uniform(0.5);
  const { left, low, wide, high } = SIZE;
  const part = vec2(positionGeometry.x, positionGeometry.z).sub(vec2(left, low));
  const away = texture(paintDistance(), part.div(vec2(wide, high)))
    .r.sub(0.5)
    .mul(FAR * 2);
  const material = new MeshBasicNodeMaterial({
    color: COLOUR,
    transparent: true,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -4,
  });
  material.opacityNode = smoothstep(soft.negate(), soft, away).oneMinus().mul(dark);
  const shape = new PlaneGeometry(wide, high)
    .rotateX(-Math.PI / 2)
    .translate(left + wide / 2, 0, low + high / 2);
  const view = new Mesh(shape, material);
  const { x, z } = beside(0, FRONT);
  view.position.set(x, HIGH, z);
  view.rotation.y = TURN;
  view.visible = false;
  return {
    view,
    draw({ lean }: Cardboard, fallen: number, isClose: boolean) {
      const long = lengthOf(lean.at, fallen);
      view.visible = isClose && long > DARK.from;
      view.scale.z = long;
      const near = smooth((long - DARK.from) / (DARK.to - DARK.from));
      const lies = fallen >= SLAM;
      dark.value = lies ? DARK.stays : DARK.most * near;
      soft.value = lies ? SOFT.stays : SOFT.far + (SOFT.near - SOFT.far) * near;
    },
  };
}
