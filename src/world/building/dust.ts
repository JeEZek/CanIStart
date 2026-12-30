import {
  attribute,
  cameraWorldMatrix,
  cos,
  mix,
  positionGeometry,
  sin,
  step,
  uv,
  varying,
  vec2,
  vec3,
  vec4,
} from 'three/tsl';
import {
  InstancedBufferAttribute,
  InstancedBufferGeometry,
  Mesh,
  MeshBasicNodeMaterial,
  PlaneGeometry,
} from 'three/webgpu';
import { isGrey } from './clay.ts';
import { clock } from './clock.ts';
import type { Puff } from './puffs.ts';

/** In the evening it is golden, in the grey world it is the dust of clay. Each has a dark side and a light one. */
const GOLDEN = [vec3(0.42, 0.33, 0.24), vec3(1.5, 1.22, 0.92)] as const;
const GREY = [vec3(0.5, 0.53, 0.58), vec3(1.7, 1.78, 1.85)] as const;
/** Every cloud is three soft balls: so far from its middle, turned so far, and so large. */
const BALLS = [
  { away: 0.3, angle: 0, size: 0.7 },
  { away: 0.42, angle: 2.2, size: 0.56 },
  { away: 0.4, angle: 4.3, size: 0.6 },
];

function createMaterial(): MeshBasicNodeMaterial {
  const begins = attribute<'vec4'>('begins', 'vec4');
  const way = attribute<'vec4'>('way', 'vec4');
  const when = attribute<'vec2'>('when', 'vec2');
  const part = clock.sub(when.x).div(when.y).clamp(0, 1);
  const left = part.oneMinus();
  // It flies quickly at first, and it grows while it slows down.
  const gone = left.mul(left).oneMinus();
  const middle = begins.xyz.add(way.xyz.mul(gone));
  const isThere = step(0.0001, part).mul(step(0.0001, left));
  const size = begins.w.mul(gone.add(0.5)).mul(isThere);
  const material = new MeshBasicNodeMaterial({ transparent: true, depthWrite: false, fog: false });
  const flat = cameraWorldMatrix.mul(vec4(positionGeometry.xy, 0, 0)).xyz;
  material.positionNode = middle.add(flat.mul(size));

  const at = uv().sub(0.5).mul(2);
  const turn = varying(middle.x.mul(12.9).add(middle.z.mul(7.7)));
  const cloud = BALLS.map(({ away, angle, size: wide }) => {
    const turned = turn.add(angle);
    const ball = at.sub(vec2(cos(turned), sin(turned)).mul(away)).length();
    return ball.div(wide).oneMinus().clamp(0, 1);
  }).reduce((one, other) => one.add(other));
  // The sun comes from the left.
  const light = at.dot(vec2(-0.55, 0.65)).mul(0.5).add(0.5).clamp(0, 1);
  const colour = mix(mix(...GOLDEN, light), mix(...GREY, light), isGrey);
  const thick = varying(way.w.mul(part.mul(12).min(1)).mul(left.pow(0.8)));
  material.colorNode = vec4(colour, cloud.mul(0.62).clamp(0, 1).pow(1.15).mul(thick));
  return material;
}

interface Dust {
  readonly view: Mesh;
  draw(): void;
}

/** Soft flat clouds that always look at the camera. The graphics card moves them, it only has to know the time. */
export function createDust(all: readonly Puff[]): Dust {
  const puffs = all.toSorted((one, other) => one.at - other.at);
  const piece = new PlaneGeometry(2, 2);
  const shape = new InstancedBufferGeometry();
  shape.setAttribute('position', piece.getAttribute('position'));
  shape.setAttribute('uv', piece.getAttribute('uv'));
  shape.setIndex(piece.getIndex());
  const give = (name: string, size: number, read: (puff: Puff) => readonly number[]) =>
    shape.setAttribute(
      name,
      new InstancedBufferAttribute(new Float32Array(puffs.flatMap(read)), size),
    );
  give('begins', 4, ({ x, y, z, size }) => [x, y, z, size]);
  give('way', 4, ({ outX, up, outZ, thick }) => [outX, up, outZ, thick]);
  give('when', 2, ({ at, long }) => [at, long]);
  shape.instanceCount = puffs.length;
  const view = new Mesh(shape, createMaterial());
  view.frustumCulled = false;
  // It is transparent, so everything else has to be there already.
  view.renderOrder = 5;
  return {
    view,
    draw() {
      const now = clock.value;
      view.visible = puffs.some(({ at, long }) => now > at && now < at + long);
    },
  };
}
