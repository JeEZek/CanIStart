import { type InstancedMesh, Object3D } from 'three/webgpu';
import { arc, smooth } from '../../core/curves.ts';
import { repeat } from '../../shared/many.ts';
import { angleOf, FEET, GUESTS } from './layout.ts';
import { buildGuest } from './parts.ts';
import type { Moment } from './slices.ts';

const SIZES = [1.15, 1, 1.25];
const LEAN = 0.5;
const FLIGHT = { seconds: 0.8, far: 1.5, up: 1.3 };
const WAY_BACK = 1.1;
const HOPS = 3;

/** How hard a guest pulls right now, from 0 to 1. They do it one after the other. */
export const heave = (i: number, now: number): number => Math.max(0, Math.sin(now * 4.5 + i * 2.1));

interface Guests {
  readonly view: InstancedMesh;
  /** Where every guest is now, his slice is in his hands. */
  readonly places: readonly Object3D[];
  /** `table` is how far the table has been pulled away. It drags the guests along. */
  draw(moment: Moment, table: Object3D): void;
}

/** Three guests who pull at their slices in vain. When the glue gives up they fly back and are happy. */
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

  function celebrate(place: Object3D, i: number, since: number) {
    const angle = place.rotation.y - Math.PI;
    const flown = Math.min(1, since / FLIGHT.seconds);
    const back = Math.min(1, Math.max(0, (since - FLIGHT.seconds) / WAY_BACK));
    const far = FEET + FLIGHT.far * (flown - smooth(back));
    const isFlying = flown < 1;
    const hop = isFlying
      ? arc(flown) * FLIGHT.up
      : Math.abs(Math.sin(((since - FLIGHT.seconds) * Math.PI * HOPS) / WAY_BACK + i * back)) * 0.3;
    place.position.set(Math.sin(angle) * far, hop, Math.cos(angle) * far);
    // One turn backwards through the air.
    place.rotation.x = isFlying ? -LEAN - (Math.PI * 2 - LEAN) * flown : 0;
  }

  return {
    view,
    places,
    draw(moment, table) {
      places.forEach((place, i) => {
        if (moment.since > 0) celebrate(place, i, moment.since);
        else pull(place, i, moment, table);
        place.updateMatrix();
        view.setMatrixAt(i, place.matrix);
      });
      view.instanceMatrix.needsUpdate = true;
    },
  };
}
