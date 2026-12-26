import { type Object3D, Vector3 } from 'three/webgpu';
import { smooth } from '../../core/curves.ts';
import type { Model } from '../../shared/model.ts';
import { FAMILY, type Facade, TABLE } from './logic.ts';
import { allOf } from './parts.ts';

const SEAT = 0.33;
const UP = new Vector3(0, 1, 0);
const HOP = { seconds: 0.45, high: 0.3 };
/** So long they hop for joy when the house is whole. */
const CHEERS_SECONDS = 2.5;
/** What nobody needs any more flies out of the open back of the house. */
const FLIGHT = { up: 1.2, faster: 5, back: 4.2, turn: 7, seconds: 1.3 };
/** They hold their umbrellas so that one sees their faces. */
const SHIELD = { higher: 0.12, back: 0.16, aside: 0.24 };
const SPOON = { pace: 1.9, up: 0.8 };
const LETS_GO = 0.9;
const LONG_AGO = -100;

/** In the order of FAMILY: a child with a pot on his head and two with umbrellas. `hand` holds the umbrella, it is on `side`, 1 is his left. */
const PEOPLE = [
  { name: 'kid', hand: null, side: 1 },
  { name: 'mom', hand: new Vector3(0.09, 0.3, 0.23), side: 1 },
  { name: 'dad', hand: new Vector3(-0.09, 0.3, 0.23), side: -1 },
] as const;

function gather(model: Model) {
  const chairs = allOf(model, 'chair', PEOPLE.length);
  const umbrellas = allOf(model, 'umbrella', PEOPLE.length - 1);
  return PEOPLE.map(({ name, hand, side }, i) => {
    const names = [name, `${name}Head`, `${name}ArmL`, `${name}ArmR`] as const;
    const parts = model.parts(names);
    const [left, right] = [parts[`${name}ArmL`], parts[`${name}ArmR`]];
    const { x, deep } = FAMILY[i] ?? TABLE;
    const one = {
      hand,
      seat: new Vector3(x, SEAT, -deep),
      turn: Math.atan2(TABLE.x - x, deep - TABLE.deep),
      body: parts[name],
      head: parts[`${name}Head`],
      holding: side > 0 ? left : right,
      other: side > 0 ? right : left,
      chair: chairs[i],
      umbrella: hand && umbrellas[i - 1],
      driedAt: Number.POSITIVE_INFINITY,
    };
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

/** At the table: a spoon of rain water, and then the next one. */
function sit(one: Person, i: number, now: number, dry: number, hop: number): void {
  const { body, head, holding, other, chair, umbrella, hand, seat, turn } = one;
  body.position.copy(seat);
  body.position.y += hop * HOP.high;
  body.rotation.set(0, turn, 0);
  chair?.position.set(seat.x, 0, seat.z);
  chair?.rotation.set(0, turn, 0);
  head.rotation.set(0.1 * Math.sin(now * SPOON.pace + i), 0.14 * Math.sin(now * 0.8 + i * 2), 0);
  const eats = hand ? smooth(Math.sin(now * SPOON.pace + i * 2) * 1.4) : 0;
  other.rotation.set(-eats * SPOON.up - hop, 0, 0);
  holding.rotation.set(-hop * 0.5 - (dry > 0 ? LETS_GO : 0), 0, 0);
  if (!umbrella || !hand) return;
  umbrella.position.copy(hand).applyAxisAngle(UP, turn).add(body.position);
  umbrella.position.y += SHIELD.higher;
  const sways = Math.sin(now * 1.7 + i) * 0.05;
  umbrella.rotation.set(-SHIELD.back, FLIGHT.turn * dry, SHIELD.aside + sways);
  fly(umbrella, dry);
}

/** Three people at a table in the rain. Everybody who gets a roof lets his umbrella go. */
export function createFamily(model: Model) {
  const everybody = gather(model);
  const { pot } = model.parts(['pot']);
  const potAt = pot.position.clone();
  let wasHeld = false;
  let startledAt = LONG_AGO;
  return {
    /** `since` seconds ago the house has become whole. */
    draw(facade: Facade, now: number, since: number) {
      if (facade.hold && !wasHeld) startledAt = now;
      wasHeld = facade.hold !== null;
      everybody.forEach((one, i) => {
        if (i < facade.dry) one.driedAt = Math.min(one.driedAt, now);
        const dry = Math.max(0, now - one.driedAt);
        const time =
          since > 0 && since < CHEERS_SECONDS
            ? (now + i * 0.13) % HOP.seconds
            : Math.min(now - startledAt, dry > 0 ? dry : HOP.seconds, HOP.seconds);
        sit(one, i, now, dry, Math.max(0, Math.sin((time / HOP.seconds) * Math.PI)));
      });
      pot.position.copy(potAt);
      fly(pot, Math.max(0, now - (everybody[0]?.driedAt ?? now)));
    },
  };
}
