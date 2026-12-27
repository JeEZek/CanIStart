import { type Object3D, Vector3 } from 'three/webgpu';
import { smooth } from '../../core/curves.ts';
import type { Model } from '../../shared/model.ts';
import { DOOR, FAMILY, HALF, TABLE, WINDOWS } from './frame.ts';
import { allOf, type Moment } from './parts.ts';

const SEAT = 0.33;
const UP = new Vector3(0, 1, 0);
const QUARTER = Math.PI / 2;
const HOP = { seconds: 0.45, high: 0.3 };
/** When the house is whole they hop for joy, and then one after the other runs to a window or to the door. */
const RUNS = { begins: 1, later: 0.2, seconds: 0.5 };
/** What nobody needs any more flies out of the open back of the house. */
const FLIGHT = { up: 1.2, faster: 5, back: 4.2, turn: 7, seconds: 1.3 };
/** They hold their umbrellas so that one sees their faces. */
const SHIELD = { higher: 0.12, back: 0.16, aside: 0.24 };
const SPOON = { pace: 1.9, up: 0.8 };
const LETS_GO = 0.9;
const WAVE = { pace: 9, wide: 0.3, up: 1.1, out: 0.35 };
/** Nobody turns his head farther than this. */
const NECK = 1.2;

/** Where somebody is when the house is whole, and from where he comes. At a window one kneels on a chair and leans out. */
const atWindow = (deep: number) => ({
  at: new Vector3(HALF - 0.04, 0.6, -deep),
  from: new Vector3(HALF - 0.75, 0.35, -deep),
  turn: QUARTER,
  leans: 0.3,
});
const atDoor = {
  at: new Vector3(DOOR + 0.05, 0.1, 0.24),
  from: new Vector3(DOOR, 0.1, -0.4),
  turn: 0.65,
  leans: 0,
};

/** In the order of FAMILY: a child with a pot on his head and two with umbrellas. `hand` holds the umbrella, it is on `side`, 1 is his left. */
const PEOPLE = [
  { name: 'kid', goes: atDoor, hand: null, side: 1 },
  { name: 'mom', goes: atWindow(WINDOWS[0]), hand: new Vector3(0.09, 0.3, 0.23), side: 1 },
  { name: 'dad', goes: atWindow(WINDOWS[1]), hand: new Vector3(-0.09, 0.3, 0.23), side: -1 },
] as const;

function gather(model: Model) {
  const chairs = allOf(model, 'chair', PEOPLE.length);
  const umbrellas = allOf(model, 'umbrella', PEOPLE.length - 1);
  return PEOPLE.map(({ name, goes, hand, side }, i) => {
    const names = [name, `${name}Head`, `${name}ArmL`, `${name}ArmR`] as const;
    const parts = model.parts(names);
    const [left, right] = [parts[`${name}ArmL`], parts[`${name}ArmR`]];
    const { x, deep } = FAMILY[i] ?? TABLE;
    const one = {
      goes,
      hand,
      side,
      seat: new Vector3(x, SEAT, -deep),
      turn: Math.atan2(TABLE.x - x, deep - TABLE.deep),
      body: parts[name],
      head: parts[`${name}Head`],
      holding: side > 0 ? left : right,
      other: side > 0 ? right : left,
      legs: hand && model.parts([`${name}Legs`] as const)[`${name}Legs`],
      chair: chairs[i],
      umbrella: hand && umbrellas[i - 1],
      driedAt: Number.POSITIVE_INFINITY,
    };
    one.body.rotation.order = 'YXZ';
    // First it spins around its stick, then it leans.
    if (one.umbrella) one.umbrella.rotation.order = 'XZY';
    return one;
  });
}
type Person = ReturnType<typeof gather>[number];

/** The umbrella or the pot on its way out, `dry` seconds after its owner has got a roof. */
function fly(thing: Object3D, dry: number): void {
  thing.position.y += FLIGHT.up * dry + FLIGHT.faster * dry * dry;
  thing.position.z -= FLIGHT.back * dry;
  thing.scale.setScalar(Math.max(0, Math.min(1, (1 - dry / FLIGHT.seconds) * 3)));
}

