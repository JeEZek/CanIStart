import { Matrix4, Object3D, Vector3 } from 'three/webgpu';
import { smooth } from '../../core/curves.ts';
import type { Model } from '../../shared/model.ts';
import { type Guest, heave } from './guests.ts';
import { angleOf, GUESTS, LONG, SLICES, TOP } from './layout.ts';
import { isRepaired, stretch } from './logic.ts';
import type { Moment } from './moment.ts';

/** So small a slice gets in the hands of somebody who eats it. */
const HANDY = 0.42;
const SHRINKS = 0.4;
/** At these seconds he takes a bite. */
const BITES = [1.1, 1.6, 2.1];
/** How far the loose slice sticks out, so that one sees it. */
const STICKS_OUT = 0.24;
/** Where hands hold a slice: so far from its end and so high above its lower side. */
const GRIP = { along: 0.06, high: 0.1 };
/** The mouth of a guest, from his feet, and which way the slice points from there. */
const MOUTH = { y: 0.9, z: -0.27, turn: -0.5 };
/** Its front half hangs on a hinge. So far from the tip it begins to bend, and here it bends completely. */
const HINGE = { at: 0.75, from: 1, to: 0.45 };
/** The crust goes up, but the glue holds the tip: how high the slice is above the table, and how far the tip hangs down. */
const PULLED = { high: 0.24, bends: 0.27, more: 0.1 };

/** The parts of the model with this name and the number of a slice. */
const numbered = (model: Model, name: string): Object3D[] =>
  Object.values(model.parts(Array.from({ length: SLICES }, (_, slice) => `${name}${slice}`)));

/** All slices: on the table, in the hands of the guests, and the one that sticks to the visitor. */
export function createSlices(model: Model, table: Object3D, guests: readonly Guest[]) {
  const slices = numbered(model, 'slice');
  const tips = numbered(model, 'tip');
  const crusts = numbered(model, 'crust');
  const { orange } = model.parts(['orange']);
  for (const one of [orange, ...slices]) one.matrixAutoUpdate = false;
  const toTable = new Matrix4();
  const place = new Object3D();
  place.rotation.order = 'YXZ';
  const end = new Vector3();

  function layOnTable(slice: number, out: number, up: number) {
    const angle = angleOf(slice);
    place.position.set(Math.sin(angle) * out, TOP, Math.cos(angle) * out);
    place.rotation.set(-up, angle, 0);
    place.scale.setScalar(1);
    place.updateMatrix();
    place.matrix.premultiply(table.matrix);
  }

  /** The end of its crust is at `end`, its tip is `high` above the pizza and points to the middle of the table. */
  function pullOut(high: number) {
    const { x, y, z } = end.applyMatrix4(toTable);
    const angle = Math.atan2(x, z);
    const tip = Math.hypot(x, z) - LONG;
    const pitch = Math.asin(Math.max(-0.6, Math.min(0.6, (TOP + high - y) / LONG)));
    place.rotation.set(pitch, angle, 0);
    place.position.set(Math.sin(angle) * tip, TOP + high, Math.cos(angle) * tip);
    place.scale.setScalar(1);
    place.updateMatrix();
    place.matrix.premultiply(table.matrix);
  }

  function giveToGuest({ body, hands }: Guest, since: number) {
    if (since === 0) {
      const far = Math.hypot(hands.x, hands.z);
      end
        .copy(hands)
        .multiplyScalar((far + GRIP.along) / far)
        .setY(hands.y - GRIP.high);
      pullOut(PULLED.high);
      return;
    }
    // The tip is at his mouth.
    place.position.set(0, MOUTH.y, MOUTH.z);
    place.rotation.set(MOUTH.turn, 0, 0);
    place.scale.setScalar(1 - (1 - HANDY) * smooth(since / SHRINKS));
    place.updateMatrix();
    place.matrix.premultiply(body.matrix);
  }

  function stickToVisitor({ pizza, at, now, since }: Moment) {
    if (since === 0) {
      const away = Math.hypot(at.x, at.z) || 1;
      const inside = (away - 0.2) / away;
      const shiver = Math.sin(now * 50) * 0.025 * Math.min(1, stretch(pizza));
      end.set(at.x * inside, at.y + 0.6 + shiver, at.z * inside);
      pullOut(0.1);
      return;
    }
    const up = smooth(since / SHRINKS);
    const bites = BITES.filter((second) => since > second).length;
    place.position.set(at.x, at.y + 0.6 + 0.45 * up, at.z + 0.1);
    // It hangs upright above his mouth and shows its cheese to the camera.
    place.rotation.set(-Math.PI / 2, Math.PI, 0);
    place.scale.setScalar((1 - 0.58 * up) * (1 - bites / BITES.length));
    place.updateMatrix();
  }

  /** Puts a slice to its place and says how far its tip hangs down. */
  function put(slice: number, moment: Moment): number {
    const { pizza, now, since } = moment;
    const number = GUESTS.indexOf(slice);
    const guest = guests[number];
    // Without the glue even a slice that nobody has touched slips back to its place.
    const loose = 1 - smooth(since / SHRINKS);
    if (guest) {
      giveToGuest(guest, since);
      return (PULLED.bends + heave(number, now) * PULLED.more) * loose;
    }
    if (slice !== pizza.mine) {
      layOnTable(slice, 0, 0);
      return 0;
    }
    if (pizza.isHeld) {
      stickToVisitor(moment);
      return 0.15 * loose;
    }
    const wags = (0.09 + Math.sin(now * 5) * 0.06) * loose;
    layOnTable(slice, STICKS_OUT * loose, wags);
    return wags;
  }

  return {
    draw(moment: Moment) {
      const { pizza } = moment;
      toTable.copy(table.matrix).invert();
      slices.forEach((one, slice) => {
        const tip = tips[slice];
        const crust = crusts[slice];
        if (!tip || !crust) return;
        tip.rotation.x = -put(slice, moment);
        one.matrix.copy(place.matrix);
        one.matrixWorldNeedsUpdate = true;
        const isMine = slice === pizza.mine;
        crust.scale.setScalar(isMine && !isRepaired(pizza) ? 0 : 1);
        if (isMine) orange.matrix.copy(place.matrix);
      });
      if (isRepaired(pizza)) orange.matrix.makeScale(0, 0, 0);
      orange.matrixWorldNeedsUpdate = true;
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
