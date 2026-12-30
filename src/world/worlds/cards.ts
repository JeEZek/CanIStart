import {
  attribute,
  cameraPosition,
  float,
  mix,
  positionGeometry,
  smoothstep,
  step,
  texture,
  uniform,
  uv,
  varying,
  vec2,
  vec3,
} from 'three/tsl';
import {
  type Camera,
  DataTexture,
  InstancedBufferAttribute,
  InstancedBufferGeometry,
  Mesh,
  MeshBasicNodeMaterial,
  type Node,
  PlaneGeometry,
  Vector3,
} from 'three/webgpu';
import { shadeOnFloor, undeveloped } from '../film.ts';
import { HALF, WALL_TOP } from '../map.ts';
import type { Atlas } from './atlas.ts';

type Value = Node<'float'>;

/** All pictures were taken from here. */
const EYE = vec3(0, 120, 152);
/** Copies come out of the floor with a short hop, and when they have landed they tremble a little. In seconds and meters. */
const HOPS = { comes: 0.3, from: 0.12, to: 0.52, high: 11 };
const TREMBLES = { pace: 16, fades: 9, far: 0.12 };
/** What is put on the walls of others gets crooked when it lands. */
const LEANS = { from: 0.43, to: 0.62 };
/** First they are grey, and a moment later they get their colours. */
const COLOURED = { from: 0.24, to: 0.62 };
/** Whoever wants less motion sees them appear. */
const APPEARS = 0.3;

/** One card: the middle of its lower edge, its size, its picture, when it comes, and how crooked it lies then. */
export interface Card {
  readonly at: Vector3;
  readonly wide: number;
  readonly high: number;
  readonly picture: string;
  readonly start: number;
  readonly tilt: number;
}

/** So many seconds after it has come: how wide and how tall it is, how far above its place, and how much of its tilt is there. */
function hop(since: Value) {
  const rest = since.div(HOPS.comes).clamp(0, 1).sub(1);
  const popped = rest.mul(rest).mul(rest.mul(2.7).add(1.7)).add(1);
  const part = since
    .sub(HOPS.from)
    .div(HOPS.to - HOPS.from)
    .clamp(0, 1);
  const stands = since.sub(HOPS.to).max(0);
  const trembles = stands
    .mul(TREMBLES.pace)
    .cos()
    .mul(stands.mul(-TREMBLES.fades).exp())
    .mul(TREMBLES.far)
    .mul(step(1, part));
  return {
    wide: popped.mul(0.35).add(0.65).add(trembles.mul(0.5)),
    tall: popped.mul(trembles.oneMinus()),
    above: part.mul(part.oneMinus()).mul(4 * HOPS.high),
    tilts: smoothstep(LEANS.from, LEANS.to, since),
  };
}
const STANDS = { wide: float(1), tall: float(1), above: float(0), tilts: float(1) };

/** Whoever looks along the floor sees less of the land and more of the walls than in the picture. */
function flatter(foot: Node<'vec3'>): Value {
  const slopeFrom = (eye: Node<'vec3'>) => {
    const way = eye.sub(foot);
    return way.y.div(way.length()).clamp(0.02, 1);
  };
  const seenAt = (slope: Value) =>
    slope.mul(HALF * 2).add(slope.mul(slope).oneMinus().sqrt().mul(WALL_TOP));
  return seenAt(slopeFrom(cameraPosition))
    .div(seenAt(slopeFrom(EYE)))
    .clamp(0.35, 1.1);
}

/** One flat card for every world, at most so many. They always face the camera, and all together are one draw call. */
export function createCards(most: number, isCalm: boolean) {
  const seconds = uniform(-1);
  const right = uniform(new Vector3());
  const above = uniform(new Vector3());
  const plane = new PlaneGeometry(1, 1).translate(0, 0.5, 0);
  const shape = new InstancedBufferGeometry();
  shape.setIndex(plane.index);
  shape.setAttribute('position', plane.getAttribute('position'));
  shape.setAttribute('uv', plane.getAttribute('uv'));
  const row = (name: string, size: number) => {
    const values = new InstancedBufferAttribute(new Float32Array(most * size), size);
    shape.setAttribute(name, values);
    return values;
  };
  const rows = { foot: row('foot', 3), card: row('card', 4), rect: row('rect', 4) };
  shape.instanceCount = 0;

  const foot = attribute<'vec3'>('foot', 'vec3');
  const card = attribute<'vec4'>('card', 'vec4');
  const since = seconds.sub(card.z);
  const now = isCalm ? STANDS : hop(since);
  const x = positionGeometry.x.mul(card.x).mul(now.wide);
  const y = positionGeometry.y.mul(card.y).mul(flatter(foot)).mul(now.tall);
  const angle = card.w.mul(now.tilts);
  const material = new MeshBasicNodeMaterial({ transparent: true, depthWrite: false });
  material.positionNode = foot
    .add(right.mul(x.mul(angle.cos()).sub(y.mul(angle.sin()))))
    .add(above.mul(x.mul(angle.sin()).add(y.mul(angle.cos()))))
    .add(vec3(0, now.above, 0));

  const empty = new DataTexture(new Uint8Array(4), 1, 1);
  empty.needsUpdate = true;
  const rect = attribute<'vec4'>('rect', 'vec4');
  const place = varying(rect.xy.add(vec2(uv().x, uv().y.oneMinus()).mul(rect.zw)));
  const picture = texture(empty, place);
  const seen = picture.rgb.div(picture.a.max(0.004)).min(1);
  const grey = seen
    .dot(vec3(0.3, 0.59, 0.11))
    .mul(0.62)
    .add(0.3)
    .mul(vec3(1, 0.98, 0.95));
  const coloured = varying(smoothstep(COLOURED.from, COLOURED.to, since));
  material.colorNode = undeveloped(mix(grey, seen, coloured));
  const isThere = varying(isCalm ? smoothstep(0, APPEARS, since) : step(0, since));
  material.opacityNode = shadeOnFloor(picture.a).mul(isThere);
  const view = new Mesh(shape, material);
  view.frustumCulled = false;
  view.renderOrder = 3;
  return {
    view,
    /** Puts them down. What is farther away has to come first. */
    lay(cards: readonly Card[], { map, rects }: Atlas): void {
      cards.forEach(({ at, wide, high, picture: name, start, tilt }, i) => {
        rows.foot.set(at.toArray(), i * 3);
        rows.card.set([wide, high, start, tilt], i * 4);
        rows.rect.set([...(rects.get(name) ?? [])], i * 4);
      });
      for (const values of Object.values(rows)) values.needsUpdate = true;
      picture.value = map;
      shape.instanceCount = cards.length;
    },
    draw(now: number, { matrixWorld }: Camera): void {
      seconds.value = now;
      right.value.setFromMatrixColumn(matrixWorld, 0);
      above.value.setFromMatrixColumn(matrixWorld, 1);
    },
  };
}
