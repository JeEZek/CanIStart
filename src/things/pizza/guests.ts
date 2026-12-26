import { type InstancedMesh, Object3D } from 'three/webgpu';
import { repeat } from '../../shared/many.ts';
import { angleOf, FEET, GUESTS } from './layout.ts';
import { buildGuest } from './parts.ts';
import type { Moment } from './slices.ts';

const SIZES = [1.15, 1, 1.25];
const LEAN = 0.5;

/** How hard a guest pulls right now, from 0 to 1. They do it one after the other. */
export const heave = (i: number, now: number): number => Math.max(0, Math.sin(now * 4.5 + i * 2.1));

interface Guests {
  readonly view: InstancedMesh;
  /** Where every guest is now, his slice is in his hands. */
  readonly places: readonly Object3D[];
  /** `table` is how far the table has been pulled away. It drags the guests along. */
  draw(moment: Moment, table: Object3D): void;
}

/** Three guests who pull at their slices in vain. */
export function createGuests(): Guests {
  const view = repeat(buildGuest(), GUESTS.length);
  const places = GUESTS.map((slice, i) => {
    const place = new Object3D();
    place.rotation.order = 'YXZ';
    place.rotation.y = angleOf(slice) + Math.PI;
    place.scale.setScalar(SIZES[i] ?? 1);
    return place;
  });

  function pull(place: Object3D, i: number, { now, pizza }: Moment, table: Object3D) {
    const angle = place.rotation.y - Math.PI;
    const shake = Math.sin(now * 40 + i) * 0.12 * pizza.jolt;
    place.rotation.x = -LEAN - heave(i, now) * 0.25 - shake;
    const { x, z } = table.position;
    place.position.set(Math.sin(angle) * FEET + x * 0.6, 0, Math.cos(angle) * FEET + z * 0.6);
  }

  return {
    view,
    places,
    draw(moment, table) {
      places.forEach((place, i) => {
        pull(place, i, moment, table);
        place.updateMatrix();
        view.setMatrixAt(i, place.matrix);
      });
      view.instanceMatrix.needsUpdate = true;
    },
  };
}