/** How far he has to turn his head to see what the visitor has in his hands. */
function turnTo({ seat, turn }: Person, { x, z }: Vector3): number {
  const way = Math.atan2(x - seat.x, z - seat.z) - turn;
  return Math.max(-NECK, Math.min(NECK, Math.atan2(Math.sin(way), Math.cos(way))));
}

/** At the table: a spoon of rain water, and then the next one, but everybody looks at whoever pulls at the house. */
function sit(one: Person, i: number, moment: Moment, dry: number, hop: number): void {
  const { now, end, attention } = moment;
  const { body, head, holding, other, legs, chair, umbrella, hand, seat, turn } = one;
  body.position.copy(seat);
  body.position.y += hop * HOP.high;
  body.rotation.set(0, turn, 0);
  chair?.position.set(seat.x, 0, seat.z);
  chair?.rotation.set(0, turn, 0);
  legs?.rotation.set(0, 0, 0);
  const looksAround = 0.14 * Math.sin(now * 0.8 + i * 2) * (1 - attention);
  const looks = looksAround + turnTo(one, end) * attention;
  head.rotation.set(0.1 * Math.sin(now * SPOON.pace + i), looks, 0);
  const eats = hand ? smooth(Math.sin(now * SPOON.pace + i * 2) * 1.4) * (1 - attention) : 0;
  other.rotation.set(-eats * SPOON.up - hop, 0, 0);
  holding.rotation.set(-hop * 0.5 - (dry > 0 ? LETS_GO : 0), 0, 0);
  if (!umbrella || !hand) return;
  umbrella.position.copy(hand).applyAxisAngle(UP, turn).add(body.position);
  umbrella.position.y += SHIELD.higher;
  const sways = Math.sin(now * 1.7 + i) * 0.05;
  umbrella.rotation.set(-SHIELD.back, FLIGHT.turn * dry, SHIELD.aside + sways);
  fly(umbrella, dry);
}

/** In a window or at the door: everybody waves from time to time. `part` from 0 to 1 says how far he has run. */
function lookOut(one: Person, i: number, now: number, part: number): void {
  const { goes, body, head, holding, other, legs, chair, umbrella, side } = one;
  body.position.lerpVectors(goes.from, goes.at, part);
  body.rotation.set(goes.leans * part, goes.turn, 0);
  head.rotation.set(-0.15, 0.2 * Math.sin(now * 0.6 + i * 2), 0.08 * Math.sin(now * 2.1 + i));
  const wave = smooth(Math.sin(now * 0.8 + i * 1.9) * 3 + 1.4);
  const swing = side * (WAVE.out + WAVE.wide * Math.sin(now * WAVE.pace + i)) * wave;
  umbrella?.scale.setScalar(0);
  if (!legs) {
    holding.rotation.set(-0.2 * wave, 0, swing);
    other.rotation.set(0, 0, -swing);
    return;
  }
  holding.rotation.set(-WAVE.up * wave, 0, swing);
  // The other hand lies on the window sill.
  other.rotation.set(0.45, 0, 0);
  legs.rotation.x = QUARTER;
  chair?.position.set(goes.at.x - 0.17, 0, goes.at.z);
  chair?.rotation.set(0, goes.turn, 0);
}

/** Three people at a table in the rain. Everybody who gets a roof lets his umbrella go, and at the end they look out of the house. */
export function createFamily(model: Model) {
  const everybody = gather(model);
  const { pot } = model.parts(['pot']);
  const potAt = pot.position.clone();
  return {
    draw(moment: Moment) {
      const { now, jumped, since } = moment;
      everybody.forEach((one, i) => {
        if (i < moment.dry) one.driedAt = Math.min(one.driedAt, now);
        const dry = Math.max(0, now - one.driedAt);
        const runs = (since - RUNS.begins - i * RUNS.later) / RUNS.seconds;
        if (runs > 0) {
          lookOut(one, i, now, smooth(runs));
          return;
        }
        const time = since > 0 ? (now + i * 0.13) % HOP.seconds : Math.min(jumped, HOP.seconds);
        sit(one, i, moment, dry, Math.max(0, Math.sin((time / HOP.seconds) * Math.PI)));
      });
      pot.position.copy(potAt);
      fly(pot, Math.max(0, now - (everybody[0]?.driedAt ?? now)));
    },
  };
}
