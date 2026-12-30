import {
  BufferGeometry,
  Color,
  Euler,
  InstancedBufferAttribute,
  InstancedMesh,
  Matrix4,
  type Mesh,
  Quaternion,
  Vector3,
} from 'three/webgpu';
import { isBuilding } from '../building/clock.ts';
import { createMotion, type Kind, motionOf, planStart } from '../building/motion.ts';
import { heightAt, type Spot } from '../map.ts';
import type { Sight } from '../trees/sight.ts';
import type { Coat } from './paint.ts';

const UP = new Vector3(0, 1, 0);
/** So far from the camera there are no shadows any more, and nobody sees a small part. */
const FAR = 34;
/** Higher than this the camera is only while the world is built. From there one sees the shadows of all houses. */
const ABOVE = 30;
const PARTS = ['wall', 'roof', 'door'] as const;

/** Buildings of the same shape. Only the ones that the camera sees are drawn, all of them at once. */
export interface Row {
  readonly views: readonly InstancedMesh[];
  draw(sight: Sight, eye: Vector3): void;
}

/** Room for so many of them. In every frame it is filled again. */
function createStand({ geometry, material }: Mesh, most: number, coats: readonly Coat[]) {
  const shape = new BufferGeometry().copy(geometry);
  const view = new InstancedMesh(shape, material, most);
  view.receiveShadow = true;
  // Somebody else has already chosen the ones that one can see.
  view.frustumCulled = false;
  const paints = PARTS.filter(() => coats.length > 0).map((part) => {
    const row = new InstancedBufferAttribute(new Float32Array(most * 3), 3);
    shape.setAttribute(part, row);
    return { row, own: coats.map((coat) => new Color(coat[part])) };
  });
  return {
    view,
    clear() {
      view.count = 0;
    },
    /** Number `i` of the row stands at this place. */
    add(place: Matrix4, i: number) {
      for (const { row, own } of paints) own[i % own.length]?.toArray(row.array, view.count * 3);
      view.setMatrixAt(view.count++, place);
    },
    finish() {
      view.visible = view.count > 0;
      view.instanceMatrix.needsUpdate = true;
      for (const { row } of paints) row.needsUpdate = true;
    },
  };
}

/**
 * One building at every spot. The `coats` are given to them in turn, if they are painted. `far` is how a building
 * looks from far away, it may be much simpler.
 */
export function createRow(
  { near, far = near }: { readonly near: Mesh; readonly far?: Mesh },
  spots: readonly Spot[],
  coats: readonly Coat[] = [],
  kind: Kind = 'house',
): Row {
  const [here, there] = [near, far].map((one) => createStand(one, spots.length, coats));
  if (!here || !there) throw new Error('A row has two stands.');
  here.view.castShadow = true;
  const all = spots.map(({ x, z, turn }) => ({
    at: new Vector3(x, heightAt(x, z), z),
    turned: new Quaternion().setFromAxisAngle(UP, turn),
    start: planStart(kind, { x, z }),
  }));
  const motion = createMotion();
  const foot = new Vector3();
  const leans = new Quaternion();
  const angles = new Euler();
  const place = new Matrix4();
  const scale = new Vector3();
  return {
    views: [here.view, there.view],
    draw(sight, eye) {
      for (const stand of [here, there]) stand.clear();
      there.view.castShadow = isBuilding() && eye.y > ABOVE;
      all.forEach(({ at, turned, start }, i) => {
        const { high, wide, tall, leanX, leanZ } = motionOf(start, motion);
        const isFar = at.distanceTo(eye) > FAR;
        if (wide === 0 || !(sight.sees(at, 0) || (!isFar && sight.seesShadow(at)))) return;
        foot.copy(at).y += high;
        leans.setFromEuler(angles.set(leanX, 0, leanZ)).multiply(turned);
        place.compose(foot, leans, scale.set(wide, tall, wide));
        (isFar ? there : here).add(place, i);
      });
      for (const stand of [here, there]) stand.finish();
    },
  };
}
