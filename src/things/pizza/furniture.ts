import type { Object3D } from 'three/webgpu';
import type { Model } from '../../shared/model.ts';
import { heave } from './guests.ts';
import { CHAIRS } from './layout.ts';
import { stretch } from './logic.ts';
import type { Moment } from './moment.ts';

/** The table follows him, but it stays near its place. */
const FOLLOWS = { part: 0.24, most: 0.75 };
const TILTS = 0.17;
const HOPS = { often: 15, high: 0.16 };
/** The guests lift the back of the table. It stands on its front legs, so far from its middle. */
const LIFTED = { tilt: 0.1, more: 0.035, legs: 1.2 };
const FALLS_BACK = { fades: 4, often: 22, tilt: 0.16 };
/** The first chair has fallen on its side. */
const FALLEN = { high: 0.24, side: Math.PI / 2, turn: 1.3 };

function drawTable(table: Object3D, { pizza, at, now, since }: Moment) {
  if (since > 0) {
    const rest = Math.exp(-since * FALLS_BACK.fades);
    table.position.set(0, Math.abs(Math.sin(since * 12)) * 0.2 * rest, 0);
    table.rotation.set(Math.cos(since * FALLS_BACK.often) * FALLS_BACK.tilt * rest, 0, 0);
    return;
  }
  const pull = stretch(pizza);
  const away = Math.hypot(at.x, at.z) || 1;
  const toX = at.x / away;
  const toZ = at.z / away;
  const far = Math.min(FOLLOWS.most, pull * FOLLOWS.part);
  const effort = Math.min(1, pull);
  const lift = LIFTED.tilt + (heave(1, now) + heave(2, now)) * LIFTED.more;
  const lean = (heave(1, now) - heave(2, now)) * 0.02 - heave(0, now) * 0.03;
  const hop = Math.abs(Math.sin(now * HOPS.often)) * HOPS.high * effort;
  table.position.set(toX * far, Math.sin(lift) * LIFTED.legs + hop + pizza.jolt * 0.06, toZ * far);
  table.rotation.set(
    lift + toZ * TILTS * effort + Math.sin(now * 38) * 0.05 * pizza.jolt,
    0,
    lean - toX * TILTS * effort + Math.sin(now * 31) * 0.05 * pizza.jolt,
  );
}

/** The table that moves with everybody who pulls, the glue on it, and the chairs around it. */
export function createFurniture(model: Model) {
  const { table, puddle } = model.parts(['table', 'puddle']);
  const chairs = Object.values(model.parts(CHAIRS.map((_, i) => `chair${i}`)));
  CHAIRS.forEach(({ x, z, turn }, i) => {
    chairs[i]?.position.set(x, 0, z);
    chairs[i]?.rotation.set(0, turn, 0, 'YXZ');
  });
  const [fallen] = chairs;
  fallen?.position.setY(FALLEN.high);
  fallen?.rotation.set(0, FALLEN.turn, FALLEN.side);
  return {
    table,
    draw(moment: Moment) {
      drawTable(table, moment);
      table.updateMatrix();
      puddle.scale.setScalar(moment.since > 0 ? 0 : 1);
    },
  };
}
