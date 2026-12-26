import { type Group, Object3D, Vector3 } from 'three/webgpu';
import { repeat } from '../../shared/many.ts';
import { angleOf, LONG, SLICES, TOP } from './layout.ts';
import { isRepaired, type Pizza, stretch } from './logic.ts';
import { buildOrangeCrust, buildSlice } from './parts.ts';

/** How far the loose slice sticks out, so that one sees it. */
const STICKS_OUT = 0.24;

interface Moment {
  readonly pizza: Pizza;
  /** Where the visitor is in this picture. */
  readonly at: Vector3;
  readonly now: number;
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

/** All slices: on the table, and the one that sticks to the visitor. */
export function createSlices(view: Group) {
  const slices = repeat(buildSlice(), SLICES);
  const crust = buildOrangeCrust();
  crust.matrixAutoUpdate = false;
  view.add(slices, crust);
  const place = new Object3D();
  place.rotation.order = 'YXZ';
  const end = new Vector3();

  function layOnTable(slice: number, out: number, up: number) {
    const angle = angleOf(slice);
    place.position.set(Math.sin(angle) * out, TOP, Math.cos(angle) * out);
    place.rotation.set(-up, angle, 0);
    place.scale.setScalar(1);
    place.updateMatrix();
  }

  function stickToVisitor({ pizza, at, now }: Moment) {
    const away = Math.hypot(at.x, at.z) || 1;
    const inside = (away - 0.2) / away;
    const shiver = Math.sin(now * 50) * 0.025 * Math.min(1, stretch(pizza));
    pullOut(place, end.set(at.x * inside, at.y + 0.6 + shiver, at.z * inside));
    place.updateMatrix();
  }

  return {
    draw(moment: Moment) {
      const { pizza, now } = moment;
      for (let slice = 0; slice < SLICES; slice++) {
        if (slice !== pizza.mine || isRepaired(pizza)) layOnTable(slice, 0, 0);
        else if (pizza.isHeld) stickToVisitor(moment);
        else layOnTable(slice, STICKS_OUT, 0.09 + Math.sin(now * 5) * 0.06);
        slices.setMatrixAt(slice, place.matrix);
        if (slice === pizza.mine) crust.matrix.copy(place.matrix);
      }
      slices.instanceMatrix.needsUpdate = true;
      crust.matrixWorldNeedsUpdate = true;
      crust.visible = !isRepaired(pizza);
    },
  };
}
