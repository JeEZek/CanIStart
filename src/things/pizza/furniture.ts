import type { Object3D } from 'three/webgpu';
import { arc, smooth } from '../../core/curves.ts';
import type { Model } from '../../shared/model.ts';
import { heave } from './guests.ts';
import { CHAIRS } from './layout.ts';
import type { Moment } from './moment.ts';

/** How far it leans towards him for every meter that he has pulled it. It hops after him on its legs. */
const TILTS = 0.31;
const HOPS = { often: 15, high: 0.12 };
/** The guests lift the back of the table. It stands on its front legs, so far from its middle. */
const LIFTED = { tilt: 0.1, more: 0.035, legs: 1.2 };
const SHAKES = { often: 38, tilt: 0.05, high: 0.06 };
/** When they let go, its back falls down at once, and the table bounces for a while. */
const BANGS = { falls: 22, fades: 4, often: 12, high: 0.2, rattles: 22, tilt: 0.14 };
/** So soon there is no puddle of glue any more. */
const DRIES = 0.15;
/** The first chair has fallen on its side. When the table bangs down, it jumps up and stands again. */
const FALLEN = { high: 0.24, side: Math.PI / 2, turn: 1.3 };
const GETS_UP = { after: 0.1, seconds: 0.7, high: 0.8 };
/** The others only get a fright. */
const FRIGHT = { high: 0.18, tilt: 0.12 };

function drawTable(table: Object3D, { pulled, tight, now, jolt, since }: Moment) {
  const { x, z } = pulled;
  const lifted = Math.exp(-since * BANGS.falls);
  const lift = (LIFTED.tilt + (heave(1, now) + heave(2, now)) * LIFTED.more) * lifted;
  const lean = ((heave(1, now) - heave(2, now)) * 0.02 - heave(0, now) * 0.03) * lifted;
  const hop = Math.abs(Math.sin(now * HOPS.often)) * HOPS.high * tight;
  const rest = since > 0 ? Math.exp(-since * BANGS.fades) : 0;
  const bounce = Math.abs(Math.sin(since * BANGS.often)) * BANGS.high * rest;
  const shake = jolt * SHAKES.tilt;
  table.position.set(
    x,
    Math.sin(lift) * LIFTED.legs + (hop + jolt * SHAKES.high) * lifted + bounce,
    z,
  );
  table.rotation.set(
    lift +
      z * TILTS +
      Math.sin(now * SHAKES.often) * shake +
      Math.sin(since * BANGS.rattles) * BANGS.tilt * rest,
    0,
    lean - x * TILTS + Math.cos(now * SHAKES.often) * shake,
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
      puddle.scale.setScalar(1 - smooth(since / DRIES));
      const part = Math.min(1, Math.max(0, (since - GETS_UP.after) / GETS_UP.seconds));
      chairs.forEach((chair, i) => {
        drawChair(chair, CHAIRS[i]?.turn ?? 0, i === 0, part);
      });
    },
  };
}
