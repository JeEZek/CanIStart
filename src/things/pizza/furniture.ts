import type { Object3D } from 'three/webgpu';
import { arc, smooth } from '../../core/curves.ts';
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
/** The first chair has fallen on its side. When the table bangs down, it jumps up and stands at the table again. */
const FALLEN = { high: 0.24, side: Math.PI / 2, turn: 1.3 };
const GETS_UP = { after: 0.1, seconds: 0.7, high: 0.8 };
/** The others only get a fright. */
const FRIGHT = { high: 0.18, tilt: 0.12 };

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

/** A chair that stands from the beginning, or the one that gets up. `part` goes from 0 to 1 when the table bangs. */
function drawChair(chair: Object3D, turn: number, isFallen: boolean, part: number) {
  if (isFallen) {
    const up = smooth(part);
    chair.position.y = FALLEN.high * (1 - up) + arc(part) * GETS_UP.high;
    chair.rotation.y = FALLEN.turn + (turn - FALLEN.turn) * up;
    chair.rotation.z = FALLEN.side * (1 - up);
    return;
  }
  chair.position.y = arc(part) * FRIGHT.high;
  chair.rotation.x = Math.sin(part * Math.PI * 2) * FRIGHT.tilt;
}

/** The table that moves with everybody who pulls, the glue on it, and the chairs around it. */
export function createFurniture(model: Model) {
  const { table, puddle } = model.parts(['table', 'puddle']);
  const chairs = Object.values(model.parts(CHAIRS.map((_, i) => `chair${i}`)));
  CHAIRS.forEach(({ x, z, turn }, i) => {
    chairs[i]?.position.set(x, 0, z);
    chairs[i]?.rotation.set(0, turn, 0, 'YXZ');
  });
  return {
    table,
    draw(moment: Moment) {
      const { since } = moment;
      drawTable(table, moment);
      table.updateMatrix();
      puddle.scale.setScalar(since > 0 ? 0 : 1);
      const part = Math.min(1, Math.max(0, (since - GETS_UP.after) / GETS_UP.seconds));
      chairs.forEach((chair, i) => {
        drawChair(chair, CHAIRS[i]?.turn ?? 0, i === 0, part);
      });
    },
  };
}
