import { Matrix4, Object3D, Vector3 } from 'three/webgpu';
import { smooth } from '../../core/curves.ts';
import type { Model } from '../../shared/model.ts';
import { type Guest, heave } from './guests.ts';
import { angleOf, FRONT, GRIP, GUESTS, LONG, SLICES, TOP } from './layout.ts';
import { createMine } from './mine.ts';
import type { Moment } from './moment.ts';
import { keepWhole } from './whole.ts';

/** So small a slice gets in the hands of a guest who eats it, and so many seconds it needs to get to his mouth. */
const HANDY = 0.42;
const SHRINKS = 0.4;
/** The mouth of a guest, from his feet, and which way the slice points from there. */
const MOUTH = { y: 0.9, z: -0.27, turn: -0.5 };
/** The front half of a slice hangs on a hinge. So far from the tip it begins to bend, and here it bends completely. */
const HINGE = { at: 0.75, from: 1, to: 0.45 };
/** The crust goes up, but the glue holds the tip: how high the slice is above the table, and how far the tip hangs down. */
const PULLED = { high: 0.24, bends: 0.27, more: 0.1 };

/** The parts of the model with this name and the number of a slice. */
const numbered = (model: Model, name: string): Object3D[] =>
  Object.values(model.parts(Array.from({ length: SLICES }, (_, slice) => `${name}${slice}`)));

/** All slices: on the table, in the hands of the guests, and the one with the orange crust. */
export function createSlices(model: Model, table: Object3D, guests: readonly Guest[]) {
  const slices = numbered(model, 'slice');
  const tips = numbered(model, 'tip');
  const { orange, crust0, slice0 } = model.parts(['orange', 'crust0', 'slice0']);
  keepWhole(model.view, ['orange', 'crust0', 'slice0', 'tip0']);
  for (const one of slices) one.matrixAutoUpdate = false;
  const mine = createMine(table, orange);
  orange.position.set(0, 0, 0);
  slice0.add(orange);
  const toTable = new Matrix4();
  const place = new Object3D();
  place.rotation.order = 'YXZ';
  const held = new Object3D();
  const end = new Vector3();

  function layOnTable(slice: number) {
    place.position.set(0, TOP, 0);
    place.rotation.set(0, angleOf(slice), 0);
    place.scale.setScalar(1);
    place.updateMatrix();
    place.matrix.premultiply(table.matrix);
  }

  /** The end of its crust is in his hands, its tip is above the pizza and points to the middle of the table. */
  function pullOut({ hands }: Guest) {
    const far = Math.hypot(hands.x, hands.z);
    end
      .copy(hands)
      .multiplyScalar((far + GRIP.along) / far)
      .setY(hands.y - GRIP.high)
      .applyMatrix4(toTable);
    const { x, y, z } = end;
    const angle = Math.atan2(x, z);
    const tip = Math.hypot(x, z) - LONG;
    const high = TOP + PULLED.high;
    place.rotation.set(Math.asin(Math.max(-0.6, Math.min(0.6, (high - y) / LONG))), angle, 0);
    place.position.set(Math.sin(angle) * tip, high, Math.cos(angle) * tip);
    place.scale.setScalar(1);
    place.updateMatrix();
    place.matrix.premultiply(table.matrix);
  }

  /** On its way from his hands to his mouth, tip first. `part` says how much of the way is done. */
  function feed({ body }: Guest, part: number) {
    place.matrix.decompose(held.position, held.quaternion, held.scale);
    place.position.set(0, MOUTH.y, MOUTH.z);
    place.rotation.set(MOUTH.turn, 0, 0);
    place.scale.setScalar(HANDY);
    place.updateMatrix();
    place.matrix.premultiply(body.matrix).decompose(place.position, place.quaternion, place.scale);
    held.position.lerp(place.position, part);
    held.quaternion.slerp(place.quaternion, part);
    held.scale.lerp(place.scale, part);
    held.updateMatrix();
    place.matrix.copy(held.matrix);
  }

  /** Puts a slice to its place and says how far its tip hangs down. */
  function put(slice: number, moment: Moment): number {
    const { now, since } = moment;
    if (slice === FRONT) {
      const bends = mine.draw(moment);
      place.matrix.copy(mine.place.matrix);
      return bends;
    }
    const number = GUESTS.indexOf(slice);
    const guest = guests[number];
    if (!guest) {
      layOnTable(slice);
      return 0;
    }
    pullOut(guest);
    const fed = smooth(since / SHRINKS);
    if (since > 0) feed(guest, fed);
    return (PULLED.bends + heave(number, now) * PULLED.more) * (1 - fed);
  }

  return {
    draw(moment: Moment) {
      const { since } = moment;
      toTable.copy(table.matrix).invert();
      slices.forEach((one, slice) => {
        const tip = tips[slice];
        if (!tip) return;
        tip.rotation.x = -put(slice, moment);
        one.matrix.copy(place.matrix);
        one.matrixWorldNeedsUpdate = true;
      });
      if (since > 0) orange.scale.setScalar(0);
      crust0.scale.setScalar(since > 0 ? 1 : 0);
    },
    /** Moves a point of a flat slice to where it is now, also if the slice is bent. */
    find(slice: number, point: Vector3): Vector3 {
      const one = slices[slice];
      const tip = tips[slice];
      if (!one || !tip) return point;
      const { y, z } = point;
      const part = smooth((HINGE.from - Math.hypot(point.x, z)) / (HINGE.from - HINGE.to));
      const sin = Math.sin(tip.rotation.x);
      const cos = Math.cos(tip.rotation.x);
      const beyond = z - HINGE.at;
      point.y += (y * cos - beyond * sin - y) * part;
      point.z += (y * sin + beyond * cos - beyond) * part;
      return point.applyMatrix4(one.matrix);
    },
  };
}
