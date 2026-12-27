import {
  BufferGeometry,
  Color,
  InstancedBufferAttribute,
  InstancedMesh,
  Matrix4,
  type Mesh,
  Quaternion,
  Vector3,
} from 'three/webgpu';
import { fromRobot, sizeAt } from '../growth.ts';
import { heightAt, type Spot } from '../map.ts';
import type { Sight } from '../trees/sight.ts';
import type { Coat } from './paint.ts';

const UP = new Vector3(0, 1, 0);
const PARTS = ['wall', 'roof', 'door'] as const;

/** Buildings of the same shape. Only the ones that the camera sees are drawn, all of them at once. */
export interface Row {
  readonly view: InstancedMesh;
  /** How far the wave has come that lets them jump out of the ground. */
  grow(grown: number): void;
  draw(sight: Sight): void;
}

/** Room for so many of them. In every frame it is filled again. */
function createStand({ geometry, material }: Mesh, most: number, coats: readonly Coat[]) {
  const shape = new BufferGeometry().copy(geometry);
  const view = new InstancedMesh(shape, material, most);
  view.castShadow = true;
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

/** One building at every spot. The `coats` are given to them in turn, if they are painted. */
export function createRow(
  building: Mesh,
  spots: readonly Spot[],
  coats: readonly Coat[] = [],
): Row {
  const stand = createStand(building, spots.length, coats);
  const all = spots.map(({ x, z, turn }) => ({
    at: new Vector3(x, heightAt(x, z), z),
    turned: new Quaternion().setFromAxisAngle(UP, turn),
    size: 0,
  }));
  const place = new Matrix4();
  const scale = new Vector3();
  return {
    view: stand.view,
    grow(grown) {
      for (const one of all) one.size = sizeAt(grown, fromRobot(one.at.x, one.at.z));
    },
    draw(sight) {
      stand.clear();
      all.forEach(({ at, turned, size }, i) => {
        if (size === 0 || !(sight.sees(at, 0) || sight.seesShadow(at))) return;
        place.compose(at, turned, scale.setScalar(size));
        stand.add(place, i);
      });
      stand.finish();
    },
  };
}
