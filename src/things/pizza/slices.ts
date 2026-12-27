import { type Group, Matrix4, Object3D, Vector3 } from 'three/webgpu';
import { smooth } from '../../core/curves.ts';
import { repeat } from '../../shared/many.ts';
import { angleOf, GUESTS, LONG, SLICES, TOP } from './layout.ts';
import { isRepaired, type Pizza, stretch } from './logic.ts';
import { buildOrangeCrust, buildSlice } from './parts.ts';

const HANDY = 0.45;
const SHRINKS = 0.4;
/** At these seconds he takes a bite. */
const BITES = [1.1, 1.6, 2.1];
/** How far the loose slice sticks out, so that one sees it. */
const STICKS_OUT = 0.24;

export interface Moment {
  readonly pizza: Pizza;
  /** Where the visitor is in this picture. */
  readonly at: Vector3;
  readonly now: number;
  /** Seconds since the repair, 0 before. */
  readonly since: number;
}

/** A slice whose crust is at `end`. The rest of it points to the middle of the table. */
function pullOut(place: Object3D, end: Vector3): void {
  const angle = Math.atan2(end.x, end.z);
  const tip = Math.hypot(end.x, end.z) - LONG;
  const pitch = Math.asin(Math.max(-0.6, Math.min(0.6, (TOP + 0.1 - end.y) / LONG)));
  place.rotation.set(pitch, angle, 0);
  place.position.set(Math.sin(angle) * tip, TOP + 0.1, Math.cos(angle) * tip);
  place.scale.setScalar(1);
}

/** All slices: on the table, in the hands of the guests, and the one that sticks to the visitor. */
export function createSlices(table: Object3D, guests: readonly Object3D[], view: Group) {
  const slices = repeat(buildSlice(), SLICES);
  const crust = buildOrangeCrust();
  crust.matrixAutoUpdate = false;
  view.add(slices, crust);
  const place = new Object3D();
  place.rotation.order = 'YXZ';
  const end = new Vector3();
  const places = Array.from({ length: SLICES }, () => new Matrix4());

  function layOnTable(slice: number, out: number, up: number) {
    const angle = angleOf(slice);
    place.position.set(Math.sin(angle) * out, TOP, Math.cos(angle) * out);
    place.rotation.set(-up, angle, 0);
    place.scale.setScalar(1);
    place.updateMatrix();
    place.matrix.premultiply(table.matrix);
  }

  function giveToGuest(guest: Object3D, since: number) {
    if (since === 0) {
      pullOut(place, end.set(0, 0.68, 0.42).applyMatrix4(guest.matrix));
      place.updateMatrix();
      return;
    }
    // The tip is at his mouth, the crust in his hands.
    place.position.set(0, 0.78, 0.2);
    place.rotation.set(-0.15, 0, 0);
    place.scale.setScalar(1 - (1 - HANDY) * smooth(since / SHRINKS));
    place.updateMatrix();
    place.matrix.premultiply(guest.matrix);
  }

  function stickToVisitor({ pizza, at, now, since }: Moment) {
    if (since === 0) {
      const away = Math.hypot(at.x, at.z) || 1;
      const inside = (away - 0.2) / away;
      const shiver = Math.sin(now * 50) * 0.025 * Math.min(1, stretch(pizza));
      pullOut(place, end.set(at.x * inside, at.y + 0.6 + shiver, at.z * inside));
    } else {
      const up = smooth(since / SHRINKS);
      const bites = BITES.filter((second) => since > second).length;
      place.position.set(at.x, at.y + 0.6 + 0.45 * up, at.z + 0.1);
      // It hangs upright above his mouth and shows its cheese to the camera.
      place.rotation.set(-Math.PI / 2, Math.PI, 0);
      place.scale.setScalar((1 - 0.58 * up) * (1 - bites / BITES.length));
    }
    place.updateMatrix();
  }

  return {
    /** Where every slice is now. The threads of glue hang on them. */
    places,
    draw(moment: Moment) {
      const { pizza, now, since } = moment;
      // Without the glue even a slice that nobody has touched slips back to its place.
      const loose = 1 - smooth(since / SHRINKS);
      for (let slice = 0; slice < SLICES; slice++) {
        const guest = guests[GUESTS.indexOf(slice)];
        if (guest) giveToGuest(guest, since);
        else if (slice !== pizza.mine) layOnTable(slice, 0, 0);
        else if (pizza.isHeld) stickToVisitor(moment);
        else layOnTable(slice, STICKS_OUT * loose, (0.09 + Math.sin(now * 5) * 0.06) * loose);
        places[slice]?.copy(place.matrix);
        slices.setMatrixAt(slice, place.matrix);
        if (slice === pizza.mine) crust.matrix.copy(place.matrix);
      }
      slices.instanceMatrix.needsUpdate = true;
      crust.matrixWorldNeedsUpdate = true;
      crust.visible = !isRepaired(pizza);
    },
  };
}
