import { MathUtils, type Object3D, Vector3 } from 'three/webgpu';
import { arc, smooth } from '../../core/curves.ts';
import type { Model } from '../../shared/model.ts';
import { angleOf, EDGE, FEET, GUESTS } from './layout.ts';
import type { Moment } from './moment.ts';

/** In the model they lean back so far already, with straight arms that point up by `arms`. */
const RESTS = { lean: 0.42, arms: 0.41 };
/**
 * Their feet push against the edge of the table, and they hang on their slices. Each one holds his arms so that one sees
 * his face, and the one on the right turns it to the camera.
 */
const HANGS = { high: 0.5, lean: 0.5 };
const POSES = [
  { arms: 0.6, looks: 0.6 },
  { arms: 0.2, looks: 0 },
  { arms: 0.2, looks: 0 },
];
/** Every pull stretches the glue: how far they lean back, get away from the table and throw their heads back. */
const HEAVE = { lean: 0.13, away: 0.1, head: 0.25, pace: 4.5, later: 2.1 };
/** When somebody else pulls, they look at him, as far as a neck turns. */
const NECK = 1.15;
/** They let go of the table within a moment, so fast. */
const LETS_GO = 16;
/** When the glue gives up they turn over once in the air, land farther away and come back in hops. */
const FLIGHT = { seconds: 0.8, lands: FEET + 1.15, up: 1.3 };
const WAY_BACK = { seconds: 1.1, hops: 3, high: 0.3 };
/** The hands go up to the mouth. They chew, and from joy they never quite stand still. */
const EATS = { arms: -0.62, chews: 0.07, pace: 9, hops: 0.09 };
/** Their brows are angry in the model. Then the inner ends go up. The face looks a little up. */
const BROWS = { turn: 0.62, up: 0.013, frown: 0.25 };
const FACE = new Vector3(0, 0.53, 0.85);
const FOREHEAD = new Vector3(0, 0.85, -0.53);
/** From a shoulder to the hand, as the arms are in the model. */
const ARM = new Vector3(0, 0.143, 0.334);
const ACROSS = new Vector3(1, 0, 0);
/** Where he flies to right now. */
const goal = new Vector3();

/** How hard a guest pulls right now, from 0 to 1. They do it one after the other. */
export const heave = (i: number, now: number): number =>
  Math.max(0, Math.sin(now * HEAVE.pace + i * HEAVE.later));

function findGuest(model: Model, slice: number, i: number) {
  const part = (bone: string): Object3D => {
    const [found] = Object.values(model.parts([`guest${i}${bone}`]));
    if (!found) throw new Error(`Guest ${i} is not complete.`);
    return found;
  };
  const body = part('');
  body.rotation.order = 'YXZ';
  body.rotation.y = angleOf(slice) + Math.PI;
  return {
    body,
    head: part('Head'),
    arms: [part('ArmL'), part('ArmR')],
    /** Which way a brow turns to look friendly, and where it is in the model. */
    brows: [part('BrowL'), part('BrowR')].map((brow, side) => ({
      brow,
      turn: side ? BROWS.turn : -BROWS.turn,
      place: brow.position.clone(),
    })),
    /** Where his hands are now. */
    hands: new Vector3(),
    pose: POSES[i] ?? { arms: 0, looks: 0 },
    toX: Math.sin(angleOf(slice)),
    toZ: Math.cos(angleOf(slice)),
  };
}

export type Guest = ReturnType<typeof findGuest>;

/** 0 is the angry face of the model, 1 a happy one. */
function smile({ brows }: Guest, joy: number) {
  for (const { brow, turn, place } of brows) {
    brow.quaternion.setFromAxisAngle(FACE, turn * joy);
    brow.position.copy(place).addScaledVector(FOREHEAD, BROWS.up * joy);
  }
}

function setArms({ arms }: Guest, turn: number) {
  for (const arm of arms) arm.rotation.x = turn;
}

/** How far he turns his head to see the crust, wherever it is. */
function lookAt({ body }: Guest, { x, z }: Vector3): number {
  const way = Math.atan2(x - body.position.x, z - body.position.z) - body.rotation.y;
  return MathUtils.clamp(Math.atan2(Math.sin(way), Math.cos(way)), -NECK, NECK);
}

/** His feet are at the edge of the table, `far` from its middle, so it carries him along when somebody pulls it away. */
function hangOn({ body, toX, toZ }: Guest, table: Object3D, far: number): void {
  body.position.set(toX * far, HANGS.high, toZ * far).applyMatrix4(table.matrix);
}

function pull(guest: Guest, i: number, { now, jolt, crust, tight }: Moment, table: Object3D) {
  const { body, head, pose } = guest;
  const effort = heave(i, now);
  const cares = Math.min(1, tight * 2);
  const shake = Math.sin(now * 40 + i) * 0.12 * jolt;
  const lean = HANGS.lean + effort * HEAVE.lean + shake;
  hangOn(guest, table, EDGE + effort * HEAVE.away);
  body.rotation.x = -lean;
  const looks = MathUtils.lerp(pose.looks, lookAt(guest, crust), cares);
  head.rotation.set(-effort * HEAVE.head * (1 - cares), looks, 0);
  setArms(guest, RESTS.arms + lean - pose.arms);
  smile(guest, -effort * BROWS.frown);
}

/** From the place where he hangs, in one great turn. */
function fly(guest: Guest, i: number, { now, since }: Moment, table: Object3D) {
  const { body, head, pose, toX, toZ } = guest;
  const part = since / FLIGHT.seconds;
  const effort = heave(i, now - since);
  const from = EDGE + effort * HEAVE.away;
  const away = MathUtils.lerp(from, FLIGHT.lands, part);
  const high = HANGS.high * (1 - part) + arc(part) * FLIGHT.up;
  hangOn(guest, table, from);
  goal.set(toX * away, high, toZ * away);
  body.position.lerp(goal, 1 - Math.exp(-since * LETS_GO));
  const lean = HANGS.lean + effort * HEAVE.lean;
  body.rotation.x = MathUtils.lerp(-lean, RESTS.lean - Math.PI * 2, part);
  head.rotation.set(0, pose.looks * (1 - part), 0);
  setArms(guest, MathUtils.lerp(RESTS.arms + lean - pose.arms, EATS.arms, smooth(part)));
  smile(guest, smooth(part));
}

function eat(guest: Guest, i: number, seconds: number) {
  const { body, head, pose, toX, toZ } = guest;
  const back = Math.min(1, seconds / WAY_BACK.seconds);
  const away = MathUtils.lerp(FLIGHT.lands, FEET, smooth(back));
  const pace = (Math.PI * WAY_BACK.hops) / WAY_BACK.seconds;
  const high = MathUtils.lerp(WAY_BACK.high, EATS.hops, back);
  const hop = Math.abs(Math.sin(seconds * pace + i * back)) * high;
  body.position.set(toX * away, hop, toZ * away);
  body.rotation.x = RESTS.lean;
  head.rotation.set(Math.sin(seconds * EATS.pace + i) * EATS.chews * back, pose.looks * back, 0);
  setArms(guest, EATS.arms);
  smile(guest, 1);
}

/** Three guests who pull at their slices in vain. When the glue gives up they fly back and are happy. */
export function createGuests(model: Model) {
  const guests = GUESTS.map((slice, i) => findGuest(model, slice, i));
  return {
    guests,
    draw(moment: Moment, table: Object3D) {
      const { since } = moment;
      guests.forEach((guest, i) => {
        if (since === 0) pull(guest, i, moment, table);
        else if (since < FLIGHT.seconds) fly(guest, i, moment, table);
        else eat(guest, i, since - FLIGHT.seconds);
        const { body, arms, hands } = guest;
        body.updateMatrix();
        const [arm] = arms;
        if (!arm) return;
        hands.copy(ARM).applyAxisAngle(ACROSS, arm.rotation.x).add(arm.position).setX(0);
        hands.applyMatrix4(body.matrix);
      });
    },
  };
}
